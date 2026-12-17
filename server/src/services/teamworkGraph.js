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
async function runFields(name, vars, fields, variables) {
  const aliases = Object.keys(fields);
  const errors = [];
  const first = await queryGraph(document(name, vars, Object.values(fields)), variables);
  if (first.json?.data && !graphError(first.json)) return { data: first.json.data, errors, requests: 1 };
  const data = {};
  const results = await Promise.all(aliases.map((a) => queryGraph(document(`${name}_${a}`, vars, [fields[a]]), variables)));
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

/** Goals, hierarchy, comments, pull requests and deployments around one work item. */
export async function fetchIssueGraph(issueAri) {
  const { data, errors, requests } = await runFields('issueContext', '$id: ID!', ISSUE_FIELDS, { id: issueAri });
  const links = [
    ...nodes(data, 'blockedBy').map(toLink('blocked_by')),
    ...nodes(data, 'blocks').map(toLink('blocks')),
    ...nodes(data, 'children').map(toLink('child')),
    ...nodes(data, 'parent').map(toLink('parent')),
    ...nodes(data, 'linked').map(toLink('linked')),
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

/** The open work that blocks each given work item, one hop further out than the issue page shows. */
export async function fetchBlockersOf(items) {
  if (items.length === 0) return { byKey: {}, errors: [] };
  const fields = {};
  const variables = {};
  items.forEach((item, i) => {
    fields[`b${i}`] = `b${i}: jiraWorkItemHierarchy(id: $id${i}, first: 10, kinds: [BLOCKED_BY]) { edges { node { ${WORK_ITEM} } } }`;
    variables[`id${i}`] = item.ari;
  });
  const vars = items.map((_, i) => `$id${i}: ID!`).join(', ');
  const { data, errors } = await runFields('blockerChain', vars, fields, variables);
  const byKey = {};
  items.forEach((item, i) => { byKey[item.key] = nodes(data, `b${i}`).map(toLink('blocked_by')).filter((l) => l.key); });
  return { byKey, errors };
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
