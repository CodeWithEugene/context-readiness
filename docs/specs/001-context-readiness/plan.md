# Context Readiness Implementation Plan

**Feature directory** `docs/specs/001-context-readiness/`

**Created** 2026-12-16

**Constitution check** Passes all six principles. Spec first, depth proven on the real device, tests are part of the feature, frozen root, Rust primary with Forge native runtime, evidence over opinion.

---

## 1. Technical context

| Area | Decision |
| --- | --- |
| Platform | Atlassian Forge, Jira only install |
| Forge runtime | Node functions, Forge UI Kit for the panel, onboarding page and version view |
| Core logic | Rust workspace in `server/crates/`, `domain` pure, compiled to WebAssembly via `wasm-bindgen` and called from the Forge function |
| Forge glue | TypeScript in `server/src/`, `@forge/api` for the Teamwork Graph and Jira clients |
| Storage | Forge hosted storage for brief cache and idempotency records |
| Agent | `rovo:agent` module with actions, conversation starters and follow up prompt |
| MCP | `rovo:mcp` module exposing the same actions, plus a public `SKILL.md` |
| Skill | Optional `rovo:skill` module, add `app.rovo` metadata and keep the name at 55 characters or fewer |
| Package managers | `cargo` for Rust, `pnpm` for TypeScript, never `npm` or `npx` |
| Testing | Rust unit and property tests with `proptest`, TypeScript contract tests, `wiremock` for fakes, Forge end to end on the dev site |
| Target site | `one-atlas-dqzk.atlassian.net` |
| Deadline | December 22, 2026 at 12:00 pm Pacific |

## 2. Existing code survey

The repo has no application code yet. What exists and can be reused.

| Path | What it is | Use in this feature |
| --- | --- | --- |
| `docs/research/05-bonus-prize-technical-requirements.md` | Exact module fields and constraints | Copy module shapes into `manifest.yml` |
| `docs/research/06-timeline-and-logistics.md` | Setup, checklist, video plan | Follow in tasks and submission |
| `docs/research/10-strategy-and-recommendation.md` | The concept and its rationale | Reference for the plan |
| `.specify/memory/constitution.md` | Project principles | Governs all tasks |
| `AGENTS.md` | Engineering standards, structure and stack | Governs all tasks |
| `server/.env` | `atlassian-api-key` for local API probes | Local verification only, never shipped |
| `client/` | Empty, only a README | Stays empty unless a Custom UI need appears |

Nothing else exists. The Forge app is new, under `server/`.

## 3. Impact map

Every file this feature creates or touches.

### Server, the Forge app

| Path | Purpose |
| --- | --- |
| `server/manifest.yml` | Forge app manifest, modules, permissions, scopes |
| `server/package.json` | Forge function dependencies and scripts |
| `server/src/entry/index.ts` | Forge resolvers registered by the manifest |
| `server/src/services/teamworkGraph.ts` | Teamwork Graph client around `requestTeamworkGraph` |
| `server/src/services/jira.ts` | Jira client, read issue, create link, permissions |
| `server/src/services/storage.ts` | Cache and idempotency stores with versioned writes |
| `server/src/services/readiness.ts` | Boundary that calls the Rust Wasm core |
| `server/src/ui/issuePanel.tsx` | Issue panel UI Kit app |
| `server/src/ui/onboarding.tsx` | Admin and getting started page |
| `server/src/ui/releaseView.tsx` | Optional version readiness page |
| `server/src/config/` | Constants and environment parsing |
| `server/test/` | Contract and integration tests, fixtures |
| `server/crates/domain/` | Rust rules, scoring, merging, no IO |
| `server/crates/wasm/` | `wasm-bindgen` wrapper exposing the domain to Node |
| `server/queries/` | Persisted Cypher query text and docs for registration |

### Docs

| Path | Purpose |
| --- | --- |
| `docs/specs/001-context-readiness/spec.md` | This feature spec |
| `docs/specs/001-context-readiness/plan.md` | This plan |
| `docs/specs/001-context-readiness/tasks.md` | Task list |
| `docs/specs/001-context-readiness/test-plan.md` | Test matrix |
| `docs/decisions/0001-rust-via-wasm-forge-native.md` | Decision record for the architecture |
| `docs/submission.md` | Submission tracker, created with the checklist from the rules |
| `docs/demo.md` | Demo video script and storyboard |
| `docs/testing-instructions.md` | Judge facing install and test steps |
| `docs/README.md` | Index updated when new docs appear |

