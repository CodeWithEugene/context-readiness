# Context Readiness Tasks

**Feature directory** `docs/specs/001-context-readiness/`

**Legend** `[ ]` todo, `[x]` done. Each task names its files and its verification step. Tasks are ordered so each one ends in a verifiable state. Priorities follow the spec, P1 first.

---

## Phase 0, spikes and scaffold

- [x] **T001**, Record the architecture decision. Write `docs/decisions/0001-rust-via-wasm-forge-native.md`, Rust core compiled to Wasm, Forge native functions, Jira only install. Verification, the file exists and states context, decision, alternatives and consequences.
- [x] **T002**, Scaffold the Forge app inside `server/`. Run `forge create` in a temp folder and move only the files into `server/` so the root stays frozen. Create `server/manifest.yml`, `server/package.json`, `server/src/entry/index.ts`. Verification, `forge lint` passes and the root listing still matches the six allowed entries.
- [x] **T003**, Deploy and install the hello app on `one-atlas-dqzk`. `forge deploy -e development` and `forge install --site one-atlas-dqzk.atlassian.net --product Jira`, then `forge install --upgrade` for later changes. Verification, a hello issue panel appears on a Jira issue.
- [x] **T004**, Teamwork Graph spike. Open https://teamwork-graph.atlassian.com/query-builder, inspect the curated query catalog, write a Cypher query from a Jira issue key to goals, decisions, linked work, teams and people, save it as a persisted query for the app. Record the exact query, the `queryKey` and every scope needed in `server/queries/README.md`. Verification, `api.asUser().requestTeamworkGraph` returns real objects on the dev site in a temporary function, output captured in a doc.
- [x] **T005**, Confirm Teamwork Graph scopes and consent. Add the scopes to `server/manifest.yml`, redeploy, check the admin consent state on the dev site. Verification, a capability probe returns `consent: granted`, and the doc records whether an org admin step was needed and exactly what an admin sees.
- [x] **T006**, Jira API write smoke test. In a temporary function create a linked task, read it back, and confirm idempotency storage works. Verification, the function returns the created key, a second call with the same key returns the same issue.

## Phase 1, Rust domain

- [x] **T007**, Create the Rust workspace. `server/Cargo.toml`, `server/crates/domain/Cargo.toml`, `server/crates/wasm/Cargo.toml`, `rust-toolchain.toml`. Verification, `cargo check --workspace` passes.
- [x] **T008**, Define the domain types from the plan section 4, `ReadinessBrief`, `Evidence`, `Gap`, `GapCode`, `SourceStatus`, `ContextSnapshot`. Record one small unit test per type serialisation. Verification, `cargo nextest run -p domain` passes.
- [x] **T009**, Implement the readiness rules in `server/crates/domain/src/rules/`, one file per gap code from the plan section 7. One unit test per rule for trigger and no trigger. Verification, `cargo nextest run -p domain` passes and every gap code has a passing test.
- [x] **T010**, Implement the confidence formula and gap ordering in `server/crates/domain/src/score.rs`, weights in one file `weights.rs`. Property tests in `proptest`, confidence in 0 to 100, deterministic, adding a critical gap never raises confidence. Verification, `cargo nextest run -p domain` passes and `cargo mutants -p domain` survives no untested rule.
- [x] **T011**, Wasm wrapper. Export `compute_brief(snapshot_json) -> brief_json` and `create_task_key(installation, issue, gap) -> string` from `server/crates/wasm/`. Build with `wasm-pack build --target nodejs`. Verification, a Node script calling the built module produces the same output as the Rust tests' golden fixture.
- [x] **T012**, Wire Wasm into the Forge function boundary in `server/src/services/readiness.ts`, with a panic trap handler returning a generic error code and request id. Verification, a test with a deliberately bad snapshot returns an error code, not a crash.

## Phase 2, P1 brief in the panel

- [x] **T013**, `server/src/services/teamworkGraph.ts`, team graph client calling the persisted query with `customQuery`, mapping results into domain evidence, mapping errors to `GRAPH_UNAVAILABLE` and `GRAPH_SCOPES_MISSING`. Integration tests with `wiremock` for success, empty, 429, 500 and timeout. Verification, tests pass and coverage of the file is above 90 percent.
- [x] **T014**, `server/src/services/jira.ts`, read issue, links, labels, versions, comments and remote links through `@forge/api`. Tests with `wiremock` for 200, 403 and 404. Verification, tests pass.
- [x] **T015**, `server/src/services/storage.ts`, brief cache with versioned writes and TTL from the spec. Tests for read, write, stale read and concurrent write. Verification, tests pass.
- [x] **T016**, `getReadiness` resolver in `server/src/entry/`, combining graph, fallback, domain and cache, returning the brief and `sourceStatus`. Verification, contract test validates the output against the JSON schema.
- [x] **T017**, Issue panel UI in `server/src/ui/issuePanel.tsx`, loading skeleton, brief header with confidence label text not colour only, evidence cards, gap cards, freshness chip, refresh button, caching display. All states from spec section 14. Verification, state tests pass and automated accessibility check passes.
- [x] **T018**, Jira fallback path, when the graph returns empty, error or scopes are missing, compute the partial brief from Jira data and mark `freshness: partial` with missing scopes. Verification, acceptance test AC-05 passes.
- [ ] **T019**, Empty and first run state, with a one click "Load a demo scenario" link. Verification, test renders the empty state with the button and accessible name.

