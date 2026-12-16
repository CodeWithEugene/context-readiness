# AGENTS.md

Engineering rules for this repository. Read this file before touching anything. These are the project standards, written to stand on their own, with no dependency on any external instructions file.

---

# 1. The project

A submission for Codegeist 2026, Atlassian's annual hackathon, titled Build with context. Ship with confidence.

The app must run on Atlassian Forge and integrate with at least one Atlassian product or platform capability (Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, Rovo). It is judged on technological implementation, design, potential impact, innovation and presentation, 20 percent each.

Read `README.md` for the challenge brief, categories, bonus prizes, judging criteria, submission checklist and key dates. Read `docs/README.md` for how documentation is kept.

Rust is the primary language for everything that is ours to run. See section 7.

---

# 2. The root structure is frozen

The repository root holds exactly these entries and nothing else.

```
.
|-- .gitignore
|-- AGENTS.md
|-- README.md
|-- client/
|-- docs/
`-- server/
```

This is a hard rule. It does not bend for convenience, framework defaults, scaffolders, or a tool that prefers to drop a config file at the root.

## What this means in practice

1. Every new file or folder goes inside `client/`, `server/` or `docs/`.
2. Never create a root level file because a tool suggested it. Move the tool inside the owning folder, point the tool at a path inside that folder, or ask the team first.
3. Common offenders and where they belong are listed below. Everything on the right is a path inside a folder, never at the root.

| Tempting root entry | Where it belongs instead |
| --- | --- |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `node_modules/` | `client/` for frontend, `server/` for backend. Use two independent packages, or a workspace config that lives inside a folder |
| `tsconfig.json`, `vite.config.ts`, `next.config.*`, `tailwind.config.*`, `postcss.config.*` | `client/` |
| `manifest.yml`, `forge.*.yml`, `src/` for resolvers | `server/` |
| `Cargo.toml`, `Cargo.lock`, `rust-toolchain.toml`, `target/` | `server/` for backend crates, `client/` for crates compiled to WebAssembly |
| `.env`, `.env.example`, `.env.local` | `server/` for secrets, `client/` only for public values. Both stay out of git |
| `.github/` workflows, `CODEOWNERS`, issue templates | Ask the team first. If approved, `.github/` is the one tolerated addition, and it is not a place for project logic |
| `LICENSE`, `CONTRIBUTING.md`, `CHANGELOG.md` | `docs/` |
| `scripts/` for build or deploy helpers | `server/scripts/` or `client/scripts/`, whichever owns the job |
| `docker-compose.yml`, `Dockerfile` | `server/` |
| `specs/`, `plans/`, feature artifacts | `docs/specs/` |
| test fixtures, seed data | Inside the folder that owns the code under test |

4. Tool owned dotfolders such as `.git/`, `.specify/` and `.claude/` are not project content. Keep them ignored in `.gitignore` so the tracked root stays exactly as listed above. Do not commit them.
5. If a tool genuinely cannot work from a path inside a folder, stop and ask. Do not break the rule silently and do not leave a stray file behind.

## Completion criterion for this rule

Before any commit, run the root listing and confirm it matches the six entries above. A seventh entry is a failure to fix, not a detail to mention.

---

# 3. Organise inside each folder properly

The root stays flat and tiny, so the order has to live inside the folders. Build a clean, obviously organised tree in each one. A reader should be able to guess where a file lives from its name alone, and find it on the first try.

## Principles

1. Group by feature and by responsibility, not by file type soup. A folder full of one `utils` grab bag is a smell.
2. Keep the depth shallow, three or four levels is normally enough. Depth is for real separation, not decoration.
3. One purpose per folder, stated by its name.
4. Co-locate what changes together. Code, its tests, its types and its fixtures live side by side.
5. Name in lowercase, with short, plain words.
6. Every folder that holds real work gets its own short `README.md` once it has more than a few files, saying what lives there and why.
7. Delete dead folders and files in the same change that makes them dead.

## Starting shape for `client/`

Adapt it as the stack is chosen. Do not create empty folders in advance.

```
client/
|-- README.md
|-- package.json
|-- src/
|   |-- app/            app shell, routing, providers
|   |-- features/       one folder per feature, with its components, hooks, api and tests inside
|   |-- components/     shared presentational components used by two or more features
|   |-- lib/            small shared helpers with no framework knowledge
|   |-- styles/         tokens, global styles, theme
|   `-- test/           test setup and shared fixtures
|-- wasm/               Rust crates compiled to WebAssembly, if the client uses any
`-- public/             static assets
```

## Starting shape for `server/`

```
server/
|-- README.md
|-- package.json        Forge glue that the Node runtime needs
|-- manifest.yml        Forge manifest, modules and permissions
|-- Cargo.toml          Rust workspace for the core service
|-- crates/
|   |-- api/            HTTP surface, request parsing and response shaping
|   |-- domain/         pure business logic with no IO and no framework imports
|   |-- integrations/   Atlassian API clients, Teamwork Graph and Rovo access
|   `-- telemetry/      tracing, metrics and error reporting
|-- src/
|   |-- entry/          Forge resolvers, handlers and triggers
|   `-- config/         environment parsing and validation
|-- test/               cross crate tests, fixtures and contract tests
`-- scripts/            build, deploy and maintenance helpers
```

