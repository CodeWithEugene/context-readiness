# 0006 First move, path to ready and watched decisions

Status, accepted on December 22, 2026. Version 4.0.0. The full contract is in `docs/specs/002-ship-plan-and-decision-guard/`.

## Context

The published film showed a hidden blocker with a grey tag while the narration credited the Teamwork Graph. The graph refuses the hierarchy kind filter with "An operation is not implemented", so that hop had come from Jira. A look at release gates already on the Marketplace also showed that a score and a pass or fail is common. None of the ones we read name the first thing to fix across a chain of blockers, or keep watching after somebody decides.

## Decision

1. Ask the graph for the hierarchy unfiltered when it refuses the filter, remember the refusal for ten minutes, and let Jira name the direction of each link.
2. Walk the chain up to four steps and thirty work items wide, then name the one open work item that holds up the most, even when it sits outside the release.
3. Show the score after each fix, so the path to ready is a plan and not a list.
4. Treat the gaps at a ship decision as its baseline. A Jira trigger checks again when a watched work item changes, and mentions the person who decided if a new critical or high gap opened.

## Rejected

- Raw Cypher on the graph. It is closed to new apps, and persisted queries need a registration outside this code.
- A scheduled recheck. It would spend invocations on releases that did not change, and answer later than an event.
- Running the graph inside the trigger. Forge supports it only as the signed in user, so the watch reads Jira as the app. The panel still reads both.

## Consequences

- Atlassian documents that events can take up to three minutes. We measured about three seconds, twice, on the dev site.
- The app can see work the reader of an alert cannot, so an alert never names work in another project and never quotes a summary.
- A release with more than forty open work items, or one that failed to load, is never called ready.
