# Implementation plan

## Constitution check

Spec first, pure Rust core, no new dependency, no new scope, smallest change that meets the acceptance criteria.

## Affected code

| File | Change |
| --- | --- |
| `server/crates/domain/src/plan.rs` | New. Blocker map, ship plan, cycles |
| `server/crates/domain/src/path.rs` | New. Path to ready and the decision check |
| `server/crates/domain/src/types.rs`, `rules.rs`, `lib.rs` | Depth on links, circular wait rule, plan and path on the brief |
| `server/crates/wasm/src/lib.rs` | Two new exports, plan and decision check |
| `server/src/services/chain.js` | New. Walks the chain, one Jira and one graph request per step |
| `server/src/services/teamworkGraph.js` | Neighbours with fallback, remembers a refused filter |
| `server/src/services/guard.js` | New. Watch entries, alert claim, comment |
| `server/src/services/jira.js` | Requests can run as the app inside the guard |
| `server/src/services/readiness.js` | Uses the chain, stores the baseline, builds the release plan |
| `server/src/entry/guard.js`, `actions.js`, `manifest.yml` | Trigger and `getShipPlan` |
| `server/src/ui/*` | Start here, blocker chain, path to ready, decision banner |

## Data shape first

One `BlockerMap` serves a work item (one target) and a release (many targets), so there is one algorithm. An edge exists only between two open work items.

## Alternatives rejected

- **Persisted Cypher query.** Needs registration per app outside the code and the relationship names are not documented.
- **Rescoring on a schedule.** Slower to notice and does work when nothing changed.
- **A drawn graph image.** Not readable by a screen reader and not clickable.
