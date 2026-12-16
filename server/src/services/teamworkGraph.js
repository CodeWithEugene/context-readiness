import api from '@forge/api';

// Curated Teamwork Graph queries. Each takes the issue ARI and returns linked context.
export const ISSUE_GOALS_QUERY = `
query contextcompass_issueGoals($id: ID!) {
  jiraWorkItemGoals(id: $id, first: 25) {
    edges { node { ... on AtlassianGoal { id key name url goalType { name } owner { ... on AtlassianUser { accountId name } } } } }
  }
}
`;

export const ISSUE_HIERARCHY_QUERY = `
query contextcompass_issueHierarchy($id: ID!, $kinds: [JiraWorkItemHierarchyKind!]) {
  jiraWorkItemHierarchy(id: $id, kinds: $kinds, first: 25) {
    edges { node { ... on JiraWorkItem { id key summary webUrl status { name statusCategory { name } } assignee { ... on AtlassianUser { accountId name } } issueType { name } } } }
  }
}
`;

export const ISSUE_COMMENTS_QUERY = `
query contextcompass_issueComments($id: ID!) {
  jiraWorkItemComments(id: $id, since: "P90D", first: 25) {
    edges { node { ... on JiraWorkItemComment { id content webUrl createdAt author { ... on AtlassianUser { accountId name } } } } }
  }
}
`;

export async function queryGraph(query, variables) {
  const res = await api.asUser().requestTeamworkGraph(query, variables);
  const status = res.status;
  let json = null;
  try { json = await res.json(); } catch (e) { json = { parseError: String(e) }; }
  return { status, json };
}

export const USER_TEAMS_QUERY = `
query contextcompass_userTeams($userId: ID!) {
  atlassianUserInTeams(userId: $userId, first: 10) {
    edges { node { ... on AtlassianTeam { id displayName } } }
  }
}
`;

export const USER_WORK_QUERY = `
query contextcompass_userWork($userId: ID!) {
  atlassianUserWorkItems(userId: $userId, first: 10) {
    edges { node { ... on JiraWorkItem { id key summary } } }
  }
}
`;
