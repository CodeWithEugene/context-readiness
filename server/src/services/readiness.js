import { kvs } from '@forge/kvs';
import * as jira from './jira.js';
import { fetchIssueGraph, fetchBlockersOf, fetchGoalStates, fetchOwnerContext } from './teamworkGraph.js';
import { computeBrief, createTaskKey, summariseRelease } from './domainCore.js';
import { buildSnapshot, issueAri, userAri, mapJiraLinks, parseRecord, DECISION_PREFIX } from './snapshot.js';

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_WALKED_BLOCKERS = 3;
export const MAX_RELEASE_ISSUES = 20;
const RELEASE_CONCURRENCY = 4;

const EMPTY_GRAPH = { goals: [], links: [], comments: [], pullRequests: [], deployments: [], errors: [], requests: 0 };
const EMPTY_OWNER = { teams: [], openWork: null, errors: [] };
const isOpen = (link) => String(link.statusCategory).toLowerCase() !== 'done';
const message = (e) => String(e?.message || e).slice(0, 200);

/**
 * Walk one hop past the direct blockers. The graph answers in one request,
 * and Jira REST answers the same question when the graph has nothing indexed.
 */
async function findHiddenBlockers({ direct, graphLinks, cloudId, errors }) {
  const open = direct.filter((l) => l.kind === 'blocked_by' && isOpen(l)).slice(0, MAX_WALKED_BLOCKERS);
  if (open.length === 0) return [];
  const hidden = [];
  const walked = new Set();
  if (cloudId) {
    const items = open.map((l) => ({ key: l.key, ari: graphLinks.find((g) => g.key === l.key)?.ari || (l.id ? issueAri(cloudId, l.id) : null) })).filter((i) => i.ari);
    try {
      const { byKey, errors: graphErrors } = await fetchBlockersOf(items);
      errors.push(...graphErrors);
      for (const [via, found] of Object.entries(byKey)) {
        if (found.length > 0) walked.add(via);
        for (const l of found) hidden.push({ ...l, via });
      }
    } catch (e) {
      errors.push(`blocker chain: ${message(e)}`);
    }
  }
  await Promise.all(open.filter((l) => !walked.has(l.key)).map(async (l) => {
    const { issue } = await jira.getIssue(l.key);
    for (const next of mapJiraLinks(issue?.fields).filter((n) => n.kind === 'blocked_by')) hidden.push({ ...next, via: l.key });
  }));
  const directKeys = new Set(direct.map((l) => l.key));
  return hidden.filter((h) => isOpen(h) && !directKeys.has(h.key));
}

/**
 * Jira link payloads never say who owns the linked work. Ask once for every open blocker
 * whose owner is still unknown, so an owned blocker is not reported as unowned.
 */
async function fillBlockerOwners(links) {
  const unknown = links.filter((l) => l.kind === 'blocked_by' && isOpen(l) && l.assignee === undefined);
  if (unknown.length === 0) return;
  const keys = [...new Set(unknown.map((l) => l.key))].slice(0, 25);
  const { issues } = await jira.search(`key in (${keys.join(',')})`, { fields: 'assignee', maxResults: keys.length });
  const owners = new Map(issues.map((i) => [i.key, i.fields?.assignee?.displayName || null]));
  for (const l of unknown) if (owners.has(l.key)) l.assignee = owners.get(l.key);
}

/**
 * Build one readiness brief end to end for a Jira issue.
 * Jira REST is the floor that always works, the Teamwork Graph adds what Jira cannot see.
 */
