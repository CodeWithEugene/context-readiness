import { kvs, WhereConditions } from '@forge/kvs';
import * as jira from './jira.js';
import { fetchIssueGraph, fetchNeighbours, fetchGoalStates, fetchOwnerContext } from './teamworkGraph.js';
import { computeBrief, createTaskKey, shipPlan, summariseRelease } from './domainCore.js';
import { buildSnapshot, issueAri, userAri, mapJiraLinks, mergeLinks, parseRecord, DECISION_PREFIX } from './snapshot.js';
import { createWalker, joinMaps, walkChain } from './chain.js';
import { createGuard } from './guard.js';

const CACHE_TTL_MS = 15 * 60 * 1000;
export const MAX_RELEASE_ISSUES = 40;
const RELEASE_CONCURRENCY = 5;

const EMPTY_GRAPH = { goals: [], links: [], comments: [], pullRequests: [], deployments: [], errors: [], requests: 0 };
const EMPTY_OWNER = { teams: [], openWork: null, errors: [] };
const message = (e) => String(e?.message || e).slice(0, 200);

/** Jira always answers for the chain, the graph joins in when this invocation has a user and a site. */
const newWalker = (cloudId) => createWalker({
  readJira: jira.readIssues,
  readGraph: cloudId ? (items) => fetchNeighbours(items.map((i) => ({ key: i.key, ari: i.ari || (i.id ? issueAri(cloudId, i.id) : null) })).filter((i) => i.ari)) : null,
});

/**
 * Build one readiness brief end to end for a Jira issue.
 * Jira REST is the floor that always works, the Teamwork Graph adds what Jira cannot see.
 * `walker` is shared between the briefs of a release. `decision` replaces the one stored on the work item.
 */