---

# 4. Every feature starts with a spec

No feature code is written before a written spec exists and has been read by a second pair of eyes. A spec is the contract. It is detailed enough that an engineer who has never seen the product can build the feature from it and an engineer who has never seen the code can test it from it.

## Where specs live

- One folder per feature at `docs/specs/NNN-short-name/`, numbered in order of creation.
- Each folder holds `spec.md`, `plan.md`, `tasks.md`, and `test-plan.md`. Add `data-model.md`, `contracts/` and `research.md` when the feature needs them, and keep the names stable so Spec Kit and reviewers can find them.
- Create `docs/specs/000-template/` from the first spec and reuse it. Do not fork the template per feature.
- Update the spec in the same commit that changes the behaviour. A superseded spec is amended or marked superseded, never silently abandoned.

## Required sections in every `spec.md`

1. **Summary and framing.** The problem, who has it, the outcome we want, and why this is worth building now.
2. **Goals and non goals.** What this feature does and, explicitly, what it refuses to do.
3. **Users and jobs.** Every actor, including the Atlassian app user, the agent in Rovo, the admin and the API caller.
4. **Flows end to end.** Every path from first click or first event to final state, the happy path and every branch, including cancel, back, retry and concurrent edit.
5. **Data.** Shapes, types, ownership, lifecycle, retention and what is derived rather than stored.
6. **Atlassian surface.** Products touched, Forge modules used, scopes requested, REST endpoints called, events subscribed to, rate limits, quotas and payload limits.
7. **Runtime architecture.** Which parts are Rust, where they run, how Forge reaches them, and what happens on a cold start.
8. **Contracts.** Request and response shapes, status codes, error bodies, validation rules, pagination, versioning and backward compatibility.
9. **State and concurrency.** The state machine, who may write, what is atomic, and every interleaving that matters. This is where section 5 gets its teeth.
10. **Failure modes and recovery.** What fails, how we detect it, what the user sees, how it recovers, and what is safe to retry.
11. **Security and privacy.** Trust boundaries, threat model, secrets, tenant isolation, data classification and what is never logged.
12. **Performance budgets.** Latency targets, payload sizes, expected volume, and the point where the design stops working.
13. **Observability.** The logs, metrics and traces that prove the feature works in production, and the alerts that fire when it does not.
14. **UX states.** Loading, empty, partial, error, offline, stale and permission denied.
15. **Accessibility.** Keyboard paths, focus order, announcements and contrast, against WCAG 2.2 AA.
16. **Rollout.** Flags, migration order, and how to undo it.
17. **Test plan.** Section 5, mapped to the acceptance criteria.
18. **Acceptance criteria.** Numbered, observable, and testable. Every one of them maps to at least one automated test.
19. **Risks, assumptions and open questions.** With an owner and a resolution.

