import { kvs } from '@forge/kvs';
import { getIssue, getComments, findTaskByLabel } from './jira.js';
import { fetchIssueContext } from './teamworkGraph.js';
import { computeBrief, createTaskKey } from './domainCore.js';

const CACHE_TTL_MS = 15 * 60 * 1000;

export function buildIssueAri(cloudId, issueId) {
  return `ari:cloud:jira:${cloudId}:issue/${issueId}`;
}

export function buildUserAri(accountId) {
  return `ari:cloud:identity::user/${accountId}`;
}

function mapIssueLinks(fields) {
  return (fields?.issuelinks || []).flatMap((l) => {
    const out = [];
    if (l.outwardIssue) {
      out.push({
        key: l.outwardIssue.key,
        summary: l.outwardIssue.fields?.summary || '',
        kind: l.type?.name === 'Blocks' ? 'blocks' : 'linked',
        statusName: l.outwardIssue.fields?.status?.name || '',
        statusCategory: l.outwardIssue.fields?.status?.statusCategory?.name || '',
        assignee: l.outwardIssue.fields?.assignee?.displayName || null,
      });
    }
    if (l.inwardIssue) {
      out.push({
        key: l.inwardIssue.key,
        summary: l.inwardIssue.fields?.summary || '',
        kind: l.type?.name === 'Blocks' ? 'blocked_by' : 'linked',
        statusName: l.inwardIssue.fields?.status?.name || '',
        statusCategory: l.inwardIssue.fields?.status?.statusCategory?.name || '',
        assignee: l.inwardIssue.fields?.assignee?.displayName || null,
      });
    }
    return out;
  });
}

/**
 * Build one readiness brief end to end for a Jira issue.
 * Graph first, Jira fallback always merged, cache write at the end.
 */
export async function getReadinessBrief({ issueKey, cloudId, accountId, requestId }) {
  const started = Date.now();
  const { status, issue } = await getIssue(issueKey);
  if (!issue) {
    return {
      error: status === 404 ? 'ISSUE_NOT_FOUND' : status === 403 ? 'PERMISSION_DENIED' : 'JIRA_UNAVAILABLE',
      status,
      requestId,
    };
  }

  const fields = issue.fields || {};
  const jiraLinks = mapIssueLinks(fields);
  const jiraComments = await getComments(issueKey);

  let graph = { goals: [], links: [], comments: [], teams: [], scopesMissing: [], errors: [] };
  let graphUsed = false;
  try {
    graph = await fetchIssueContext({
      issueKey,
      issueAri: buildIssueAri(cloudId, issue.id),
      userAri: accountId ? buildUserAri(accountId) : null,
    });
    graphUsed = true;
  } catch (e) {
    graph.errors.push(String(e && e.message ? e.message : e));
  }

  const graphErrorOccurred = graph.errors.length > 0;
  const graphEmpty = graph.goals.length === 0 && graph.links.length === 0 && graph.comments.length === 0;

  const mergedLinks = [...jiraLinks];
  for (const gl of graph.links) {
    if (gl.key && !mergedLinks.some((l) => l.key === gl.key)) mergedLinks.push(gl);
  }
  const mergedComments = graph.comments.length > 0
    ? graph.comments.map((c) => ({ id: c.id, author: c.author, body: c.body, createdAt: c.createdAt }))
    : jiraComments;

  const snapshot = {
    issueKey,
    issueId: String(issue.id || ''),
    summary: fields.summary || '',
    issueType: fields.issuetype?.name || '',
    statusName: fields.status?.name || '',
    statusCategory: fields.status?.statusCategory?.name || '',
    assignee: fields.assignee?.displayName || null,
    reporter: fields.reporter?.displayName || null,
    labels: fields.labels || [],
    links: mergedLinks,
    comments: mergedComments,
    goals: graph.goals,
    teams: graph.teams,
    reviews: [],
    source: {
      graphUsed,
      graphScopesMissing: graphEmpty && graphErrorOccurred ? ['graph query failed'] : [],
      fallbackUsed: !graphUsed || graphErrorOccurred || graphEmpty,
      objectsFound: graph.goals.length + graph.links.length + graph.comments.length + graph.teams.length,
    },
    computedAt: new Date().toISOString(),
    requestId,
  };

  const brief = await computeBrief(snapshot);
  brief.durationMs = Date.now() - started;
  brief.projectKey = issueKey.split('-')[0];
  brief.graphErrors = graph.errors;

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

/**
 * Create one linked Jira task for a gap, exactly once, using a deterministic key.
 */
export async function createGapTaskOnce({ installationId, issueKey, projectKey, gapCode, summary, description, createLinkedTask }) {
  const key = await createTaskKey(`${issueKey}|${gapCode}`);
  const recordKey = `idem:${key}`;
  const label = `cc-${key.replace(/^cc-/, '').slice(0, 12)}`;
  // The KVS record is fast, but it is partitioned per installation, so the Jira label is the durable marker.
  const existingByLabel = await findTaskByLabel(projectKey, label);
  if (existingByLabel) {
    await kvs.set(recordKey, { status: 'succeeded', issueKey, gapCode, resultKey: existingByLabel.key });
    return { key, created: false, linkedIssueKey: existingByLabel.key, linked: true, idempotent: true };
  }
  const existing = await kvs.get(recordKey);
  if (existing && existing.status === 'succeeded') {
    return { key, created: false, linkedIssueKey: existing.resultKey, idempotent: true };
  }
  await kvs.set(recordKey, { status: 'requested', issueKey, gapCode, requestedAt: Date.now() });
  try {
    const result = await createLinkedTask({ projectKey, issueKey, summary, description, descriptionLabel: label });
    await kvs.set(recordKey, { status: 'succeeded', issueKey, gapCode, resultKey: result.key, linked: result.linked, at: Date.now() });
    return { key, created: true, linkedIssueKey: result.key, linked: result.linked, idempotent: false };
  } catch (e) {
    await kvs.set(recordKey, { status: 'failed', issueKey, gapCode, error: String(e).slice(0, 200), at: Date.now() });
    throw e;
  }
}
