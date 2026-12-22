import api from '@forge/api';

// Operation names must look like company_operation, the gateway rejects anything else.
const WORK_ITEM = `... on JiraWorkItem { id key summary webUrl dueAt status { name statusCategory { name } } assignee { ... on AtlassianUser { accountId name } } }`;
const hierarchy = (alias, kind) => `${alias}: jiraWorkItemHierarchy(id: $id, first: 25, kinds: [${kind}]) { edges { node { ${WORK_ITEM} } } }`;

/** Every root field of the issue context query, keyed by its alias, so they can also run one by one. */
export const ISSUE_FIELDS = {
  goals: `goals: jiraWorkItemGoals(id: $id, first: 10) { edges { node { ... on AtlassianGoal { id key name url owner { ... on AtlassianUser { accountId name } } } } } }`,
  blockedBy: hierarchy('blockedBy', 'BLOCKED_BY'),
  blocks: hierarchy('blocks', 'BLOCKS'),
  children: hierarchy('children', 'CHILD'),
  parent: hierarchy('parent', 'PARENT'),
  linked: hierarchy('linked', 'LINKED'),
  comments: `comments: jiraWorkItemComments(id: $id, since: "P180D", first: 25) { edges { node { ... on JiraWorkItemComment { id content createdAt deleted author { ... on AtlassianUser { accountId name } } } } } }`,
  pullRequests: `pullRequests: jiraWorkItemLinkedExternalPullRequests(id: $id, first: 10) { edges { node { ... on ExternalPullRequest { id title displayName url status lastUpdatedAt reviewers { approvalStatus } } } } }`,
  deployments: `deployments: jiraWorkItemLinkedExternalDeployments(id: $id, first: 10) { edges { node { ... on ExternalDeployment { id displayName url state lastUpdatedAt environment { displayName } } } } }`,
};

const document = (name, vars, fields) => `query contextreadiness_${name}(${vars}) {\n  ${fields.join('\n  ')}\n}`;

export async function queryGraph(query, variables) {
  const res = await api.asUser().requestTeamworkGraph(query, variables);
  let json = null;
  try { json = await res.json(); } catch { json = { errors: [{ message: 'unreadable graph response' }] }; }
  return { status: res.status, json };
}

/** The API answers 200 even for a failed query, so the errors array is the real status. */
export function graphError(json) {
  return Array.isArray(json?.errors) && json.errors.length > 0 ? json.errors.map((e) => e.message).join(' | ') : null;
}

const nodes = (data, alias) => (data?.[alias]?.edges || []).map((e) => e?.node).filter(Boolean);

/**
 * Run a set of aliased root fields in one request. A field the gateway rejects
 * must not cost the others their data, so on a failed document each field is retried alone.
 */
const TRANSIENT = /temporarily unavailable|try again|retry|timeout|timed out/i;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runFields(name, vars, fields, variables, { giveUpOn, send = queryGraph } = {}) {
  const aliases = Object.keys(fields);
  const errors = [];
  let first = await send(document(name, vars, Object.values(fields)), variables);
  // The graph sometimes asks callers to retry after a short delay. One retry is enough inside an interactive request.
  if (TRANSIENT.test(graphError(first.json) || '') || first.status >= 500) {
    await pause(600);
    first = await send(document(name, vars, Object.values(fields)), variables);
  }
  if (first.json?.data && !graphError(first.json)) return { data: first.json.data, errors, requests: 1 };
  if (giveUpOn?.test(graphError(first.json) || '')) return { data: {}, errors: [], requests: 1, gaveUp: true };
  const data = {};
  const results = await Promise.all(aliases.map((a) => send(document(`${name}_${a}`, vars, [fields[a]]), variables)));
  results.forEach((r, i) => {
    const err = graphError(r.json);
    if (err) errors.push(`${aliases[i]}: ${err}`.slice(0, 200));
    if (r.json?.data?.[aliases[i]]) data[aliases[i]] = r.json.data[aliases[i]];
  });
  return { data, errors, requests: 1 + aliases.length };
}

const toLink = (kind) => (n) => ({
  ari: String(n.id || ''),
  key: n.key || '',
  summary: n.summary || '',
  kind,
  statusName: n.status?.name || '',
  statusCategory: n.status?.statusCategory?.name || '',
  assignee: n.assignee?.name || null,
  source: 'graph',
});

const NOT_IMPLEMENTED = /not implemented/i;
const FILTER_RETRY_MS = 10 * 60 * 1000;
const RELATED = `jiraWorkItemHierarchy(id: $id, first: 25) { edges { node { ${WORK_ITEM} } } }`;
const { blockedBy, blocks, children, parent, linked, ...OTHER_FIELDS } = ISSUE_FIELDS;
const UNFILTERED_FIELDS = { ...OTHER_FIELDS, related: `related: ${RELATED}` };