## Spec quality bar

The spec is done when every acceptance criterion is testable without interpretation, every branch in section 4 appears in section 17, and a reviewer cannot ask a question whose answer is missing. If an open question blocks implementation, resolve it or narrow the scope. Never leave the ambiguity to be discovered in code.

---

# 5. Tests are not optional and not shallow

Every feature ships with tests that cover what we can see, what we cannot see yet, and what has never happened to us before. Coverage is measured against behaviour, not lines alone.

## Levels of testing, all required where they apply

| Level | What it proves | Where it lives |
| --- | --- | --- |
| Unit | Pure logic, parsers, state machines, validators | Beside the code in Rust `#[cfg(test)]` modules and `*.test.ts` |
| Property based | Invariants hold for generated inputs no one wrote by hand | `proptest` in Rust, `fast-check` in TypeScript |
| Contract | Client and server agree on shapes, errors and status codes | `test/contracts/` with generated or hand written fixtures |
| Integration | Our code talks to a fake Atlassian API correctly, including error paths | `server/test/integration/` with `wiremock` |
| End to end | The real app works in a provisioned Forge dev site | `server/test/e2e/`, run against the dev site |
| Concurrency | Interleavings, duplicate delivery, ordering and lost updates | `server/test/concurrency/` with `loom` models and parallel runners |
| Load and soak | Latency and memory stay inside budget under realistic volume | `server/benches/` plus a repeatable load script |
| Security | Injection, IDOR, tenant escape, SSRF, secret leakage, token forgery | `server/test/security/` |
| Accessibility | Keyboard, screen reader and contrast on every UI state | Automated checks in `client/src/test/` plus a manual pass |
| Regression | A bug that happened once cannot happen again | The failing test is written before the fix, and kept |

## Covering what is unseen and unprecedented

1. **Generate the inputs.** Property based tests and fuzzing find the shapes nobody imagined. Every parser and every boundary gets a fuzz target.
2. **Attack the design on paper.** Threat model with STRIDE, then a pre mortem that assumes the feature failed in production and asks why.
3. **Enumerate failure modes.** Use FMEA, list each failure, its likelihood, its impact and the test that catches it.
4. **Mutate the code.** Run mutation testing on the domain crate. A surviving mutant is untested behaviour, not a quirk.
5. **Inject faults.** Kill the network, delay the response, return 429, return 500, expire the token, truncate the body, reorder the events. The test suite must survive all of them.
6. **Break the clock.** Test with fake time, skewed time, timezone changes and an expired token at the exact moment of use.
7. **Break the data.** Empty, null, one, many, huge, duplicate, unicode, right to left, emoji, control characters, deeply nested, oversized and adversarial payloads.
8. **Try to escape the tenant.** A user from one site must never read or write another site's data, in every path, including cache and logs.

## Race conditions and concurrency, a required checklist

Every feature that reads shared state, receives events or writes more than one record is tested against this list, and the spec names which cases apply and why.

- Duplicate event delivery, with the same event id twice, concurrently and in sequence.
- Out of order delivery, with event B arriving before event A.
- Retried request after a timeout, where the first attempt actually succeeded.
- Two users editing the same record at once, covering lost update and write skew.
- A read that becomes stale between the read and the write, the classic time of check to time of use gap.
- Cancel while the work is in flight, and completion after cancel.
- Two UI submits from a double click or a slow button.
- Cache stampede on a cold or expired key, and a thundering herd on a hot key.
- Distributed lock expiry while the holder is still working, handled with a fencing token or conditional write.
- Queue redelivery, dead letter handling and poison messages.
- Partial write across two systems, where one succeeds and the other fails.
- Backpressure when the queue is full, and bounded queues rather than unbounded growth.
- Cancellation safety in async Rust, so a dropped future leaves no half written state.
- Graceful shutdown, with in flight work finished or handed off, and no task orphaned.

Use idempotency keys, conditional writes with version checks, unique constraints, or serializable transactions. Pick one per operation, name it in the spec, and prove it with a concurrency test. A comment saying a race is unlikely is not a test.