async function buildBrief({ issueKey, cloudId, requestId, walker = newWalker(cloudId), decision }) {
  const started = Date.now();
  const { status, issue } = await jira.getIssue(issueKey);
  if (!issue) {
    return { brief: { error: status === 404 ? 'ISSUE_NOT_FOUND' : status === 403 || status === 401 ? 'PERMISSION_DENIED' : 'JIRA_UNAVAILABLE', status, issueKey, requestId } };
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

  const links = mergeLinks(mapJiraLinks(fields), graph.links);
  const target = { id: String(issue.id), key: issueKey, summary: fields.summary || '', statusName: fields.status?.name || '', statusCategory: fields.status?.statusCategory?.name || '', assignee: fields.assignee?.displayName || null };
  const [chain, goalStates] = await Promise.all([
    walkChain({ target, direct: links, walker }),
    graph.goals.length ? guard('goal states', fetchGoalStates(graph.goals.map((g) => g.id)), { states: {}, errors: [] }) : { states: {}, errors: [] },
  ]);
  errors.push(...goalStates.errors);
  for (const g of graph.goals) g.state = goalStates.states[g.id] || null;

  const record = parseRecord(issue.properties?.[jira.RECORD_PROPERTY]);
  if (decision) record.decision = decision;
  const snapshot = buildSnapshot({ issueKey, issue, links, jiraComments, remoteLinks, graph, hidden: chain.hidden, chain: chain.map, owner, record, graphUsed: !!cloudId && graph !== EMPTY_GRAPH, requestId, now: Date.now() });

  const brief = await computeBrief(snapshot);
  if (brief.error) return { brief: { error: brief.error, issueKey, requestId } };
  brief.projectKey = fields.project?.key || issueKey.split('-')[0];
  brief.statusName = snapshot.statusName;
  brief.fixVersions = (fields.fixVersions || []).map((v) => v.name);
  brief.decision = record.decision;
  brief.graphErrors = [...errors, ...walker.errors];
  brief.durationMs = Date.now() - started;
  return { brief, chain: chain.map, watch: chain.watch };
}

/** Briefs differ by who is asking, because Jira shows each person only what they may see. So the cache is kept per person. */
const cacheKey = (accountId, issueKey) => `brief:${accountId}:${issueKey}`;

export async function getReadinessBrief({ accountId, ...request }) {
  const { brief } = await buildBrief(request);
  if (accountId && !brief.error) await kvs.set(cacheKey(accountId, request.issueKey), { brief, storedAt: Date.now() }, { ttl: { value: 15, unit: 'MINUTES' } }).catch(() => null);
  return brief;
}

async function getCachedBrief(accountId, issueKey) {
  try {
    const stored = await kvs.get(cacheKey(accountId, issueKey));
    if (!stored) return null;
    const stale = Date.now() - stored.storedAt > CACHE_TTL_MS;
    return { ...stored.brief, freshness: stale ? 'stale' : stored.brief.freshness, cacheAgeMs: Date.now() - stored.storedAt };
  } catch {
    return null;
  }
}

/** A fresh brief, or the last good one when Jira cannot be reached right now. */
export async function readiness({ issueKey, cloudId, requestId, accountId }) {
  const fresh = await getReadinessBrief({ issueKey, cloudId, requestId, accountId });
  if (fresh.error === 'JIRA_UNAVAILABLE' && accountId) {
    const cached = await getCachedBrief(accountId, issueKey);
    if (cached) return { ...cached, freshness: 'stale', fromCache: true, requestId };
  }
  return fresh;
}

/** Briefs for every work item in a fix version, plus the rollup. Bounded so it fits one invocation. */
export async function getReleaseReadiness({ projectKey, versionName, issueKeys, cloudId, requestId }) {
  let keys = issueKeys || [];
  let truncated = false;
  if (!issueKeys) {
    const scope = versionName ? `fixVersion = "${versionName.replace(/["\\]/g, '')}"` : 'fixVersion in unreleasedVersions()';
    const find = (status) => jira.search(`project = "${projectKey}" AND ${scope} AND statusCategory ${status} Done ORDER BY created ASC`, { maxResults: MAX_RELEASE_ISSUES + 1, fields: 'summary' });
    // Open work decides a release, so it is checked first and finished work fills what is left.
    const [open, done] = await Promise.all([find('!='), find('=')]);
    if (!open.ok || !done.ok) return { error: open.status === 400 ? 'RELEASE_NOT_FOUND' : 'JIRA_UNAVAILABLE', projectKey, versionName, requestId };
    const found = [...open.issues, ...done.issues].map((i) => i.key);
    // Finished work that was left out cannot hold a release back unless its deployment failed, so only open work counts as cut.
    truncated = open.issues.length > MAX_RELEASE_ISSUES;
    keys = found.slice(0, MAX_RELEASE_ISSUES);
  }
  const built = new Array(keys.length);
  const walker = newWalker(cloudId);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(RELEASE_CONCURRENCY, keys.length) }, async () => {
    while (next < keys.length) {
      const i = next++;
      built[i] = await buildBrief({ issueKey: keys[i], cloudId, requestId, walker }).catch((e) => ({ brief: { error: 'BRIEF_FAILED', detail: message(e), issueKey: keys[i] } }));
    }
  }));
  const briefs = built.map((b) => b.brief);
  const good = briefs.filter((b) => !b.error);
  const [summary, plan] = await Promise.all([
    summariseRelease(good, truncated || good.length < briefs.length),
    shipPlan(joinMaps(built.map((b) => b.chain).filter(Boolean), good.map((b) => b.issueKey))),
  ]);
  const byKey = new Map(good.map((b) => [b.issueKey, b]));
  return { projectKey, versionName: versionName || null, summary, plan, briefs: summary.order.map((k) => byKey.get(k)), failed: briefs.filter((b) => b.error), truncated, requestId };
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