// The graph has at times refused the hierarchy kind filter. Then every related work item is asked for unfiltered,
// and Jira, which knows each link's type, supplies the kinds when the two are merged.
// A refusal is remembered for a while, so each request does not pay for finding out again.
let filterRefusedAt = -Infinity;
export const forgetRefusal = () => { filterRefusedAt = -Infinity; };

/** Ask with the kind filter, and again without it when the graph refuses the filter. */
async function withKinds(filtered, unfiltered) {
  if (Date.now() - filterRefusedAt > FILTER_RETRY_MS) {
    const result = await filtered({ giveUpOn: NOT_IMPLEMENTED });
    if (!result.gaveUp) return result;
    filterRefusedAt = Date.now();
  }
  return unfiltered({});
}

/** Goals, hierarchy, comments, pull requests and deployments around one work item. */
export async function fetchIssueGraph(issueAri) {
  const ask = (fields) => (options) => runFields('issueContext', '$id: ID!', fields, { id: issueAri }, options);
  const { data, errors, requests } = await withKinds(ask(ISSUE_FIELDS), ask(UNFILTERED_FIELDS));
  const links = [
    ...nodes(data, 'blockedBy').map(toLink('blocked_by')),
    ...nodes(data, 'blocks').map(toLink('blocks')),
    ...nodes(data, 'children').map(toLink('child')),
    ...nodes(data, 'parent').map(toLink('parent')),
    ...nodes(data, 'linked').map(toLink('linked')),
    ...nodes(data, 'related').map(toLink('linked')),
  ].filter((l) => l.key);
  return {
    goals: nodes(data, 'goals').map((n) => ({ id: String(n.id), name: n.name || n.key || '', url: n.url || '', owner: n.owner?.name || null, state: null })),
    links,
    comments: nodes(data, 'comments').filter((n) => !n.deleted).map((n) => ({ id: String(n.id), author: n.author?.name || '', body: n.content || '', createdAt: n.createdAt || '' })),
    pullRequests: nodes(data, 'pullRequests'),
    deployments: nodes(data, 'deployments'),
    errors,
    requests,
  };
}

/**
 * The work around each given work item, one step further out than the issue page shows.
 * Without the kind filter the links come back as `linked`, which proves the edge and leaves its direction to Jira.
 */
export async function fetchNeighbours(items, send = queryGraph) {
  if (items.length === 0) return { byKey: {}, errors: [] };
  const variables = Object.fromEntries(items.map((item, i) => [`id${i}`, item.ari]));
  const vars = items.map((_, i) => `$id${i}: ID!`).join(', ');
  const ask = (filter, kind) => async (options) => {
    const fields = Object.fromEntries(items.map((_, i) => [`b${i}`, `b${i}: jiraWorkItemHierarchy(id: $id${i}, first: 25${filter}) { edges { node { ${WORK_ITEM} } } }`]));
    const result = await runFields('blockerChain', vars, fields, variables, { ...options, send });
    const byKey = Object.fromEntries(items.map((item, i) => [item.key, nodes(result.data, `b${i}`).map(toLink(kind)).filter((l) => l.key)]));
    return { ...result, byKey };
  };
  return withKinds(ask(', kinds: [BLOCKED_BY]', 'blocked_by'), ask('', 'linked'));
}

/** The newest update of each goal carries its state, on track, at risk or off track. */
export async function fetchGoalStates(goalIds) {
  if (goalIds.length === 0) return { states: {}, errors: [] };
  const fields = {};
  const variables = {};
  goalIds.forEach((id, i) => {
    fields[`g${i}`] = `g${i}: atlassianGoalUpdates(goalId: $g${i}, first: 5) { edges { node { ... on AtlassianGoalUpdate { createdAt newState } } } }`;
    variables[`g${i}`] = id;
  });
  const { data, errors } = await runFields('goalStates', goalIds.map((_, i) => `$g${i}: ID!`).join(', '), fields, variables);
  const states = {};
  goalIds.forEach((id, i) => {
    const newest = nodes(data, `g${i}`).filter((u) => u.newState).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
    if (newest) states[id] = newest.newState;
  });
  return { states, errors };
}

const OWNER_FIELDS = {
  teams: `teams: atlassianUserInTeams(userId: $userId, first: 10) { edges { node { ... on AtlassianTeam { id displayName } } } }`,
  assigned: `assigned: atlassianUserAssignedJiraWorkItems(userId: $userId, first: 25) { edges { node { ... on JiraWorkItem { key status { statusCategory { name } } } } } }`,
};

/** The teams the owner sits in and how much open work they already carry. */
export async function fetchOwnerContext(userAri) {
  const { data, errors } = await runFields('ownerContext', '$userId: ID!', OWNER_FIELDS, { userId: userAri });
  const assigned = data.assigned ? nodes(data, 'assigned') : null;
  return {
    teams: nodes(data, 'teams').map((n) => ({ id: String(n.id), displayName: n.displayName || '' })),
    openWork: assigned ? assigned.filter((n) => String(n.status?.statusCategory?.name || '').toLowerCase() !== 'done').length : null,
    errors,
  };
}