## Coverage and quality floors

1. Line and branch coverage at or above 90 percent for the Rust domain and API crates, and for client feature logic.
2. Every acceptance criterion in the spec maps to at least one automated test, checked in `test-plan.md`.
3. Mutation score at or above 70 percent on domain crates.
4. No test depends on wall clock time, network access or test ordering.
5. No skipped test, no ignored test annotation and no `#[ignore]` without a linked task and a date.
6. A flaky test is a defect. Fix it or delete it. Never rerun until green.
7. Every bug fix starts with a failing test that reproduces it.

---

# 6. Lint, format and static analysis are gates

Code that fails any of these does not merge.

## Rust

```
cargo fmt --all -- --check
cargo clippy --workspace --all-targets --all-features -- -D warnings
cargo nextest run --workspace --all-features
cargo deny check
cargo audit
cargo llvm-cov --workspace --fail-under-lines 90
cargo mutants --in-place --workspace -p domain
```

Rules that go with them.

1. `unwrap`, `expect`, `panic!` and indexing are for tests only. Use `Result` and typed errors in production paths.
2. `unsafe` is forbidden unless there is a written justification, a safety comment, and a test that exercises the contract. It also needs review by a second person.
3. Errors are typed with `thiserror` in libraries and contextualised with `anyhow` only at the binary or handler boundary.
4. No blocking IO in async code. No `std::thread::sleep`. Use `tokio` timers.
5. Every spawned task is bounded, named and observed. No fire and forget.
6. Public items carry doc comments. Complex invariants carry a short comment saying why, not what.
7. Dependencies are pinned, minimal, and pass `cargo deny`. Adding a crate is a decision recorded in `docs/decisions/`.

## TypeScript and the Forge glue

```
pnpm run format:check
pnpm run lint
pnpm exec tsc --noEmit
pnpm run test -- --coverage
forge lint
```

Rules that go with them.

1. Strict TypeScript, with `noUncheckedIndexedAccess` and no implicit any.
2. No `any`. No non null assertion to silence the compiler. Validate at the boundary with a schema.
3. No unused exports, no dead files, no commented out code.
4. ESLint and Prettier warnings are errors in CI.
5. `forge lint` must pass, and every scope in `manifest.yml` is justified in the spec.

## Repository gates

1. A structure check confirms the root holds only the six allowed entries.
2. A secret scan runs on every commit and fails on anything that looks like a credential.
3. Markdown and docs links are checked, so dead links fail the build.
4. CI runs the same commands a developer runs locally, in the same order. If it passes locally and fails in CI, fix the environment, not the test.

---

# 7. Rust is the primary language here

The project aims to use Rust heavily. Prefer Rust for new logic unless there is a concrete reason not to.

## Where Rust goes

1. **Server core.** The domain, the API, the integration clients and the concurrency model are Rust, in the `server/crates/` workspace described in section 3.
2. **Forge boundary.** Forge functions run on the Node runtime, so the Rust core cannot be invoked in process. Expose it over HTTP and call it from the thin Forge glue, using Forge Remote style invocation with the app system token and signed requests. Verify the signature on every request.
3. **Client.** Rust compiled to WebAssembly is the default choice for heavy client logic, parsers and shared validation. Keep the Wasm boundary small and typed, and keep the bundle measured.
4. **Shared types.** Generate the TypeScript types from the Rust types, or keep a single schema as the source of truth. Two hand maintained copies of the same contract will drift.

## Rust standards

1. Edition 2021 or later, with a pinned toolchain in `rust-toolchain.toml`.
2. A workspace with clear crate boundaries. `domain` has no IO, no async and no Atlassian types, which is what makes it fast to test and honest to fuzz.
3. Async with `tokio`. Every network call has a timeout, a retry policy with jitter and a circuit breaker where the dependency is flaky.
4. Idempotent handlers. Every write accepts an idempotency key and records the result of the first attempt.
5. Structured errors at the boundary, with a stable error code per case, so the client can branch and the logs can be counted.
6. `tracing` for logs and spans, with fields rather than interpolated strings, and no secrets, tokens or personal data in any field.
7. Benchmarks with `criterion` for anything on a hot path, with the number recorded in the spec.
8. MSRV is stated in `Cargo.toml`, and CI enforces it.