export async function getReadinessBrief({ issueKey, cloudId, requestId }) {
  const started = Date.now();
  const { status, issue } = await jira.getIssue(issueKey);
  if (!issue) {
    return { error: status === 404 ? 'ISSUE_NOT_FOUND' : status === 403 || status === 401 ? 'PERMISSION_DENIED' : 'JIRA_UNAVAILABLE', status, issueKey, requestId };
  }
  const fields = issue.fields || {};
  const errors = [];
  const guard = (label, promise, fallback) => promise.catch((e) => { errors.push(`${label}: ${message(e)}`); return fallback; });
  const ownerId = fields.assignee?.accountId;

  const [jiraComments, remoteLinks, graph, owner] = await Promise.all([
    guard('comments', jira.getComments(issueKey), []),
    guard('remote links', jira.getRemoteLinks(issueKey), []),
    cloudId ? guard('graph', fetchIssueGraph(issueAri(cloudId, issue.id)), EMPTY_GRAPH) : EMPTY_GRAPH,
    cloudId && ownerId ? guard('owner', fetchOwnerContext(userAri(ownerId)), EMPTY_OWNER) : EMPTY_OWNER,
  ]);
  if (!cloudId) errors.push('graph: no site id in this invocation context');
  errors.push(...graph.errors, ...owner.errors);

  const jiraLinks = mapJiraLinks(fields);
  const [hidden, goalStates] = await Promise.all([
    findHiddenBlockers({ direct: [...jiraLinks, ...graph.links], graphLinks: graph.links, cloudId, errors }),
    graph.goals.length ? guard('goal states', fetchGoalStates(graph.goals.map((g) => g.id)), { states: {}, errors: [] }) : { states: {}, errors: [] },
  ]);
  errors.push(...goalStates.errors);
  for (const g of graph.goals) g.state = goalStates.states[g.id] || null;

  await guard('blocker owners', fillBlockerOwners([...jiraLinks, ...hidden]), null);

  const record = parseRecord(issue.properties?.[jira.RECORD_PROPERTY]);
  const snapshot = buildSnapshot({ issueKey, issue, jiraLinks, jiraComments, remoteLinks, graph, hidden, owner, record, graphUsed: !!cloudId && graph !== EMPTY_GRAPH, requestId, now: Date.now() });

  const brief = await computeBrief(snapshot);
  if (brief.error) return { error: brief.error, issueKey, requestId };
  brief.projectKey = fields.project?.key || issueKey.split('-')[0];
  brief.statusName = snapshot.statusName;
  brief.fixVersions = (fields.fixVersions || []).map((v) => v.name);
  brief.decision = record.decision;
  brief.graphErrors = errors;
  brief.durationMs = Date.now() - started;

  await kvs.set(`brief:${issueKey}`, { brief, storedAt: Date.now() }, { ttl: { value: 15, unit: 'MINUTES' } }).catch(() => null);
  return brief;
}

export async function getCachedBrief(issueKey) {
  try {
    const stored = await kvs.get(`brief:${issueKey}`);
    if (!stored) return null;
    const stale = Date.now() - stored.storedAt > CACHE_TTL_MS;
    return { ...stored.brief, freshness: stale ? 'stale' : stored.brief.freshness, cacheAgeMs: Date.now() - stored.storedAt };
  } catch {
    return null;
  }
}

/** A fresh brief, or the last good one when Jira cannot be reached right now. */
export async function readiness({ issueKey, cloudId, requestId }) {
  const fresh = await getReadinessBrief({ issueKey, cloudId, requestId });
  if (fresh.error === 'JIRA_UNAVAILABLE') {
    const cached = await getCachedBrief(issueKey);
    if (cached) return { ...cached, freshness: 'stale', fromCache: true, requestId };
  }
  return fresh;
}

/** Briefs for every work item in a fix version, plus the rollup. Bounded so it fits one invocation. */
export async function getReleaseReadiness({ projectKey, versionName, issueKeys, cloudId, requestId }) {
  let keys = issueKeys || [];
  let truncated = false;
  if (!issueKeys) {
    const jql = versionName
      ? `project = "${projectKey}" AND fixVersion = "${versionName.replace(/["\\]/g, '')}" ORDER BY created ASC`
      : `project = "${projectKey}" AND fixVersion in unreleasedVersions() ORDER BY created ASC`;
    const found = await jira.search(jql, { maxResults: MAX_RELEASE_ISSUES + 1, fields: 'summary' });
    if (!found.ok) return { error: found.status === 400 ? 'RELEASE_NOT_FOUND' : 'JIRA_UNAVAILABLE', projectKey, versionName, requestId };
    truncated = found.issues.length > MAX_RELEASE_ISSUES;
    keys = found.issues.slice(0, MAX_RELEASE_ISSUES).map((i) => i.key);
  }
  const briefs = new Array(keys.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(RELEASE_CONCURRENCY, keys.length) }, async () => {
    while (next < keys.length) {
      const i = next++;
      briefs[i] = await getReadinessBrief({ issueKey: keys[i], cloudId, requestId }).catch((e) => ({ error: 'BRIEF_FAILED', detail: message(e), issueKey: keys[i] }));
    }
  }));
  const good = briefs.filter((b) => !b.error);
  const summary = await summariseRelease(good);
  const byKey = new Map(good.map((b) => [b.issueKey, b]));
  return { projectKey, versionName: versionName || null, summary, briefs: summary.order.map((k) => byKey.get(k)), failed: briefs.filter((b) => b.error), truncated, requestId };
}

/**
 * Create one linked Jira task for a gap, exactly once.
 * The deterministic Jira label is the durable marker, app storage is only the fast path.
 */
