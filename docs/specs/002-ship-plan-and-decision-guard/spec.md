# Ship Plan and Decision Guard, feature specification

**Created** 2026-12-22

**Status** Approved for build

**Input** Maximise the chance of first place at Codegeist 2026. Fix the hidden blocker evidence, then add what no release gate on the Marketplace does. Say what to do first, and say when a decision stops being true.

## 1. Summary and framing

Version 3 answers "is it ready". Two questions follow at once and nothing in Jira answers them.

1. **What do we do first?** A release with thirteen open gaps does not tell anyone where to start. The answer sits in the chain of blockers. One work item, often outside the release, can hold up most of it.
2. **Is the decision still true?** A ship decision is a snapshot. When a blocker reopens an hour later, the comment on the work item still says SHIP and nobody is told.

The person is a release manager who runs a go or no go call. The outcome is one named first move, a path from today's score to ready, and an alert to the person who made the call when the ground moves.

It is worth building now because verdict apps already exist on the Marketplace (Release Gate for Jira, Greenlight, Release Readiness for Jira). None of their listings describes a first move across a blocker chain, or a decision that is watched after it is made.

### 1.1 The defect this also fixes

The walk to the second step asked the Teamwork Graph for `BLOCKED_BY` only. The graph currently refuses that filter with "In evaluation not implemented yet", so the hidden blocker came from Jira while the film credited the graph. Reproduced on TD-2 on December 22, where the source notes named query `b0`.

## 2. Goals and non goals

Goals.

1. Walk the blocker chain up to four steps from each work item, with graph evidence on every step the graph can prove.
2. Name one first move for a work item and for a release, with the work it frees and its owner.
3. Show the shortest path to ready, with the score after each move.
4. Detect work items that wait on each other in a circle.
5. Watch every ship decision and tell the decider once when it no longer holds.
6. Offer the plan and the decision check in the panel, the release page, Rovo and Atlassian MCP.

Non goals.

- No dates, effort estimates or forecasts. The app has no evidence for them.
- No automatic change of a recorded decision. A person made it and a person changes it.
- No automatic transitions or assignments.
- No email or chat integration. A Jira mention already notifies.
- No new permission scopes.

## 3. Users and jobs

| Actor | Job |
| --- | --- |
| Release manager | Know which one thing to chase first, and trust that a decision is still true |
| Owner of a blocker | See how much work waits on them |
| Rovo agent | Answer "what should we do first" and "does the decision still hold" |
| MCP client | Read the same plan as data |
| Site admin | Install with no new consent |

## 4. Flows end to end

### 4.1 Flow L, plan for one work item

1. The user opens the panel. The brief loads as before.
2. When the work item is not ready, a **Path to ready** section lists the moves in order. Each move has an action and the score after it. The last one says ready.
3. When there are open blockers, a **Blocker chain** shows steps from left to right, the first move first.
4. When the work item is ready, neither section shows.

### 4.2 Flow M, plan for a release

1. The user checks a release. Above the table a **Start here** card names the first move, how many of the work items in the release it holds, its owner or that nobody owns it, and whether it is outside the release.
2. The blocker chain for the whole release follows, grouped into steps.
3. With no open blockers, the card is absent.
4. When work items wait on each other in a circle, a warning names the circle, because no first move exists inside it.

### 4.3 Flow N, a decision that is watched

1. The user records Ship. The app stores the open gaps at that moment as the baseline and starts to watch the work item and every blocker in its chain, finished ones included.
2. Later somebody reopens a blocker, or links a new one to the chain.
3. Jira sends the event. The app rebuilds the part of the brief that Jira alone can prove and compares it with the baseline.
4. If a new critical or high gap exists, the app comments on the work item, mentions the decider, and names what changed.
5. The panel, the release table, Rovo and MCP say the decision no longer holds, with the reason.
6. The user closes the gap and the decision holds again, or records a new decision, which sets a new baseline.
7. Recording Hold stops the watch.

### 4.4 Branches

- The same event twice, or two events at once for one change, give one comment.
- An event for a work item nobody watches costs one storage read.
- A decision recorded before this version has no baseline. The app shows it as before and does not judge it.
- A work item that is Done has shipped, so later events are ignored unless its deployment failed.
- A chain longer than four steps or wider than thirty work items is cut, and the app says so.

## 5. Data

| Shape | Fields | Kept in |
| --- | --- | --- |
| `BlockerMap` | `targets`, `nodes`, `edges`, `truncated` | Built per request |
| `ShipPlan` | `steps`, `firstMove`, `cycles`, `targets`, `headline`, `truncated` | Derived, never stored alone |
| `PathMove` | `gapIds`, `action`, `subject`, `scoreAfter`, `verdictAfter` | Derived |
| `DecisionCheck` | `holds`, `brokenBy`, `headline` | Derived |
| Decision record | Existing fields plus `byId`, `baseline` (gap ids) | Jira work item property `context-readiness` |
| Watch entry | `watch:<work item id>:<decided key>` | Forge storage, 90 days |
| Guard record | `guard:<decided key>` with the time, score, decider and baseline | Forge storage, 90 days |
| Alert claim | `alert:<decided key>:<hash of decision time and gaps>` | Forge storage, 90 days |

Watch entries hold work item ids and keys only.

## 6. Atlassian surface

- New modules. One `trigger` on `avi:jira:updated:issue` and `avi:jira:created:issuelink` with `ignoreSelf`, and one `action`, `getShipPlan`, exposed to `rovo:agent` and `rovo:mcp`.
- No new scopes. The trigger needs `read:jira-work`, the comment `write:jira-work`.
- Graph. `jiraWorkItemHierarchy` for each step. If the kind filter is refused, the unfiltered form is used and the Jira link type names the direction. An edge counts as graph evidence only when the graph returned that work item as a neighbour.
- The graph cannot be called as the app, so the guard uses Jira only. It judges only the gaps Jira can prove.
- Forge delivers events within about three minutes, normally much sooner.

