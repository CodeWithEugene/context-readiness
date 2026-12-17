# Context Readiness Test Plan

**Feature directory** `docs/specs/001-context-readiness/`

Every acceptance criterion in the spec maps to at least one automated test here. A criterion with no test is not met.

## 0. Status on December 17, 2026, version 3

What is automated today, and what was checked by hand. The matrix in section 1 is the target, this section is the truth.

| Area | How it is proven | Where |
| --- | --- | --- |
| Every rule, the score, the verdict, waivers, sorting, the release rollup | 22 Rust unit tests | `server/crates/domain/src/tests.rs` |
| Score formula, determinism, critical gap never ready, waiver never lowers the score, sort order, parser never panics | 6 property tests with `proptest` | same file |
| Atlassian Document Format flattening, site id resolution, link mapping and merging, pull request and deployment mapping, stored record validation, fallback flags, overdue, decision comments | 13 JavaScript tests | `server/test/snapshot.test.js` |
| The WebAssembly boundary, a real snapshot scored by the Rust core, malformed input | 2 JavaScript tests | same file |
| Manifest, modules and scopes | `forge lint` | `pnpm run check` |
| Install from the public link on a fresh production install | By hand on the dev site, December 17 | `docs/submission.md` |
| Sample release on a software project and a service project | By hand | same |
| Create task, reuse on second click, accept risk, reopen, record decision | By hand in the panel | same |
| Rovo agent calling `getShipReadiness` and `getReleaseReadiness` | By hand in Rovo Chat | same |

Not done. Line coverage and mutation score are not measured. There are no automated end to end, load, concurrency or accessibility tests. MCP was verified end to end on version 2 and not yet re-verified on the judge copy.

## 1. Coverage matrix, acceptance criteria to tests

| AC | Test id | Level | What it asserts |
| --- | --- | --- | --- |
| AC-01 | E2E-01 | End to end | Fresh Jira site install from link, panel appears on any issue |
| AC-02 | UI-01 | UI unit | Cached brief renders under 500 ms, fresh and stale badges correct |
| AC-03 | INT-01 | Integration | Full brief with confidence, evidence and gaps for a seeded issue |
| AC-04 | INT-02 | Contract | Every evidence item has source type, id, URL and the URL resolves |
| AC-05 | INT-03 | Integration | Missing scopes gives success, partial, names scopes, keeps fallback |
| AC-06 | INT-04 | Integration | Graph unavailable returns cached stale or partial, never 500 |
| AC-07 | DOM-01 | Rust unit | Resolved gap flips and confidence recomputes consistently |
| AC-08 | CONC-01 | Concurrency | Repeat create task creates exactly one linked task |
| AC-09 | CONC-02 | Concurrency | Two tabs create exactly one task |
| AC-10 | E2E-02 | End to end | Rovo agent answers readiness and creates tasks |
| AC-11 | E2E-03 | End to end | MCP lists three tools and each returns its schema |
| AC-12 | UI-02 | UI unit | Onboarding reports capability status and consent link |
| AC-13 | E2E-04 | End to end | Seed creates a scenario with at least three distinct gap codes |
| AC-14 | UNIT-01 | Unit | Invalid input returns documented error codes |
| AC-15 | SEC-01 | Unit | Log output at info has no issue content or PII |
| AC-16 | A11Y-01 | UI and manual | All states present, keyboard reachable, automated a11y check passes |
| AC-17 | SEC-02 | Static | No external egress in manifest and no Forge LLM call |
| AC-18 | CFG-01 | Static | Manifest has the required modules and scopes, `forge lint` passes |
| AC-19 | PERF-01 | Benchmark | Cold and warm latencies within section 12 budgets |
| AC-20 | DOC-01 | Manual | Docs, README and instructions match behaviour |

## 2. Unit tests, Rust domain

- **UNIT-01** Input validation in the boundary, bad issue keys, unknown gap codes, empty snapshot.
- **UNIT-02** Each rule in plan section 7, one test triggers, one test does not trigger.
- **UNIT-03** Confidence formula edges, 0, 100, clamping, negative weights.
- **UNIT-04** Evidence merging, duplicate sources collapse, ordering stable.
- **UNIT-05** Brief serialisation round trips and matches the JSON schema fixture.
- **PROP-01** `proptest`, confidence always in 0 to 100 for random evidence and gaps.
- **PROP-02** Determinism, the same snapshot always yields the same brief.
- **PROP-03** Adding a critical gap never raises confidence.
- **PROP-04** Ordering of gaps is total and deterministic across shuffled inputs.
- **MUT-01** `cargo mutants -p domain`, mutation score at or above 70 percent.