export async function createGapTaskOnce({ issueKey, projectKey, gapCode, summary, description }) {
  const key = await createTaskKey(`${issueKey}|${gapCode}`);
  const recordKey = `idem:${key}`;
  const label = `cc-${key.replace(/^cc-/, '').slice(0, 12)}`;
  const existingByLabel = await jira.findTaskByLabel(projectKey, label);
  if (existingByLabel) {
    await kvs.set(recordKey, { status: 'succeeded', issueKey, gapCode, resultKey: existingByLabel.key }).catch(() => null);
    return { key, created: false, linkedIssueKey: existingByLabel.key, linked: true, idempotent: true };
  }
  const existing = await kvs.get(recordKey).catch(() => null);
  // A record without a matching label means the task was deleted, so it is safe to create again.
  if (existing?.status === 'requested' && Date.now() - existing.requestedAt < 30_000) {
    return { key, created: false, linkedIssueKey: null, pending: true, idempotent: true };
  }
  await kvs.set(recordKey, { status: 'requested', issueKey, gapCode, requestedAt: Date.now() }).catch(() => null);
  try {
    const result = await jira.createLinkedTask({ projectKey, issueKey, summary, description, descriptionLabel: label });
    await kvs.set(recordKey, { status: 'succeeded', issueKey, gapCode, resultKey: result.key, at: Date.now() }).catch(() => null);
    return { key, created: true, linkedIssueKey: result.key, linked: result.linked, idempotent: false };
  } catch (e) {
    await kvs.set(recordKey, { status: 'failed', issueKey, gapCode, error: message(e), at: Date.now() }).catch(() => null);
    throw e;
  }
}

async function updateRecord(issueKey, change) {
  const record = parseRecord(await jira.getRecord(issueKey));
  const next = change(record);
  await jira.setRecord(issueKey, next);
  return next;
}

/** Accept a gap as a known risk, with a reason and a name. Waiving the same gap again replaces the reason. */
export async function waiveGap({ issueKey, gapId, reason }) {
  const clean = String(reason || '').trim().slice(0, 500);
  if (!clean) return { error: 'REASON_REQUIRED' };
  const me = await jira.getMyself();
  await updateRecord(issueKey, (r) => ({ ...r, waivers: [...r.waivers.filter((w) => w.gapId !== gapId), { gapId, reason: clean, by: me?.displayName || 'Unknown', at: new Date().toISOString() }] }));
  return { issueKey, gapId, waived: true };
}

export async function unwaiveGap({ issueKey, gapId }) {
  await updateRecord(issueKey, (r) => ({ ...r, waivers: r.waivers.filter((w) => w.gapId !== gapId) }));
  return { issueKey, gapId, waived: false };
}

const VERDICT_WORDS = { ready: 'ready', almost: 'almost ready', not_ready: 'not ready' };

/**
 * Record the ship or hold decision on the issue, as a comment people can read
 * and a property every surface can query. The same decision at the same score is recorded once.
 */
export async function recordDecision({ issueKey, decision, note, cloudId, requestId }) {
  if (!['ship', 'hold'].includes(decision)) return { error: 'INVALID_DECISION' };
  const brief = await getReadinessBrief({ issueKey, cloudId, requestId });
  if (brief.error) return brief;
  const me = await jira.getMyself();
  const by = me?.displayName || 'Unknown';
  const last = brief.decision;
  if (last && last.decision === decision && last.score === brief.score && last.by === by && last.openGaps === brief.openGaps) {
    return { issueKey, decision: last, recorded: false, idempotent: true };
  }
  const open = brief.gaps.filter((g) => !g.waiver);
  const waived = brief.gaps.filter((g) => g.waiver);
  const lines = [
    `${DECISION_PREFIX}, ${decision === 'ship' ? 'SHIP' : 'HOLD'}. Decided by ${by} at ${brief.score} of 100, ${VERDICT_WORDS[brief.verdict]}.`,
    open.length ? `Open gaps, ${open.map((g) => g.title).join('. ')}.` : 'No open gaps.',
    waived.length ? `Accepted risks, ${waived.map((g) => `${g.title} (${g.waiver.reason.replace(/[.\s]+$/, '')}, ${g.waiver.by})`).join('. ')}.` : '',
    `Context, ${brief.signalsFound} of ${brief.signals.length} signals found, ${brief.evidence.length} evidence items, ${brief.source.graphObjects} from the Teamwork Graph.`,
    String(note || '').trim() ? `Note, ${String(note).trim().slice(0, 500)}` : '',
  ].filter(Boolean);
  const commentId = await jira.addComment(issueKey, lines.join('\n\n'));
  const entry = { decision, score: brief.score, verdict: brief.verdict, openGaps: brief.openGaps, waivedGaps: brief.waivedGaps, by, at: new Date().toISOString(), commentId };
  await updateRecord(issueKey, (r) => ({ ...r, decision: entry }));
  return { issueKey, decision: entry, recorded: true, idempotent: false };
}