## Phase 3, P2 gap actions

- [x] **T020**, `createGapTask` resolver. Validate inputs, check permissions, write the idempotency record as `requested`, create the Jira task in the same project, link it to the issue, update the record to `succeeded`. Tests for happy path, repeat call, concurrent call and partial link failure. Verification, acceptance tests AC-08 and AC-09 pass.
- [x] **T021**, Gap card actions in the panel, wire `create_task`, `assign_owner`, `open_evidence`, disabled while in flight, resolved state after success with a live region announcement. Verification, tests pass for each action and keyboard operation.
- [ ] **T022**, Stale and partial states with reason and retry. Verification, tests for stale cache and graph failure paths pass.

## Phase 4, agent, actions and MCP, the bonus prizes

- [x] **T023**, `action` module entries in `server/manifest.yml` for `getShipReadiness`, `listContextGaps`, `createGapTask`, `explainEvidence`, with inputs, action verbs and descriptions. Verification, `forge lint` passes and the actions appear in the app's action list.
- [x] **T024**, `rovo:agent` module, key `context-compass-agent`, prompt, conversation starters, actions wired. Verification, the agent appears in Rovo Chat on the dev site and answers "is TD-2 ready to ship" with a gap list.
- [x] **T025**, `rovo:mcp` module exposing the actions as tools, Jira only install. Verification, tools are listed and callable from Rovo Studio custom agent and from an MCP client, acceptance test AC-11.
- [ ] **T026**, Public `SKILL.md` at `docs/skill/context-readiness/SKILL.md` describing when and how external agents call the tools. Verification, a peer reviews it and it contains no internal identifiers.
- [ ] **T027**, Optional `rovo:skill` module with `app.rovo` metadata and a name of 55 characters or fewer. Verification, deploy succeeds and `forge lint` passes.

## Phase 5, P1 onboarding and demo seed

- [x] **T028**, `getCapabilityStatus` resolver and onboarding page `server/src/ui/onboarding.tsx`, showing Jira, graph consent, Rovo and MCP status, with the admin consent link and the missing scopes. Verification, acceptance test AC-12 passes.
- [ ] **T029**, `seedDemo` resolver creating a small scenario, two issues, one blocked dependency, one Confluence decision page, one linked goal if writable. Verification, AC-13 passes on a fresh site in under 60 seconds.
- [ ] **T030**, `docs/testing-instructions.md`, the judge facing steps, scope consent, install, seed, test path for the panel, agent and MCP, with screenshots or exact clicks. Verification, a stranger can follow it on a fresh site.
- [ ] **T031**, `docs/submission.md` tracking the 15 form fields and the 9 checklist items with owners and status. Verification, it lists every field from the rules.

## Phase 6, P3 release view, polish and submission

- [ ] **T032**, Optional Flow F, `getVersionReadiness` and `server/src/ui/releaseView.tsx` global page. Only after P1 to P2 are complete and verified. Verification, tests pass and it renders on the dev site.
- [ ] **T033**, Observability wiring, structured logs with request ids, no PII. Verification, logs on the dev site show request id, duration and outcome and no issue content.
- [ ] **T034**, Run full quality gates, `cargo fmt --check`, `cargo clippy -D warnings`, `cargo nextest`, coverage floor, `cargo mutants` on domain, `pnpm lint`, `tsc --noEmit`, `forge lint`. Verification, every command passes and output is recorded in the plan.
- [ ] **T035**, Marketplace submission, complete privacy and security tab, submit listing, capture the review ticket link, create the separate unlicensed app copy and its installation link. Verification, the review ticket link and install link are recorded in `docs/submission.md`.
- [ ] **T036**, Demo video, script in `docs/demo.md`, record, edit, upload public to YouTube, under five minutes. Verification, link is public and plays from a logged out browser.
- [ ] **T037**, Submit the Devpost entry with every field, including the AI tools question, app ID, install link, testing instructions, category and all bonus claims. Verification, the confirmation email and the submission page show complete.

## Dependencies

- T004, T005 and T006 are on the critical path. Without them no graph code can be written.
- T011 depends on T007 to T010. T012 depends on T011.
- T016 depends on T013 to T015. T017 depends on T016.
- T020 depends on T012 for the idempotency key and T015 for the store.
- T023 depends on T016. T024 and T025 depend on T023.
- T035 depends on a deployable app, target by December 19. T036 by December 19. T037 on December 21 at the latest.
