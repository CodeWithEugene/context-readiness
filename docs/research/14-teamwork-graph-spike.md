# Teamwork Graph spike results

**Date** 2026-12-16

**Status** Confirmed on the dev site.

## What we proved

- `api.asUser().requestTeamworkGraph(query, variables)` works from a Forge UI resolver on `one-atlas-dqzk.atlassian.net`.
- The issue panel only runs when opened from the Jira issue view through **View app actions** then **Context Readiness**. It does not render inline on the page by default.
- Success requires the app installed in Jira. The app was also installed in Confluence because the `read:graph:page:confluence` scope is a Confluence product scope. A Jira only install would need to drop that scope.
- `atlassianUserInTeams(userId)` returns real data. The dev site has 10 teams, including Team Pulse, Team Echo, Team Atlas, Team Vault, Team Orbit, Team Nova, Legal, People Services, Sales and Marketing.
- `atlassianUserWorkItems(userId)` returns real work items, including TD-1 and PLAT-33509.
- Issue scoped curated queries `jiraWorkItemGoals`, `jiraWorkItemHierarchy` and `jiraWorkItemComments` return HTTP 200 with empty edges for a freshly created issue and for PLAT-33509. Either the seeded data has no links, goals or comments indexed, or the graph has not indexed the objects. Seeded demo data must create the evidence itself.
- The API returns HTTP 200 even for GraphQL validation errors. The code must check `json.errors` as well as the HTTP status.

## Hard requirements discovered

1. Every GraphQL operation name must match `[company]_[operation]` with company at least 3 characters and operation at least 4 characters. For example `contextreadiness_issueGoals`. Without this the gateway returns a DataFetchingException.
2. The `AtlassianGoalType` field needs a subselection, for example `goalType { name }`. Leaving it scalar fails validation.
3. The issue ARI format is `ari:cloud:jira:<cloudId>:issue/<issueId>`, with the cloudId from `https://<site>/_edge/tenant_info`.
4. The dev site cloudId is `e599020b-42ff-49d7-943b-cf58d4a16cdc`.
5. The current user ARI is `ari:cloud:identity::user/712020:ea4da620-dfa6-44ab-a28e-d64c2f9673b4`, built from the accountId.
6. Scopes per object type are read from the manifest and granted at install. Missing scopes return empty results, not errors.

## Teamwork Graph schema notes

From the live SDL at `https://one-atlas-dqzk.atlassian.net/gateway/api/graphql/twg/schema` with `Accept: text/plain`. API tokens cannot call the GraphQL endpoint, only Forge apps can.

Curated queries most useful for Context Readiness.

| Query | Returns | Uses |
| --- | --- | --- |
| `jiraWorkItemGoals(id)` | `AtlassianGoal` | Linked goals, the evidence for `GOAL_UNLINKED` |
| `jiraWorkItemHierarchy(id, kinds)` | `JiraWorkItem` for `BLOCKS`, `BLOCKED_BY`, `PARENT`, `CHILD`, `LINKED` | Blocking and dependency evidence |
| `jiraWorkItemComments(id, since)` | `JiraWorkItemComment` | Unanswered questions, `COMMENT_UNRESOLVED` |
| `jiraWorkItemDevelopmentArtifacts(id)` | Pull requests, commits, branches, builds, deployments, designs | Stale review evidence |
| `atlassianUserInTeams(userId)` | `AtlassianTeam` | Team context and people |
| `atlassianTeamMembers(teamAri)` | `AtlassianUser` | Owners and reviewers |
| `atlassianUserWorkItems(userId, roles, since)` | `JiraWorkItem` | Work items the user touched |
| `atlassianGoalByAri(id)` | `AtlassianGoal` | Goal details and owner |
| `atlassianGoalUpdates(goalId)` | Updates | Goal health |

Key fields observed on `JiraWorkItem`, `id`, `key`, `summary`, `description`, `status { name statusCategory { name } }`, `assignee`, `reporter`, `issueType { name }`, `dueAt`, `resolvedAt`, `webUrl`, `createdAt`, `startedAt`.

`AtlassianGoal` fields, `id`, `key`, `name`, `description`, `archived`, `goalType { name }`, `owner`, `dueDateStartedAt`, `dueDateEndedAt`, `startedAt`, `updatedAt`, `url`, `watcherCount`, `watching`.

## Platform gotchas found

- A webtrigger module changed the app trust signal and made the app ineligible for Runs on Atlassian. Remove it before final submission. It was only used to test logging.
- Adding scopes triggers a major version approval (`MAJOR_VERSION_RULE`) in `forge lint` and `forge deploy --approve MAJOR_VERSION_RULE`.
- The Forge CLI needs Node 24 and TypeScript 5.9.2, see decision record 0002.
- Forge logs work and show `console.log` lines from functions and resolvers, with a delay and a per environment stream.
- The Jira issue panel is reached through the **View app actions** menu on the issue page, not always visible inline.
- The installed app versions are major version only in `forge install list`. Deploy and upgrade the install after manifest changes with `forge install --upgrade`.