---

# 8. Rules for all text and all collaboration

## 8.1 Punctuation

Never use colons, dashes (hyphens used as punctuation, en dashes, em dashes) or semicolons in any prose. This covers chat replies, plans, summaries, reports, Markdown files, code comments, commit messages, pull request and issue text, emails and documents.

Rewrite those sentences with commas, full stops, parentheses, headings, or numbered and bulleted lists.

The only exceptions are characters that are part of syntax or data and cannot change without breaking meaning. That covers code, commands, file paths, URLs, version numbers, YAML, JSON, front matter, aligned tables, mathematical notation and direct quotations of a source. Keep the character exactly as it is there.

Scan every reply before sending it and fix each of the three characters in prose.

## 8.2 Package managers

Use `pnpm` for all JavaScript and TypeScript work, so `pnpm install`, `pnpm add`, `pnpm run` and `pnpm dlx`. Never `npm` or `npx`. Translate any example that uses `npm` or `npx` the same way.

Use `cargo` for Rust and `uv` for any Python helper script.

## 8.3 No AI attribution

Never add AI or agent attribution to commits, pull requests, issues, release notes, tags or docs. No `Co-Authored-By` trailers, no "Generated with" lines, no robot credits.

## 8.4 Safety and scope

Do what was asked, nothing more and nothing less. Ask before anything irreversible or outward facing, which covers pushing, merging, deploying, publishing, deleting existing work, sending messages and paying.

## 8.5 Text quality

Write plainly and concretely. Keep prose short, prefer lists and tables to paragraphs, and cut filler. Run the `unslop` and `technical-writing` skills on any long form writing before shipping it.

---

# 9. The tool surface

The only tool is `bash`. Where a skill mentions IDE tools such as a read, grep, glob or skill call, do the same job with shell tools, so `rg`, `fd`, `git grep`, `sed`, `cat`, `python3`, `jq`, `cargo`, `pnpm`.

Skills are workflow documents installed in the agent's local skills directory, each a `SKILL.md` in a folder named after the skill. Invoking a skill means reading that file and any file it points at, then following its workflow. Do not guess a skill from its name.

There is no subagent tool. When a skill wants parallel subagents, run the work yourself, one task after another.

---

# 10. Routing. Pick one owner per job.

Choose one owner for the job from the table below. Never stack two frameworks that do the same job on the same task. Scale the weight of the workflow to the size of the task, so never run a multi phase spec or a full audit for a one line fix or a quick question.