## 3. Contract tests

- **CT-01** `ReadinessBrief` JSON schema equality with the Rust generated schema.
- **CT-02** Function input and output schemas for `getReadiness`, `createGapTask`, `seedDemo`, `getCapabilityStatus`.
- **CT-03** Rovo action inputs and outputs use the same schemas as the panel.
- **CT-04** MCP tool outputs use the same schemas as the panel.

## 4. Integration tests, fakes with wiremock

- **INT-01** Graph success path returns evidence and gaps from fixture data.
- **INT-02** Every evidence URL is present and well formed.
- **INT-03** Graph returns empty, scope check says missing, partial brief and scope list.
- **INT-04** Graph 500, 429, timeout, fallback brief, cache path, error mapping.
- **INT-05** Jira fallback parses links, labels, versions, comments correctly.
- **INT-06** Jira 403 and 404 map to `PERMISSION_DENIED` and `ISSUE_NOT_FOUND`.
- **INT-07** Rate limit honours Retry-After once then returns `RATE_LIMITED`.
- **INT-08** Malformed graph payload does not crash and marks partial.

## 5. Concurrency tests

- **CONC-01** Sequential double create with same idempotency key returns the first task.
- **CONC-02** Two concurrent creates with the same key, one Jira call, both return the same key.
- **CONC-03** Two concurrent refreshes write the cache once with the newest timestamp.
- **CONC-04** Partial failure, task created, link fails, retry links only, no duplicate task.
- **CONC-05** Permission revoked between read and write, action returns `PERMISSION_DENIED`.
- **CONC-06** A stored idempotency record in `requested` after a crash is retried safely.

## 6. UI tests

- **UI-01** Cached brief render time and freshness badge states.
- **UI-02** Onboarding capability status and consent link.
- **UI-03** Loading skeleton, no layout shift, issue key visible.
- **UI-04** Empty state message and seed button.
- **UI-05** Partial and stale chips with reasons and retry.
- **UI-06** Error state with request id and retry.
- **UI-07** Gap action disabled while in flight, live region announcement.
- **UI-08** Ready to ship state with no gaps.

## 7. Accessibility

- **A11Y-01** Automated axe style checks on panel, onboarding and release view.
- **A11Y-02** Keyboard walk, every action reachable, focus not lost after refresh.
- **A11Y-03** Confidence label is text not colour, contrast passes 4.5 to 1.
- **A11Y-04** Reduced motion and no flashing.

## 8. Security tests

- **SEC-01** Log capture asserts no issue title, comment text or PII in info logs.
- **SEC-02** Static scan of manifest asserts no external egress and no LLM scope.
- **SEC-03** Input validation fuzz of issue keys, gap codes and idempotency keys.
- **SEC-04** A user without permission on an issue gets a permission error, not data.
- **SEC-05** The app never calls as the app system token for user data.

## 9. End to end on the dev site

- **E2E-01** Install from the judge installation link on a fresh Jira site, panel appears.
- **E2E-02** Rovo agent in Jira Chat answers a readiness question and creates a task.
- **E2E-03** MCP tools listed and callable in a Jira only install, schema matches.
- **E2E-04** Demo seed produces a brief with at least three distinct gap codes in under 60 seconds.
- **E2E-05** Cold and warm latency measured and recorded for **PERF-01**.

## 10. Quality gates, run before any done claim

1. `cargo fmt --all -- --check`
2. `cargo clippy --workspace --all-targets --all-features -- -D warnings`
3. `cargo nextest run --workspace --all-features`
4. `cargo llvm-cov --workspace --fail-under-lines 90`
5. `cargo mutants -p domain`, 70 percent minimum
6. `pnpm run lint`, `pnpm exec tsc --noEmit`, `pnpm run test -- --coverage`
7. `forge lint`
8. Root structure check, exactly the six allowed root entries

## 11. Regression rule

Every bug found in implementation or on the dev site starts with a failing test added here and kept, then the fix.