## 7. Runtime architecture

The Rust crate owns the plan, the path and the decision check. `src/services/chain.js` walks the chain. `src/entry/guard.js` handles events. The trigger runs as the app, and every user action still runs as the user.

## 8. Contracts

`getShipPlan` takes `issueKey`, or `projectKey` with an optional `versionName`. It returns `headline`, `firstMove`, `steps`, `cycles`, `truncated`, and for one work item `pathToReady`. Errors are the existing `INVALID_INPUT`, `ISSUE_NOT_FOUND`, `PERMISSION_DENIED`, `RELEASE_NOT_FOUND` and `JIRA_UNAVAILABLE`.

`getShipReadiness` gains `decisionHolds` (true, false or null) and `decisionBrokenBy`. Every existing field stays.

### 8.1 First move

Among open work items that no open work item blocks, the first move is the one that holds the most target work items through any number of steps. A tie goes to the one nearest the start of the longest chain, then to the lowest key. A target never counts as held by itself.

### 8.2 Path to ready

Simulate closing gaps with the real score function. Take every critical and high gap first, the deepest blocker before the one it blocks, then the largest remaining penalty, until the verdict is ready. Finishing a work item closes every gap about it.

### 8.3 Decision check

A ship decision no longer holds when an open critical or high gap exists now that was not open at the decision. A gap that was open then was a known risk.

## 9. State and concurrency

States of a ship decision. Holding, broken, holding again, replaced.

| Case | Answer | Proof |
| --- | --- | --- |
| Same event delivered twice | Alert claim written with `FAIL_IF_EXISTS`, one winner | Test with a fake store |
| Two events for one change | Same gaps give the same claim key | Same |
| Events out of order | The handler never trusts the event, it reads Jira now | Test |
| Decision replaced while an event runs | The claim key carries the decision time, and the handler reads the record first | Test |
| Blocker reopens, closes, reopens | One alert per decision and set of gaps. The panel stays exact | Accepted, avoids noise |
| Comment fails after the claim | The claim is released so a later event can retry | Test |
| Watch entry write lost | The decision is saved first, and the panel still checks on every view | Accepted |
| Many events at once | One storage read each, work only for watched items | Design |

## 10. Failure modes and recovery

| Failure | User sees | Recovery |
| --- | --- | --- |
| Graph refuses or is down | The chain from Jira, marked as Jira evidence | Automatic |
| Jira search for a step fails | The chain so far, marked cut | Refresh |
| Trigger fails | No comment, the panel still tells the truth | Next event |
| Storage down | Decision recorded, no watch | Next decision |

## 11. Security and privacy

- **Boundary.** The trigger runs as the app and can see more than a reader. The comment therefore names a blocker only when it is in the same project as the decided work item. Otherwise it says "a work item in another project". Summaries are never written.
- **Loops.** `ignoreSelf` drops the app's own events.
- **Input.** Event ids must be digits before they are used in a storage key or a query.
- **Tenant.** Storage is private to the installation.
- **Logs.** Counts, durations and error codes only.

## 12. Performance budgets

- Work item panel under 5 seconds warm with a four step chain. Each step costs one Jira search and one graph request.
- A release of 20 work items under 25 seconds, the Forge limit for a UI call. Steps are shared between work items.
- When the graph has refused the kind filter, that is remembered for ten minutes, so the slow retry is not paid each time.

## 13. Observability

`GUARD` log lines carry the outcome (unwatched, holds, alerted, duplicate, error), the number of decisions checked and the time.

## 14. UX states

Loading, ready with no plan, plan, circular wait, cut chain, decision holds, decision broken, and old decision with no baseline.

## 15. Accessibility

The chain is built from UI Kit text, links and lozenges in reading order. It is not an image. No meaning is carried by colour alone.

## 16. Rollout

A minor version with no new scope, so installed sites get it without consent. To undo, deploy the previous commit. Extra fields in the property are ignored by version 3.

## 17. Test plan

See `test-plan.md`.

## 18. Acceptance criteria

1. **AC-01** On TD-2 the hidden blocker shows as Teamwork Graph evidence.
2. **AC-02** A blocker three or four steps away is found and says how many steps away it is.
3. **AC-03** The first move is unblocked and holds the most targets.
4. **AC-04** A circular wait is reported and never loops forever.
5. **AC-05** The path ends at ready, its scores never fall, and it is empty exactly when the work item is ready.
6. **AC-06** A deeper blocker always comes before the one it blocks.
7. **AC-07** A ship decision breaks on a new critical or high gap, and not on a gap known at the time.
8. **AC-08** Reopening a blocker after Ship gives exactly one comment that mentions the decider.
9. **AC-09** Linking a new blocker deeper in the chain also breaks the decision.
10. **AC-10** The comment never names a work item from another project.
11. **AC-11** Hold stops the watch.
12. **AC-12** `getShipPlan` answers in Rovo and over MCP.
13. **AC-13** No new scope is in the manifest.

## 19. Risks, assumptions and open questions

| Item | Answer |
| --- | --- |
| The graph may accept the kind filter again | The filtered form is retried after ten minutes and used when it works |
| Jira names the direction while the filter is refused | Stated in the docs, and the graph is credited only for edges it returned |
| Fixed penalties are a judgement | They are shown on every gap, so a team can argue with them |