### Root and config

| Path | Change |
| --- | --- |
| `.gitignore` | Add Rust and Node build ignores inside folders, never at root |
| `server/.env` | Existing secret, unchanged |

### External state

- The Forge dev site `one-atlas-dqzk.atlassian.net` will get an installed app instance.
- A Marketplace listing will be submitted, creating a review ticket.
- A second unlicensed app copy under a new app ID will be created for the judges' installation link.

No database migrations, no breaking changes, nothing to deprecate.

## 4. Data model and shared types

The canonical types live in the Rust domain crate and are exported to TypeScript through `wasm-bindgen` type generation or a single JSON schema generated from them. No hand maintained duplicate.

```text
ReadinessBrief {
  schemaVersion: number
  issueKey: string
  computedAt: string        // ISO 8601
  freshness: "fresh" | "stale" | "partial"
  confidence: number         // 0..100
  confidenceLabel: "low" | "medium" | "high"
  evidence: Evidence[]
  gaps: Gap[]
  sourceStatus: SourceStatus
  requestId: string
}

Evidence {
  id: string
  kind: "goal" | "decision" | "person" | "dependency" | "outcome" | "issue" | "page"
  title: string
  summary: string
  sourceType: string
  sourceId: string
  url: string
  weight: number             // -100..100 contribution to confidence
}

Gap {
  code: GapCode
  severity: "critical" | "high" | "medium" | "low"
  title: string
  detail: string
  suggestedAction: "create_task" | "assign_owner" | "link_decision" | "open_evidence"
  resolved: boolean
  evidenceIds: string[]
}

SourceStatus {
  graphUsed: boolean
  graphScopesMissing: string[]
  fallbackUsed: boolean
  cacheHit: boolean
  objectsFound: number
}

GapCode =
  | "NO_OWNER"
  | "BLOCKED_BY_OPEN"
  | "GOAL_UNLINKED"
  | "DECISION_MISSING"
  | "REVIEW_STALE"
  | "DEPENDENCY_UNOWNED"
  | "COMMENT_UNRESOLVED"
```

Matching Jira task creation key, deterministic.

```text
idempotencyKey = hash(installationId, issueKey, gapCode)
```

## 5. Architecture and boundaries

```text
Jira issue panel (UI Kit)
        |
        v
Forge resolver getReadiness(issueKey)
        |
        +--> teamworkGraph.ts  (api.asUser().requestTeamworkGraph, customQuery with saved queryKey)
        |         |
        |         v  Evidence[] + raw graph docs
        +--> jira.ts           (issue, links, labels, versions, comments)
        |         |
        |         v  fallback Evidence[]
        +--> readiness.ts      (calls Rust Wasm core: rules, gaps, confidence, ordering)
        |         |
        |         v  ReadinessBrief
        +--> storage.ts        (cache brief, idempotency records)
        |
        v
   Panel JSON  /  Rovo agent action  /  MCP tool
```

Boundaries.

- `domain` has no IO, no async, no Atlassian types. Input is a plain context struct. Output is a plain brief.
- `services` own all IO and error mapping to the documented error codes.
- UI talks only to resolvers, never to Atlassian APIs directly.
- The same readiness service backs the panel, the Rovo actions and the MCP tools. One implementation, three surfaces.

## 6. Persisted Teamwork Graph query

Two candidate approaches, picked after the spike.

1. Preferred, a persisted Cypher query registered to the app and called through `customQuery(queryKey, queryParams)`, per the official tutorial. The query starts from the Jira issue key and traverses to goals, decisions, linked work, teams and people, bounded by `first: 25`.
2. If a curated query already covers issue context, use it directly.

Required scopes are declared per object type in the traversal, including intermediate types. If the spike shows an object type with no readable scope, that evidence kind is dropped from the brief and the gap rule that depends on it is disabled, recorded in the decision log.