const WATCH_TTL = { ttl: { value: 90, unit: 'DAYS' } };
/** Forge storage in the few operations the guard needs. A claim is an atomic create, so only one caller can win it. */
const store = {
  get: (key) => kvs.get(key),
  set: (key, value) => kvs.set(key, value, WATCH_TTL),
  remove: (key) => kvs.delete(key),
  list: async (prefix) => (await kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(50).getMany()).results.map((r) => r.key),
  async claim(key) {
    try {
      await kvs.set(key, { at: new Date().toISOString() }, { ...WATCH_TTL, keyPolicy: 'FAIL_IF_EXISTS' });
      return true;
    } catch (e) {
      if (await kvs.get(key)) return false;
      throw e;
    }
  },
};

/** The guard reads and comments as the app, because an event arrives without a user. The graph needs a user, so Jira answers alone. */
export const guard = createGuard({
  store,
  hash: createTaskKey,
  briefAsApp: (issueKey, decision) => jira.asApp(() => buildBrief({ issueKey, cloudId: null, requestId: null, decision })),
  comment: (issueKey, paragraphs) => jira.asApp(() => jira.addComment(issueKey, paragraphs)),
});

/** Watch a ship decision, or stop on a hold. The decision is on record either way, and the panel checks it on every view. */
async function watch(issueKey, decision) {
  try {
    if (decision.decision === 'ship') return (await guard.arm({ issueKey, decision })).watched;
    await guard.disarm(issueKey);
  } catch (e) {
    console.log(`GUARD_ERROR ${JSON.stringify({ detail: message(e) })}`);
  }
  return 0;
}

const VERDICT_WORDS = { ready: 'ready', almost: 'almost ready', not_ready: 'not ready' };

/**
 * Record the ship or hold decision on the issue, as a comment people can read
 * and a property every surface can query. The same decision at the same score is recorded once.
 */
export async function recordDecision({ issueKey, decision, note, cloudId, requestId, accountId }) {
  if (!['ship', 'hold'].includes(decision)) return { error: 'INVALID_DECISION' };
  const brief = await getReadinessBrief({ issueKey, cloudId, requestId, accountId });
  if (brief.error) return brief;
  const me = await jira.getMyself();
  const by = me?.displayName || 'Unknown';
  const last = brief.decision;
  // Everything listed now was known when the call was made. Only what opens later can break it.
  const baseline = brief.gaps.map((g) => g.id).sort();
  if (last && last.decision === decision && last.score === brief.score && last.by === by && last.openGaps === brief.openGaps && String(last.baseline) === String(baseline)) {
    // Repeating the decision also repairs a watch that could not be set the first time.
    return { issueKey, decision: last, recorded: false, idempotent: true, watching: await watch(issueKey, last) };
  }
  const open = brief.gaps.filter((g) => !g.waiver);
  const waived = brief.gaps.filter((g) => g.waiver);
  const lines = [
    `${DECISION_PREFIX}, ${decision === 'ship' ? 'SHIP' : 'HOLD'}. Decided by ${by} at ${brief.score} of 100, ${VERDICT_WORDS[brief.verdict]}.`,
    open.length ? `Open gaps, ${open.map((g) => g.title).join('. ')}.` : 'No open gaps.',
    waived.length ? `Accepted risks, ${waived.map((g) => `${g.title} (${g.waiver.reason.replace(/[.\s]+$/, '')}, ${g.waiver.by})`).join('. ')}.` : '',
    `Context, ${brief.signalsFound} of ${brief.signals.length} signals found, ${brief.evidence.length} evidence items, ${brief.evidence.filter((e) => e.fromGraph).length} from the Teamwork Graph.`,
    String(note || '').trim() ? `Note, ${String(note).trim().slice(0, 500)}` : '',
  ].filter(Boolean);
  const commentId = await jira.addComment(issueKey, lines.join('\n\n'));
  const entry = { decision, score: brief.score, verdict: brief.verdict, openGaps: brief.openGaps, waivedGaps: brief.waivedGaps, by, byId: me?.accountId || null, at: new Date().toISOString(), commentId, baseline };
  await updateRecord(issueKey, (r) => ({ ...r, decision: entry }));
  return { issueKey, decision: entry, recorded: true, idempotent: false, watching: await watch(issueKey, entry) };
}
