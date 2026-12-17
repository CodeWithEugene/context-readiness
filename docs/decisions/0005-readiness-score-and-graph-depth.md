# 0005 Score from one hundred, and the graph has to change the answer

**Date** 2026-12-17

**Status** Accepted

## Context

A review of the first submission, done as a judge would, found four problems.

1. The site id was a constant from our own dev site. On any other site every Teamwork Graph query missed, so the brief always read as partial.
2. Jira comment bodies are Atlassian Document Format objects, and the Rust core expected text. Whenever the graph returned no comments, an issue with a Jira comment failed to produce a brief at all.
3. The graph barely changed the answer. Teams were fetched and unused, the hierarchy kind was read from a field the query never selected, the review rule had no data source and no Confluence page was ever read despite the scope.
4. The score started at 50 and added evidence weights, so a work item with no gaps read 75 beside the words ready to ship.

## Decision

- Read the site id from the invocation context, with the payload context for Rovo and MCP calls and the app context as the last resort.
- Flatten Atlassian Document Format to text in the mapping layer, and keep that layer pure so it is tested without Forge.
- Score is one hundred minus a fixed penalty per open gap, 30 critical, 20 high, 10 medium, 5 low. Ready needs 80 or more with no open critical or high gap.
- Ask the graph for what Jira cannot show. One request with aliased root fields returns goals, each hierarchy kind, comments, pull requests and deployments. Follow up requests return goal states, the owner's teams and open work, and the blockers of blockers.
- New rules. Hidden blocker two steps away, goal off track, open child work, pull request open, stale or with changes requested, failed deployment, overdue, owner stretched, thin context.
- A gap can be accepted as a known risk with a reason. A ship or hold decision is recorded as a comment and a Jira issue property.
- Drop the Confluence page scope and the unused project and version graph scopes. The app installs in Jira only, which also avoids the known Atlassian MCP fault for apps installed in two products.

## Consequences

- Every evidence item says whether the graph supplied it, and the panel shows the count.
- Jira REST stays the floor. With no graph data the brief still works and says so plainly.
- Scope changes made this a new major version, so existing installs need an upgrade.