Fallback path, when the graph returns empty, errors, or the capability probe says scopes are missing.

- Jira REST gives issue links, labels, fix versions, components, assignee, reporter, comments and remote links. These support the rules `NO_OWNER`, `BLOCKED_BY_OPEN`, `DEPENDENCY_UNOWNED`, `COMMENT_UNRESOLVED` at reduced confidence.
- The graph adds `GOAL_UNLINKED`, `DECISION_MISSING`, `REVIEW_STALE` and stronger evidence.

## 7. Readiness rules, first pass

| Gap code | Trigger | Severity | Suggested action |
| --- | --- | --- | --- |
| `NO_OWNER` | Issue has no assignee | high | `assign_owner` |
| `BLOCKED_BY_OPEN` | An issue linked as blocks or is blocked by is not in a done status | critical | `create_task` |
| `GOAL_UNLINKED` | No goal is connected to the issue in the graph | medium | `link_decision` or open goal picker |
| `DECISION_MISSING` | Label or issue type suggests a decision is needed, and no decision page is linked | high | `open_evidence` or `create_task` |
| `REVIEW_STALE` | A linked review or pull request has had no update for more than 7 days | medium | `open_evidence` |
| `DEPENDENCY_UNOWNED` | A blocking linked issue has no assignee | high | `assign_owner` |
| `COMMENT_UNRESOLVED` | The latest question in comments from someone other than the reporter has no reply | low | `create_task` |

Confidence formula, deterministic and explainable.

```text
confidence = clamp(50 + sum(evidence.weight) - sum(gap.penalty), 0, 100)
label: low < 40, medium 40..74, high >= 75
```

Weights and penalties live in one file in the domain crate and are covered by property tests. Every rule is pure, takes a `ContextSnapshot` and returns zero or more `Gap` values.

## 8. Contracts and schemas

- `docs/specs/001-context-readiness/contracts/` holds the JSON schemas for `ReadinessBrief`, `Gap`, `Evidence` and each function input and output. Rust types are the source of truth, the schema is generated or checked against them in tests.
- The Rovo actions and the MCP tools reuse the same schemas. Tests assert shape equality across the three entry points.
- Error codes are the enum in the spec section 8.4, mapped once in `server/src/config/errors.ts`.

## 9. Test strategy

- **Rust unit tests** for each rule and the scoring formula.
- **Property tests** with `proptest`, confidence in range, determinism, order stability, adding a critical gap never raises confidence.
- **TypeScript contract tests** validate brief output against the JSON schema.
- **Integration tests** with `wiremock` serving fake graph and Jira responses, including 429, 500, timeouts and empty scope responses.
- **Concurrency tests** for idempotency and double refresh, using a fake storage with delayed writes.
- **UI state tests** render each of the states in spec section 14 and assert accessible names.
- **End to end** on the dev site, install, seed, compute, create task, agent and MCP.
- **Accessibility** automated checks plus keyboard walk.

The full matrix is in `test-plan.md`.

## 10. Rollout and risks

- Deploy order, manifest with panel and onboarding first, then agent and actions, then `rovo:mcp`, then optional `rovo:skill`.
- Feature gating by module presence, nothing half built is claimed as a bonus.
- Risk log lives in spec section 19. The critical path item is the Teamwork Graph spike, scheduled first.
- On any blocker, cut scope to the P1 stories, ship, then add.

## 11. Phases

1. **Phase 0, spikes and scaffold.** Forge app created under `server/`, manifest deployed, dev site install works, graph query spike returns real data, Jira REST writes verified.
2. **Phase 1, domain.** Rust workspace, rules, confidence, property tests, Wasm build.
3. **Phase 2, panel and fallback.** `getReadiness`, Jira fallback, panel UI, cache.
4. **Phase 3, gap actions.** `createGapTask`, idempotency, storage.
5. **Phase 4, agent and MCP.** `rovo:agent`, actions, `rovo:mcp`, public `SKILL.md`.
6. **Phase 5, onboarding and demo seed.** Capability status, demo scenario, empty states.
7. **Phase 6, polish, tests, video, submission.** Flow F if time allows, Marketplace listing, testing instructions, demo video, submission.