## 10.1 Building and changing code

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Baseline style on every code change | `ponytail`. Smallest complete change, reuse existing code, standard library and installed dependencies before writing new code, one small test on risky logic, then state what was skipped and the risk | Over engineering, speculative abstraction, unrequested dependencies |
| New feature or multi file change, from prompt to done | GitHub Spec Kit. Read `spec-kit`, then run `speckit-specify`, `speckit-clarify` if needed, `speckit-plan`, `speckit-tasks`, `speckit-analyze`, `speckit-implement`, `speckit-converge` | The `poteto-mode` feature playbook, `to-spec`, `implement-spec` |
| Vague, ambiguous or large request needing sharpening before spec or code | `grill-with-docs` to create `GLOSSARY.md` and decision records before `speckit-specify`, or `speckit-clarify` for gaps in an existing spec, or `grill-me` and `grilling` for plans and ideas | Jumping into code on an underspecified feature |
| Architecture, module boundaries and data shapes before coding | pstack `architect` plus the relevant `principle-*` skills (`principle-model-the-domain`, `principle-type-system-discipline`, `principle-boundary-discipline`, `principle-subtract-before-you-add`), paired with `codebase-design` for deep modules | Writing implementation before naming the data shape |
| Domain vocabulary and naming | `domain-modeling` | Ad hoc naming across modules |
| Non trivial bug fix, refactor, performance work or trace forensics | pstack `poteto-mode` with the matching playbook (investigation, bug fix, refactoring, perf, hillclimb, runtime forensics, prototype) | Full Spec Kit artifacts for pure bug or perf work unless it grows into a feature |
| Hard bug or regression diagnosis | `diagnosing-bugs`, or the `poteto-mode` bug fix playbook for deep multi subsystem work | Guess and check edits without a reproduced root cause, which violates `principle-fix-root-causes` |
| Test driven development | `tdd`, a behavior focused red, green, refactor loop | `pstack-tdd` outside a `poteto-mode` playbook, or tautological tests coupled to implementation |
| Checking what a risky change breaks outside the diff | pstack `blast-radius` and `interrogate`, the adversarial pressure test | Assuming callers, schemas or consumers are unaffected without grepping |
| Throwaway prototype to settle a design question | `prototype`, or the `poteto-mode` prototype playbook, and `arena` when comparing candidate designs | Shipping prototype code as production without a spec or tests |
| Incremental delivery of a large change | `incremental-implementation` and `planning-and-task-breakdown`, plus `speckit-tasks` for features | One giant change with no verifiable slice |
| Designing the test suite for a feature | `tdd` plus the test plan in the spec, and `constraint-driven-development` to hold the bar | Tests written after the code as an afterthought |

## 10.2 Quality, security and review

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Security question, auth, crypto, input handling, LLM or cloud code, or a focused security review | Cloudflare `security-audit` in guidance mode. Read `SKILL.md` plus only the relevant reference from `ATTACK-CLASSES.md`, `WEB-PROTOCOL-AND-AUTH.md`, `CLIENT-SIDE.md`, `AI-AND-LLM.md`, `SUPPLY-CHAIN-AND-RELEASE.md`, `CLOUD-AND-DEPLOYMENT.md`, `DATA-ISOLATION-AND-LIFECYCLE.md`, `PROTOCOLS-RPC-AND-MESSAGING.md`, `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md`, `DESKTOP-MOBILE-AND-LOCAL-IPC.md`, `MEMORY-SAFETY-AND-BINARY.md` | Running the full six phase audit when it was not asked for |
| Explicit full security audit or penetration test of the repo | Cloudflare `security-audit` in full mode, all six phases, findings validated with the bundled validators, and reports written outside the repo in a dedicated run folder | Probing live or production targets, or running untrusted code outside a sandbox |
| Hardening a feature that takes untrusted input, sessions or third party calls | `security-and-hardening` | Bolting security on at the end |
| Code review of a diff or branch | `ponytail-review` for logic, safety, load, tests and bloat, or `code-review` when reviewing against a spec, decision record or ticket, and `no-comments` to strip comment noise | Editing files during a review that was asked to be read only |
| Whole repo quality, bloat or tech debt audit | `ponytail-audit`, or `ponytail-debt` for the `shortcut:` ledger, or `improve-codebase-architecture` for deep module scans | Unsolicited repo wide rewrites |
| Accessibility of a page or component | `accessibility-engineering` | Shipping UI that was never checked |
| Performance work with numbers | `benchmark-checklist` plus `principle-explain-the-number`, or `performance-optimization` | Reporting a number that was not measured and explained |
| Final check before calling work done | `sp-verification-before-completion`. Run the proof, read the output, then claim | Claiming success from memory or a partial run |
| Receiving review feedback | `sp-receiving-code-review`. Verify each comment before changing code | Blindly applying every comment |

