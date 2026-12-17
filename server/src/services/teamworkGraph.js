import api from '@forge/api';

export const ISSUE_GOALS_QUERY = `
query contextreadiness_issueGoals($id: ID!) {
  jiraWorkItemGoals(id: $id, first: 25) {
    edges { node { ... on AtlassianGoal { id key name url owner { ... on AtlassianUser { accountId name } } } } }
  }
}
`;

export const ISSUE_HIERARCHY_QUERY = `
query contextreadiness_issueHierarchy($id: ID!) {
  jiraWorkItemHierarchy(id: $id, first: 25) {
    edges { node { ... on JiraWorkItem { id key summary webUrl status { name statusCategory { name } } assignee { ... on AtlassianUser { accountId name } } issueType { name } } } }
  }
}
`;

export const ISSUE_COMMENTS_QUERY = `
query contextreadiness_issueComments($id: ID!) {
  jiraWorkItemComments(id: $id, since: "P180D", first: 25) {
    edges { node { ... on JiraWorkItemComment { id content webUrl createdAt author { ... on AtlassianUser { accountId name } } } } }
  }
}
`;

export const USER_TEAMS_QUERY = `
query contextreadiness_userTeams($userId: ID!) {
  atlassianUserInTeams(userId: $userId, first: 25) {
    edges { node { ... on AtlassianTeam { id displayName } } }
  }
}
`;

const KIND_MAP = { BLOCKS: 'blocks', BLOCKED_BY: 'blocked_by', PARENT: 'parent', CHILD: 'child', LINKED: 'linked' };

export async function queryGraph(query, variables) {
  const res = await api.asUser().requestTeamworkGraph(query, variables);
  let json = null;
  try { json = await res.json(); } catch { json = { parseError: true }; }
  return { status: res.status, json };
}

export function graphError(json) {
  return Array.isArray(json?.errors) && json.errors.length > 0 ? json.errors.map((e) => e.message).join(' | ') : null;
}

/**
 * Pull Teamwork Graph context for one issue. Returns an object with the
 * domain-shaped pieces plus a source status describing what worked.
 */
export async function fetchIssueContext({ issueKey, issueAri, userAri }) {
  const scopesMissing = [];
  const errors = [];
  const goals = [];
  const links = [];
  const comments = [];
  const teams = [];

  const goalsRes = await queryGraph(ISSUE_GOALS_QUERY, { id: issueAri });
  const goalsErr = graphError(goalsRes.json);
  if (goalsErr) errors.push(`goals: ${goalsErr}`);
  for (const edge of goalsRes.json?.data?.jiraWorkItemGoals?.edges || []) {
    const n = edge.node;
    goals.push({ id: String(n.id), name: n.name || n.key || '', url: n.url || '', owner: n.owner?.name || null });
  }

  const hierarchyRes = await queryGraph(ISSUE_HIERARCHY_QUERY, { id: issueAri });
  const hierarchyErr = graphError(hierarchyRes.json);
  if (hierarchyErr) errors.push(`hierarchy: ${hierarchyErr}`);
  for (const edge of hierarchyRes.json?.data?.jiraWorkItemHierarchy?.edges || []) {
    const n = edge.node;
    links.push({
      key: n.key || '',
      summary: n.summary || '',
      kind: KIND_MAP[n.__kind] || 'linked',
      statusName: n.status?.name || '',
      statusCategory: n.status?.statusCategory?.name || '',
      assignee: n.assignee?.name || null,
    });
  }

  const commentsRes = await queryGraph(ISSUE_COMMENTS_QUERY, { id: issueAri });
  const commentsErr = graphError(commentsRes.json);
  if (commentsErr) errors.push(`comments: ${commentsErr}`);
  for (const edge of commentsRes.json?.data?.jiraWorkItemComments?.edges || []) {
    const n = edge.node;
    comments.push({ id: String(n.id), author: n.author?.name || '', body: n.content || '', createdAt: n.createdAt || '' });
  }

  let teamList = teams;
  if (userAri) {
    const teamsRes = await queryGraph(USER_TEAMS_QUERY, { userId: userAri });
    const teamsErr = graphError(teamsRes.json);
    if (teamsErr) errors.push(`teams: ${teamsErr}`);
    teamList = (teamsRes.json?.data?.atlassianUserInTeams?.edges || []).map((e) => ({ id: String(e.node.id), displayName: e.node.displayName || '' }));
  }

  return { goals, links, comments, teams: teamList, scopesMissing, errors };
}
