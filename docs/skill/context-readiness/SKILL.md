---
name: context-readiness
description: Check whether a Jira work item or a whole release is ready to ship, name the first thing to fix, list the gaps, create linked follow up tasks and record the ship decision, using the Context Readiness tools on the Atlassian MCP server.
---

# Context Readiness

Use these tools to answer whether a Jira work item or release is ready, what is missing before it ships, to turn a gap into a Jira task, or to record a ship or hold decision.

The Context Readiness Forge app exposes all seven tools through the Atlassian MCP server. They read the Atlassian Teamwork Graph and Jira, and act as the signed in user.

## Setup

1. A site admin turns the tools on under Atlassian Administration, Apps, Sites, the site, Connected apps, Context Readiness.
2. Add the endpoint the app shows on its page in Jira to your MCP client. It has the form `https://mcp.atlassian.com/forge/<app id>`.

## Tools

| Tool | Use it when | Input |
| --- | --- | --- |
| `getShipReadiness` | The user asks if a work item is ready | `issueKey` |
| `getReleaseReadiness` | The user asks about a release, a fix version or a project | `projectKey`, optional `versionName` |
| `getShipPlan` | The user asks what to fix first, or in what order | `issueKey`, or `projectKey` with optional `versionName` |
| `listContextGaps` | The user wants every gap, including accepted risks | `issueKey` |
| `explainEvidence` | The user asks why, or where the evidence came from | `issueKey` |
| `createGapTask` | The user agrees to a follow up task for a gap | `issueKey`, `gapCode` |
| `recordShipDecision` | The user clearly says to record a ship or a hold | `issueKey`, `decision` (`ship` or `hold`), optional `note` |

## What comes back

`getShipReadiness` returns a `readiness` score from 0 to 100, a `verdict` of `ready`, `almost` or `not_ready`, a one sentence `headline`, the top open gaps, the number of accepted risks, how many context signals were found and how many context items came from the Teamwork Graph.

Each gap has a `code`, a `severity`, a `title`, a `detail` sentence and the `penalty` it takes off the score. Gap codes are `BLOCKED_BY_OPEN`, `HIDDEN_BLOCKER`, `DEPENDENCY_UNOWNED`, `CHILD_OPEN`, `NO_OWNER`, `GOAL_UNLINKED`, `GOAL_OFF_TRACK`, `DECISION_MISSING`, `REVIEW_OPEN`, `REVIEW_STALE`, `REVIEW_CHANGES_REQUESTED`, `DEPLOY_FAILED`, `COMMENT_UNRESOLVED`, `OVERDUE`, `OWNER_OVERLOADED`, `CIRCULAR_WAIT` and `THIN_CONTEXT`.

`getReleaseReadiness` returns one verdict for the release, the counts of ready, almost and not ready work items, and the work items worst first. A release is as ready as its weakest work item.

`getShipPlan` returns `firstMove`, the open work item that holds up the most, with `holdsUp`, `outsideTheRelease` and `provenByTeamworkGraph`, then the `steps` in order and any `circularWaits`.

When a ship decision is on record, `getShipReadiness` also returns `decisionHolds` and `decisionBrokenBy`. If `decisionHolds` is false, say so first, because somebody is relying on that decision.

## Example flow

1. The user asks, is PROJ-123 ready to ship.
2. Call `getShipReadiness` with `{"issueKey": "PROJ-123"}`.
3. Lead with the verdict and the score, then name the worst open gap.
4. If the user says create the tasks, call `createGapTask` once per gap they approve.
5. If the user says record it, call `recordShipDecision`.

## Rules

- Never invent gaps or evidence. Quote only what the tools return.
- `createGapTask` and `recordShipDecision` write to Jira. Confirm with the user first. Both are safe to repeat, the same gap gives the same task and the same decision is recorded once.
- On `ISSUE_NOT_FOUND` or `PERMISSION_DENIED`, say so plainly and ask for another key.
- A `freshness` of `partial` means the Teamwork Graph returned nothing for this work item, so the brief rests on Jira data. Say so.