## 10.3 Product, docs and knowledge

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Turning a raw idea into a sharp concept | `idea-refine`, or `interview-me` when the ask is underspecified | Planning on guesses about intent |
| Spec before code, when Spec Kit is not the owner | `spec-driven-development` | Coding from a vague brief |
| Tickets, pull request bodies, commits and handoffs | `speckit-tasks` for feature tasks, `to-tickets`, `pr`, `triage`, `handoff`, and `technical-writing` plus `unslop` for prose | `to-spec` for features, since Spec Kit owns feature specs |
| Documentation and decision records | `documentation-and-adrs` to record a decision and detect drift between docs and code | Docs that quietly go stale |
| Writing or improving `AGENTS.md`, `CLAUDE.md` or other agent context | `context-engineering`, then `writing-for-agents` for tone | Bloated context files that restate the environment |
| Project quality bar written down | `constraint-driven-development` to record it in `CONSTRAINTS.md` inside `docs/` | A bar that drifts down silently |
| Explaining how or why something works | pstack `how` and `why`, or `teach` and `wayfinder` (`pstack-teach` inside pstack flows) | Editing code when only an explanation was asked for |
| Fast read only lookup in a maintained notes wiki | `wiki-query`. Index first, strictly read only, over the wiki folder | Scanning unrelated directories, or mutating wiki files during a query |
| Building a durable knowledge base | `wiki`, with its command line helper | Using `research` when the findings need to be kept in a wiki |
| One off research kept in this repo | `research`, writing findings into `docs/research/` | Research that is never written down |
| API and contract design | `api-and-interface-design` | Implicit contracts between client and server |
| Logging, metrics, tracing and alerts | `observability-and-instrumentation` | Shipping a feature nobody can debug in production |
| CI pipelines and automation | `ci-cd-and-automation` | Pipelines that skip the checks the repo needs |
| Deprecating or migrating an API, library or data format | `deprecation-and-migration` | Deleting without moving callers first |
| Git hygiene, commit shape, versioning and changelogs | `git-workflow-and-versioning` | Mixed commits and unclear history |
| Grounding code in official docs for a library version | `source-driven-development` | Coding a fast moving API from memory |
| Preparing a launch | `shipping-and-launch` | Assuming deploy day is the first test |

## 10.4 Atlassian specific work

This is a Forge hackathon, so these come up constantly. The live Atlassian docs are the source of truth, read them before writing module config or API calls.

| Task | Where to look |
| --- | --- |
| Forge app setup, modules, manifest, permissions | The Forge developer docs and the manifest reference |
| Rovo agent, connector, skill and action modules | The `rovo:agent`, `rovo:agentConnector`, `rovo:skill` and `rovo:action` module pages, which the bonus prize depends on |
| MCP exposure | The `rovo:mcp` module page |
| Teamwork Graph | The connector guide and the Teamwork Graph API pages |
| Marketplace listing | The listing guide. A bonus prize depends on publishing or submitting for review |
| Sample apps to start from | The Forge example app pages per product, Jira, Confluence, Jira Service Management, Bitbucket, Compass and Rovo |

Use `source-driven-development` for anything where the exact manifest field or API shape matters.

## 10.5 Suites this project does not need

CrewAI skills and Karpathy autoresearch exist in the environment and are not relevant here. Skip them unless asked. The same goes for any skill whose job is already owned by Spec Kit, Matt Pocock, pstack or Ponytail, which covers their own spec, plan, TDD, debugging, review, accessibility, performance and ship variants.

## 10.6 Environmental adapters

