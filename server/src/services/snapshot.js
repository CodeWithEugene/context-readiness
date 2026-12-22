// Pure mapping from Jira and Teamwork Graph payloads to the snapshot the Rust core reads.
// Nothing here touches Forge, so it runs under plain node in the tests.

const DAY_MS = 24 * 60 * 60 * 1000;
/** The first words of the comment a recorded decision leaves on the work item. */
export const DECISION_PREFIX = 'Context Readiness decision';
/** Comments this app writes. They are a record, never a reply to a person's question. */
const OWN_COMMENT = /^Context Readiness (decision|alert)\b/;
const SITE_ARI = /^ari:cloud:[a-z-]*::site\/([0-9a-f-]{8,})$/i;

/** Flatten an Atlassian Document Format body, or pass a plain string through. */
export function adfToText(body) {
  if (body == null) return '';
  if (typeof body === 'string') return body;
  if (Array.isArray(body)) return body.map(adfToText).join('');
  if (typeof body !== 'object') return '';
  if (typeof body.text === 'string') return body.text;
  if (body.type === 'mention') return String(body.attrs?.text || '');
  if (body.type === 'hardBreak') return '\n';
  const inner = adfToText(body.content);
  return ['paragraph', 'heading', 'listItem', 'blockquote'].includes(body.type) ? `${inner}\n` : inner;
}

/**
 * The site id for building graph ARIs, from whichever context this invocation carries.
 * A UI resolver has it on the request context, a Rovo or MCP action has it in the payload.
 */
export function resolveCloudId(...contexts) {
  for (const c of contexts) {
    if (!c) continue;
    if (typeof c.cloudId === 'string' && c.cloudId) return c.cloudId;
    for (const ctx of c.installation?.contexts || []) {
      if (ctx?.cloudId) return String(ctx.cloudId);
      const m = SITE_ARI.exec(String(ctx));
      if (m) return m[1];
    }
    const m = SITE_ARI.exec(String(c.installContext || ''));
    if (m) return m[1];
  }
  return null;
}

export const issueAri = (cloudId, issueId) => `ari:cloud:jira:${cloudId}:issue/${issueId}`;
export const userAri = (accountId) => `ari:cloud:identity::user/${accountId}`;

const isBlocks = (type) => /block/i.test(`${type?.name || ''} ${type?.inward || ''}`);

function linkFrom(issue, kind) {
  return {
    id: String(issue.id || ''),
    key: issue.key,
    summary: issue.fields?.summary || '',
    kind,
    statusName: issue.fields?.status?.name || '',
    statusCategory: issue.fields?.status?.statusCategory?.name || '',
    // Jira leaves the assignee out of link payloads, so undefined means not known yet, null means nobody.
    assignee: issue.fields && 'assignee' in issue.fields ? issue.fields.assignee?.displayName || null : undefined,
    source: 'jira',
  };
}

/** Issue links, subtasks and the parent, in the shape the rules read. */
export function mapJiraLinks(fields) {
  const out = [];
  for (const l of fields?.issuelinks || []) {
    // On the blocked issue the blocker arrives as the inward issue of a Blocks link.
    if (l.inwardIssue) out.push(linkFrom(l.inwardIssue, isBlocks(l.type) ? 'blocked_by' : 'linked'));
    if (l.outwardIssue) out.push(linkFrom(l.outwardIssue, isBlocks(l.type) ? 'blocks' : 'linked'));
  }
  for (const s of fields?.subtasks || []) out.push(linkFrom(s, 'child'));
  if (fields?.parent?.key) out.push(linkFrom(fields.parent, 'parent'));
  return out.filter((l) => l.key);
}

/**
 * One list of links from both sources. Jira knows the link type best, the graph proves the edge,
 * so a link both report keeps the Jira kind and is marked as graph backed.
 */
export function mergeLinks(jiraLinks, graphLinks) {
  const byKey = new Map();
  for (const l of jiraLinks) byKey.set(`${l.key}|${l.kind}`, { ...l });
  for (const g of graphLinks) {
    const same = byKey.get(`${g.key}|${g.kind}`);
    const anyKind = [...byKey.values()].filter((l) => l.key === g.key);
    if (same) Object.assign(same, { source: 'graph', assignee: same.assignee ?? g.assignee, ari: g.ari });
    else if (anyKind.length > 0 && g.kind === 'linked') for (const l of anyKind) Object.assign(l, { source: 'graph', assignee: l.assignee ?? g.assignee, ari: g.ari });
    else byKey.set(`${g.key}|${g.kind}`, { ...g });
  }
  return [...byKey.values()];
}

export function daysSince(iso, now) {
  const t = Date.parse(iso || '');
  return Number.isFinite(t) ? Math.max(0, Math.floor((now - t) / DAY_MS)) : 0;
}

const APPROVAL = { APPROVED: 'approved', NEEDSWORK: 'needs_work', UNAPPROVED: 'unapproved' };