1. **pstack.** Written for Cursor and Claude Code. Run verification, exploration and candidate branches locally, and use a `git worktree` when a branch needs isolation. Batch real product or scope questions into one concise message instead of blocking on every micro step. Skip Cursor only steps such as Bugbot, Cursor automations and `control-ui`. pstack `tdd` and pstack `teach` are installed as `pstack-tdd` and `pstack-teach`, so `tdd` and `teach` stay Matt Pocock's.
2. **GitHub Spec Kit.** Initialize with `specify init --here --force --non-interactive --ignore-agent-tools --integration codex --integration-options="--skills" --script sh`, then fill `.specify/memory/constitution.md` through `speckit-constitution` before the first spec, including Ponytail's smallest complete change principle. Keep spec output in `docs/specs/`. The `.specify/` folder stays ignored in `.gitignore` and is never committed.
3. **Superpowers, Addy Osmani and CrewAI skills.** Installed locally as symlinks and refreshed by their maintainers. Use only the ones the routing table names. The Superpowers skills that dispatch subagents assume a subagent tool, so run their tasks one after another.
4. **TypeSafe Jev.** A decision primitive, not a text generator. Use it for a fast judgment over text, JSON or an image, such as routing, classifying, scoring, checking a claim, reranking, picking the right extracted value, guarding, deduplicating, or locating an object in an image. Keep control flow, rules, maths, counting, dates and side effects in code. Ask narrow atomic questions, send only the state they need as named JSON, point at fields with backticked paths, and put every independent question about one state in one request. Combine answers in code with explicit weights, and keep questions and thresholds in one file. Act on the Noul value, starting at 0.7 for yes and 0.3 for no with its own path for the middle, on the chosen option's probability for a Choice, and on `confidence` or the deciding level's probability for a Score. Add a companion Noul asking whether any Choice option fits. Escalate the uncertain middle to a person or a reasoning model. Its weak spots are literal reading, arithmetic, counting, date comparison, multi hop indirection, large irrelevant state, adversarial text in the state, a slight lean to the first Choice option, and generation. The API is `POST https://api.typesafe.ai/v1/systemone` with a bearer key from the environment. Never print, log, commit or hard code the key, and keep it on the server. Read the live docs before integrating. Never send patient, PHI or client confidential data without explicit permission.
5. **Telemetry.** Set `CREWAI_DISABLE_TELEMETRY=true` and `OTEL_SDK_DISABLED=true` if CrewAI is ever used, unless telemetry is wanted.

---

# 11. The default loop

Match the loop to the size of the work.

**One file fix.** `ponytail`, then the minimal change, then run the test or the reproduction, then report what changed, what was skipped and the risk.

**Bug, refactor or performance work.** `poteto-mode` plus `blast-radius` plus `ponytail`. Reproduce or measure, fix the root cause, prove it on the real artifact, and leave the regression test behind.

**New feature or multi file change.** `grill-with-docs` if the ask is vague, `spec-kit` pre flight, `speckit-specify`, `speckit-plan` with `architect` and the `principle-*` skills and `security-audit` guidance when a trust boundary is touched, `speckit-tasks`, `speckit-analyze`, `speckit-implement` with `tdd` and `ponytail`, `speckit-converge`, then `ponytail-review` or `code-review`. The spec and its test plan land before the implementation.

**Isolation and wrap up.** `sp-using-git-worktrees` to isolate the work, `sp-finishing-a-development-branch` to merge, open a pull request or discard, always asking first.

---

# 12. Documentation duty

`docs/` is the record of the hackathon and it stays current. Every change, decision and lesson is written there in the same commit that makes the change, never later and never from memory.

Update it when the team picks, changes or drops a technology, library or Atlassian module, makes a design or architecture decision, changes the category or bonus prizes we target, hits a constraint or a blocked path, accepts a trade off and the debt that comes with it, changes what the demo video shows or how judges reach the app, or finishes or misses a milestone.

Write decisions into `docs/decisions/`, keep the submission checklist in `docs/submission.md` up to date against reality, and keep `docs/demo.md` matching the video that will actually be submitted.

If a doc disagrees with the code, fix whichever is wrong before moving on.

---

# 13. Git

1. Commit in small, coherent units that each stand on their own.
2. Write the commit subject in the imperative mood and keep the body to the why.
3. Check the root listing before committing, per section 2.
4. Never commit secrets, `.env` files, build output, dependencies, tool folders or `target/`.
5. Ask before pushing, merging, force pushing, rewriting history or deleting a branch.
6. Never add attribution lines, per section 8.3.

---

# 14. Done means proven

Before reporting work as complete, run the verification and read its output. That means the format check, the lint, the type check, the tests, the coverage floor, the security scan, the build, and a root listing that matches section 2. For a feature, it also means the spec exists, the test plan maps to every acceptance criterion, and the concurrency checklist has an answer for each case that applies.

A claim without a run behind it is not a result. If something was not run, say so plainly, next to what was skipped and the risk it carries.