export function mapPullRequest(pr, now) {
  const votes = (pr.reviewers || []).map((r) => r?.approvalStatus);
  const approval = votes.includes('NEEDSWORK') ? 'needs_work' : votes.includes('APPROVED') ? 'approved' : votes.length ? APPROVAL[votes[0]] || 'unapproved' : 'none';
  return {
    id: String(pr.id),
    title: pr.title || pr.displayName || 'Pull request',
    url: pr.url || '',
    state: String(pr.status || 'unknown').toLowerCase(),
    approval,
    daysSinceUpdate: daysSince(pr.lastUpdatedAt, now),
  };
}

export function mapDeployments(deployments) {
  return [...deployments]
    .sort((a, b) => String(b.lastUpdatedAt || '').localeCompare(String(a.lastUpdatedAt || '')))
    .map((d) => ({ id: String(d.id), name: d.displayName || 'Deployment', url: d.url || '', state: String(d.state || 'unknown').toLowerCase(), environment: d.environment?.displayName || '' }));
}

export function mapRemoteLinks(remoteLinks) {
  return (remoteLinks || [])
    .filter((r) => r?.object?.url)
    .map((r) => ({ id: String(r.id), title: r.object.title || r.object.url, url: r.object.url }));
}

/** Waivers and the last ship decision live in one issue property, so every surface reads the same record. */
export function parseRecord(value) {
  const waivers = Array.isArray(value?.waivers) ? value.waivers : [];
  return {
    waivers: waivers
      .filter((w) => w && typeof w.gapId === 'string' && typeof w.reason === 'string' && w.reason.trim())
      .map((w) => ({ gapId: w.gapId, by: String(w.by || ''), at: String(w.at || ''), reason: w.reason.slice(0, 500) })),
    decision: value?.decision && typeof value.decision.decision === 'string' ? value.decision : null,
  };
}

/**
 * Build the snapshot. `jira` is what Jira REST returned, `graph` what the Teamwork Graph returned,
 * either may be thin and the snapshot says so in `source`.
 */
export function buildSnapshot({ issueKey, issue, links: known, jiraComments, remoteLinks, graph, hidden, chain, owner, record, graphUsed, requestId, now }) {
  const fields = issue.fields || {};
  const links = known || mergeLinks(mapJiraLinks(fields), graph.links);
  for (const h of hidden) if (!links.some((l) => l.key === h.key && l.kind === 'blocked_by')) links.push(h);

  const commentsFromGraph = graph.comments.length > 0;
  const comments = commentsFromGraph ? graph.comments : jiraComments;
  const done = String(fields.status?.statusCategory?.name || '').toLowerCase() === 'done';
  const due = Date.parse(fields.duedate || '');
  const graphObjects = graph.goals.length + graph.links.length + graph.comments.length + graph.pullRequests.length + graph.deployments.length + owner.teams.length + hidden.filter((h) => h.source === 'graph').length;

  return {
    issueKey,
    issueId: String(issue.id || ''),
    summary: fields.summary || '',
    issueType: fields.issuetype?.name || '',
    statusName: fields.status?.name || '',
    statusCategory: fields.status?.statusCategory?.name || '',
    assignee: fields.assignee?.displayName || null,
    reporter: fields.reporter?.displayName || null,
    labels: fields.labels || [],
    links: links.map(({ id, ari, ...l }) => ({ ...l, assignee: l.assignee ?? null })),
    // Our own decision comments are a record, not a reply, so they must not answer an open question.
    comments: comments
      .map((c) => ({ id: String(c.id), author: c.author || '', body: adfToText(c.body).trim(), createdAt: c.createdAt || '' }))
      .filter((c) => !OWN_COMMENT.test(c.body)),
    goals: graph.goals,
    teams: owner.teams,
    reviews: graph.pullRequests.map((pr) => mapPullRequest(pr, now)),
    deployments: mapDeployments(graph.deployments),
    documents: mapRemoteLinks(remoteLinks),
    ownerOpenWork: owner.openWork,
    daysOverdue: !done && Number.isFinite(due) && now > due + DAY_MS ? Math.floor((now - due) / DAY_MS) : null,
    waivers: record.waivers,
    ...(chain ? { chain } : {}),
    // Anyone who can edit the work item can write this property, so only the expected types go through.
    decision: record.decision ? { decision: record.decision.decision, baseline: Array.isArray(record.decision.baseline) ? record.decision.baseline.filter((id) => typeof id === 'string') : null } : null,
    source: {
      graphUsed,
      graphScopesMissing: [],
      fallbackUsed: !graphUsed || graphObjects === 0,
      objectsFound: links.length + comments.length + graph.goals.length + owner.teams.length + graph.pullRequests.length + graph.deployments.length,
      graphObjects,
      commentsFromGraph,
    },
    computedAt: new Date(now).toISOString(),
    // An event has no request behind it, and the core reads this field as text.
    requestId: requestId || '',
  };
}
