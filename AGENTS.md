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

There is no subagent tool. When a skill wants parallel subagents, run the work yourself, one task after another.

## Where skills live

A skill is a folder containing a `SKILL.md` with frontmatter and a workflow. Look in this order when a task needs a skill.

1. The repository's own skills, inside `client/`, `server/` or `docs/`.
2. The agent's skills folder, `~/.freehand/skills/<name>/SKILL.md`, which holds the routed toolkits and their short names, such as `ponytail`, `tdd`, `architect`, `security-audit`, `speckit-plan`.
3. The wider skill folders on the machine, `~/.claude/skills/<name>/SKILL.md` and `~/.agents/skills/<name>/SKILL.md`.
4. The tool repositories checked out under `~/Work/<name>/`, many of which ship their own `skills/` folder and `SKILL.md`.

Invoking a skill means reading that `SKILL.md` and any file it points at, then following its workflow. Do not guess a skill from its name.

## If a tool is missing, install it

Check first, then install, do not assume. A tool counts as present when its skill folder exists or its command answers on the path.

| Tool | Check | Install | Source |
| --- | --- | --- | --- |
| Spec Kit CLI | `specify --version` | `uv tool install specify-cli==1.4.7 --python 3.12` | https://github.com/github/spec-kit |
| Spec Kit skills | folder `speckit-*` present | `~/.local/bin/specify init --here --force --non-interactive --ignore-agent-tools --integration codex --integration-options="--skills" --script sh` | https://github.com/github/spec-kit |
| Ponytail | folder `ponytail` present | `claude plugin marketplace add DietrichGebert/ponytail` then `claude plugin install ponytail@ponytail`, or `pnpm dlx skills add DietrichGebert/ponytail` | https://github.com/DietrichGebert/ponytail |
| Matt Pocock skills | folder `grill-with-docs` present | `claude plugin marketplace add mattpocock/skills` then `claude plugin install mattpocock-skills@mattpocock` | https://github.com/mattpocock/skills |
| pstack | folder `poteto-mode` present | add the Cursor plugin marketplace https://github.com/cursor/plugins and install the `pstack` plugin | https://github.com/cursor/plugins |
| Cloudflare security audit | folder `security-audit` present | `pnpm dlx skills add https://github.com/cloudflare/security-audit-skill --skill security-audit --global` | https://github.com/cloudflare/security-audit-skill |
| Cloudflare skills | folder `wrangler` present | `pnpm dlx skills add https://github.com/cloudflare/skills` | https://github.com/cloudflare/skills |
| Addy Osmani agent skills | folder `addy-accessibility-engineering` present | `pnpm dlx skills add addyosmani/agent-skills` | https://github.com/addyosmani/agent-skills |
| Superpowers | folder `sp-brainstorming` present | `claude plugin install superpowers@claude-plugins-official` | https://github.com/obra/superpowers |
| TypeSafe skills | folder `typesafe-ai` present | `claude plugin marketplace add typesafe-ai/skills` then `claude plugin install typesafe@typesafe-ai` | https://github.com/typesafe-ai/skills |
| llm-wiki | command `~/.freehand/skills/wiki/bin/llm-wiki` exists | `git clone https://github.com/nvk/llm-wiki ~/Work/llm-wiki` | https://github.com/nvk/llm-wiki |
| CrewAI skills and CLI | `crewai --version` | `uv tool install crewai` and `pnpm dlx skills add crewAIInc/skills` | https://github.com/crewAIInc/skills |
| gstack | folder `gstack` present | `git clone --single-branch --depth 1 https://github.com/garrytan/gstack.git ~/.claude/skills/gstack && cd ~/.claude/skills/gstack && ./setup` | https://github.com/garrytan/gstack |
| HyperFrames | folder `hyperframes` present | `pnpm dlx skills add heygen-com/hyperframes` | https://github.com/heygen-com/hyperframes |
| OpenMontage | folder `~/Work/OpenMontage` present | `git clone https://github.com/calesthio/OpenMontage ~/Work/OpenMontage` | https://github.com/calesthio/OpenMontage |
| Modern web guidance | folder `modern-web-guidance` present | `claude plugin marketplace add GoogleChrome/modern-web-guidance` then install the plugin | https://github.com/GoogleChrome/modern-web-guidance |
| Agency agents | folder `~/Work/agency-agents` present | `git clone https://github.com/msitarzewski/agency-agents ~/Work/agency-agents` | https://github.com/msitarzewski/agency-agents |
| Vercel agent skills | folder `vercel-react-best-practices` present | `pnpm dlx skills add vercel-labs/agent-skills` | https://github.com/vercel-labs/agent-skills |
| Autoresearch | folder `~/Work/autoresearch` present | `git clone https://github.com/karpathy/autoresearch ~/Work/autoresearch` | https://github.com/karpathy/autoresearch |
| Forge CLI | `forge --version` | `pnpm add -g @forge/cli` | https://developer.atlassian.com/platform/forge/getting-started/ |
| Rust toolchain | `cargo --version` | `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \| sh` | https://rustup.rs |
| Cargo nextest | `cargo nextest --version` | `cargo install cargo-nextest --locked` | https://github.com/nextest-rs/nextest |
| Cargo llvm-cov | `cargo llvm-cov --version` | `cargo install cargo-llvm-cov --locked` | https://github.com/taiki-e/cargo-llvm-cov |
| Cargo mutants | `cargo mutants --version` | `cargo install cargo-mutants --locked` | https://github.com/sourcefrog/cargo-mutants |
| Cargo deny | `cargo deny --version` | `cargo install cargo-deny --locked` | https://github.com/EmbarkStudios/cargo-deny |
| Cargo audit | `cargo audit --version` | `cargo install cargo-audit --locked` | https://github.com/rustsec/rustsec |
| pnpm | `pnpm --version` | `corepack enable` | https://pnpm.io |
| uv | `uv --version` | `curl -LsSf https://astral.sh/uv/install.sh \| sh` | https://docs.astral.sh/uv |
| gh | `gh --version` | `brew install gh` | https://cli.github.com |
| gitleaks | `gitleaks version` | `brew install gitleaks` | https://github.com/gitleaks/gitleaks |
| hygen | `pnpm dlx hygen --version` | `pnpm dlx hygen`, or `pnpm add -D hygen` inside the package that uses it | https://github.com/jondot/hygen |

Rules for installing.

1. Prefer the install paths above. If a command needs the network and the machine is offline, say so and stop.
2. Install into the user scope or the owning package, never dropping files at the repository root. Section 2 still applies.
3. After installing, confirm the check command answers, then record the install in the commit message.
4. If a tool has no clean install path, fall back to reading its `SKILL.md` or `README.md` directly and doing the work by hand.

---

# 10. Routing. Pick one owner per job.

Choose one owner for the job from the table below. Never stack two frameworks that do the same job on the same task. Scale the weight of the workflow to the size of the task, so never run a multi phase spec or a full audit for a one line fix or a quick question.

## 10.1 Building and changing code

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Baseline style on every code change | `ponytail` | Over engineering, speculative abstraction, unrequested dependencies |
| New feature or multi file change, from prompt to done | GitHub Spec Kit. Read `spec-kit`, then `speckit-specify`, `speckit-clarify` if needed, `speckit-plan`, `speckit-tasks`, `speckit-analyze`, `speckit-implement`, `speckit-converge` | The `poteto-mode` feature playbook, `to-spec`, `implement-spec` |
| Vague, ambiguous or large request needing sharpening before spec or code | `grill-with-docs` before `speckit-specify`, or `speckit-clarify`, or `grill-me` and `grilling` | Jumping into code on an underspecified feature |
| Architecture, module boundaries and data shapes before coding | pstack `architect` plus `principle-model-the-domain`, `principle-type-system-discipline`, `principle-boundary-discipline`, `principle-subtract-before-you-add`, paired with `codebase-design` | Writing implementation before naming the data shape |
| Domain vocabulary and naming | `domain-modeling` | Ad hoc naming across modules |
| Non trivial bug fix, refactor, performance work or trace forensics | pstack `poteto-mode` with the matching playbook | Full Spec Kit artifacts for pure bug or perf work |
| Hard bug or regression diagnosis | `diagnosing-bugs`, or the `poteto-mode` bug fix playbook | Guess and check edits without a reproduced root cause |
| Test driven development | `tdd` | `pstack-tdd` outside a `poteto-mode` playbook, or tautological tests |
| Checking what a risky change breaks outside the diff | pstack `blast-radius` and `interrogate` | Assuming callers or schemas are unaffected without grepping |
| Throwaway prototype to settle a design question | `prototype`, or `arena` when comparing candidate designs | Shipping prototype code without a spec |
| Incremental delivery of a large change | `incremental-implementation` and `planning-and-task-breakdown`, plus `speckit-tasks` | One giant change with no verifiable slice |
| Designing the test suite for a feature | `tdd` plus the test plan in the spec, and `constraint-driven-development` | Tests written after the code as an afterthought |
| Scaffolding repeated files or components | `hygen` templates inside the owning package | Copy pasting the same folder by hand |
| Explaining or auditing state machines and protocols | pstack `statechart` with TLA+ | Sketching concurrency on paper only |

## 10.2 Quality, security and review

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Security question, auth, crypto, input handling, LLM or cloud code, or a focused review | Cloudflare `security-audit` in guidance mode, reading only the relevant reference file | Running the full six phase audit when it was not asked for |
| Explicit full security audit or pen test of the repo | Cloudflare `security-audit` in full mode, findings validated, reports written outside the repo | Probing live targets or running untrusted code outside a sandbox |
| Hardening a feature that takes untrusted input, sessions or third party calls | `security-and-hardening` | Bolting security on at the end |
| Adversarial check of a design or diff | pstack `interrogate`, or `doubt-driven-development` on a decision | Merging on confidence alone |
| Code review of a diff or branch | `ponytail-review`, or `code-review` against a spec, and `no-comments` to strip comment noise | Editing files during a read only review |
| Whole repo quality, bloat or tech debt audit | `ponytail-audit`, `ponytail-debt`, or `improve-codebase-architecture` | Unsolicited repo wide rewrites |
| Accessibility of a page or component | `accessibility-engineering`, and `modern-web-guidance` for web platform rules | Shipping UI that was never checked |
| Performance work with numbers | `benchmark-checklist` plus `principle-explain-the-number`, or `performance-optimization` | Reporting a number that was not measured |
| Browser driven QA of the running app | `webapp-testing` or `browser-testing-with-devtools`, and gstack `gstack-browse` and `gstack-qa` | Guessing a page works because it compiles |
| Final check before calling work done | `sp-verification-before-completion` | Claiming success from memory or a partial run |
| Receiving review feedback | `sp-receiving-code-review` | Blindly applying every comment |

## 10.3 Product, docs and knowledge

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Turning a raw idea into a sharp concept | `idea-refine`, or `interview-me` when the ask is underspecified | Planning on guesses about intent |
| Spec before code, when Spec Kit is not the owner | `spec-driven-development` | Coding from a vague brief |
| Tickets, pull request bodies, commits and handoffs | `speckit-tasks`, `to-tickets`, `pr`, `triage`, `handoff`, and `technical-writing` plus `unslop` | `to-spec` for features, since Spec Kit owns feature specs |
| Documentation and decision records | `documentation-and-adrs` | Docs that quietly go stale |
| Writing or improving `AGENTS.md`, `CLAUDE.md` or other agent context | `context-engineering`, then `writing-for-agents` | Bloated context files that restate the environment |
| Project quality bar written down | `constraint-driven-development` into `docs/CONSTRAINTS.md` | A bar that drifts down silently |
| Explaining how or why something works | pstack `how` and `why`, or `teach` and `wayfinder` | Editing code when only an explanation was asked for |
| Fast read only lookup in a maintained notes wiki | `wiki-query` | Scanning unrelated directories, or mutating wiki files during a query |
| Building a durable knowledge base | `wiki`, with its CLI at `~/.freehand/skills/wiki/bin/llm-wiki` | Using `research` when findings belong in the wiki |
| One off research kept in this repo | `research` into `docs/research/` | Research that is never written down |
| API and contract design | `api-and-interface-design` | Implicit contracts between client and server |
| Logging, metrics, tracing and alerts | `observability-and-instrumentation` | Shipping a feature nobody can debug in production |
| CI pipelines and automation | `ci-cd-and-automation` | Pipelines that skip the checks the repo needs |
| Deprecating or migrating an API, library or data format | `deprecation-and-migration` | Deleting without moving callers first |
| Git hygiene, commit shape, versioning and changelogs | `git-workflow-and-versioning` | Mixed commits and unclear history |
| Grounding code in official docs for a library version | `source-driven-development` | Coding a fast moving API from memory |
| Preparing a launch | `shipping-and-launch` | Assuming deploy day is the first test |
| Turning markdown into a polished PDF | `gstack-make-pdf` | Handing over a raw markdown file |

## 10.4 Media, video and the demo

The submission needs a public YouTube demo video under 5 minutes. These tools exist for it.

| Task | Owner skill or tool | Avoid |
| --- | --- | --- |
| Script and voice the demo | `docs/demo.md` first, then the storyboard | Ad libbing the pitch on camera |
| Render HTML and code driven video | HyperFrames, via its `hyperframes` skill and the `hyperframes` CLI | Editing video by hand when HTML can be versioned |
| Storyboard and produce the full trailer | OpenMontage under `~/Work/OpenMontage`, following its `AGENTS.md` and `AGENT_GUIDE.md` | Building a video pipeline from scratch |
| Cut simple clips and convert media | `ffmpeg`, already installed | Leaving raw recordings in the repo |
| Slide style explainers | `gstack-design-motion` and `gstack-diagram` | |
| Consistent AI generated stills | Any image tool approved by the team, recorded in `docs/decisions/` | Using unlicensed assets |

## 10.5 Atlassian specific work

This is a Forge hackathon, so these come up constantly. The live Atlassian docs are the source of truth, read them before writing module config or API calls.

| Task | Where to look |
| --- | --- |
| Forge app setup, modules, manifest, permissions | The Forge developer docs and the manifest reference |
| Rovo agent, connector, skill and action modules | The `rovo:agent`, `rovo:agentConnector`, `rovo:skill` and `rovo:action` module pages, which the bonus prize depends on |
| MCP exposure | The `rovo:mcp` module page |
| Teamwork Graph | The connector guide and the Teamwork Graph API pages |
| Marketplace listing | The listing guide. A bonus prize depends on publishing or submitting for review |
| Sample apps to start from | The Forge example app pages per product |
| Forge CLI and dev site | `forge` commands, and the free provisioned site from `forge site provision` |

Use `source-driven-development` for anything where the exact manifest field or API shape matters.

## 10.6 Suites this project does not need

CrewAI skills and Karpathy autoresearch are installed and are not relevant to a Forge hackathon. Skip them unless the work genuinely needs an autonomous training loop or a CrewAI app. The same goes for any skill whose job is already owned by Spec Kit, Matt Pocock, pstack or Ponytail, which covers their own spec, plan, TDD, debugging, review, accessibility, performance and ship variants.

## 10.7 Environmental adapters

1. **pstack.** Written for Cursor and Claude Code. Run verification, exploration and candidate branches locally, and use a `git worktree` when a branch needs isolation. Batch real product or scope questions into one concise message instead of blocking on every micro step. Skip Cursor only steps such as Bugbot, Cursor automations and `control-ui`. pstack `tdd` and pstack `teach` are installed as `pstack-tdd` and `pstack-teach`, so `tdd` and `teach` stay Matt Pocock's.
2. **GitHub Spec Kit.** Initialize with `specify init` as in section 9, then fill `.specify/memory/constitution.md` through `speckit-constitution` before the first spec, including Ponytail's smallest complete change principle. Keep spec output in `docs/specs/`. The `.specify/` folder stays ignored in `.gitignore` and is never committed.
3. **Superpowers, Addy Osmani and CrewAI skills.** Installed under `~/.freehand/skills` as symlinks into `~/Work/superpowers`, `~/Work/agent-skills` and `~/Work/crewai-skills`, refreshed with `git -C ~/Work/<repo> pull`. Use only the ones the routing table names. The Superpowers skills that dispatch subagents assume a subagent tool, so run their tasks one after another.
4. **gstack and the personal skills.** Installed directly under `~/.claude/skills`. Update gstack with `gstack-upgrade`.
5. **TypeSafe Jev.** A decision primitive, not a text generator. Use it for a fast judgment over text, JSON or an image, such as routing, classifying, scoring, checking a claim, reranking, picking the right extracted value, guarding, deduplicating, or locating an object in an image. Keep control flow, rules, maths, counting, dates and side effects in code. Ask narrow atomic questions, send only the state they need as named JSON, point at fields with backticked paths, and put every independent question about one state in one request. Combine answers in code with explicit weights, and keep questions and thresholds in one file. Act on the Noul value, starting at 0.7 for yes and 0.3 for no, on the chosen option's probability for a Choice, and on `confidence` or the deciding level's probability for a Score. Escalate the uncertain middle to a person or a reasoning model. The API is `POST https://api.typesafe.ai/v1/systemone` with a bearer key from the environment. Never print, log, commit or hard code the key. Read the live docs from `https://docs.typesafe.ai/llms.txt` before integrating.
6. **Telemetry.** Set `CREWAI_DISABLE_TELEMETRY=true` and `OTEL_SDK_DISABLED=true` if CrewAI is ever used, unless telemetry is wanted.

## 10.8 What every skill toolkit on the machine is

This is the full map of the tools available here, so any agent can find the right one without asking. Each entry gives the skill names and what they do. A skill is invoked by reading its `SKILL.md`.

### GitHub Spec Kit, spec driven feature delivery

Source, https://github.com/github/spec-kit

| Skill | What it does |
| --- | --- |
| `spec-kit` | Spec-driven feature development for any new feature or multi-file coding request |
| `speckit-analyze` | Perform a non-destructive cross-artifact consistency and quality analysis across spec.md,... |
| `speckit-checklist` | Generate a custom checklist for the current feature based on user requirements |
| `speckit-clarify` | Identify underspecified areas in the current feature spec by asking up to 5 highly targeted... |
| `speckit-constitution` | Create or update the project constitution from interactive or provided principle inputs |
| `speckit-converge` | Assess the current codebase against the feature's spec, plan, and tasks, then append any... |
| `speckit-implement` | Execute the implementation plan by processing and executing all tasks defined in tasks.md |
| `speckit-plan` | Execute the implementation planning workflow using the plan template to generate design... |
| `speckit-specify` | Create or update the feature specification from a natural language feature description |
| `speckit-tasks` | Generate an actionable, dependency-ordered tasks.md for the feature based on available... |

### Cloudflare security audit

Source, https://github.com/cloudflare/security-audit-skill

| Skill | What it does |
| --- | --- |
| `security-audit` | Security guidance and vulnerability review for codebases, APIs, services, CLI tools,... |

### Ponytail, lazy senior dev mode and smallest complete change

Source, https://github.com/DietrichGebert/ponytail

| Skill | What it does |
| --- | --- |
| `ponytail` | Lazy senior dev mode, the smallest change that fully solves the task, and a reply a busy... |
| `ponytail-audit` | Quality audit of a whole repo, bugs, security holes, what breaks under real load, risky... |
| `ponytail-debt` | List every shortcut: comment (and older ponytail: ones) as a debt ledger |
| `ponytail-gain` | Show ponytail's measured savings (code, cost, speed) from the benchmark |
| `ponytail-help` | Quick reference for ponytail levels, skills and commands |
| `ponytail-review` | Quality review of a change, is the logic right, is it safe, does it hold under real load,... |
| `ponytail-task-to-pr` | Turns a task into a GitHub PR, then reviews and fixes it until nothing is left, worktree,... |

### Matt Pocock skills, grilling, specs, TDD, domain modelling and writing

Source, https://github.com/mattpocock/skills

| Skill | What it does |
| --- | --- |
| `ask-matt` | Ask which skill or flow fits your situation |
| `chief-of-staff` | Pursue a long-running goal in a single session by co-ordinating subagents |
| `claude-handoff` | Hand the current conversation off to a fresh background agent that picks up the work... |
| `code-review` | Review the changes since a fixed point (commit, branch, tag, or merge-base) along two axes,... |
| `codebase-design` | Shared vocabulary for designing deep modules |
| `diagnosing-bugs` | Diagnosis loop for hard bugs and performance regressions |
| `domain-modeling` | Build and sharpen a project's domain model |
| `git-guardrails-claude-code` | Set up Claude Code hooks to block dangerous git commands (push, reset --hard, clean, branch... |
| `grill-me` | A relentless interview to sharpen a plan or design |
| `grill-with-docs` | A relentless interview to sharpen a plan or design, which also creates docs (ADR's and... |
| `grilling` | Grill the user relentlessly about a plan, decision, or idea |
| `handoff` | Compact the current conversation into a handoff document for another agent to pick up |
| `implement` | Implement a piece of work based on a spec or set of tickets |
| `implement-spec` | Implement the result of /to-spec and /to-tickets in code |
| `improve-codebase-architecture` | Scan a codebase for deepening opportunities, present them as a visual HTML report, then... |
| `loop-me` | Grill me about specs for the workflows I want to build, within this workspace |
| `migrate-to-shoehorn` | Migrate test files from as type assertions to @total-typescript/shoehorn |
| `pr` | Write a pull request body |
| `prototype` | Build a throwaway prototype to answer a design question |
| `research` | Investigate a question against high-trust primary sources and capture the findings as a... |
| `retro` | Conduct a retrospective on a coding session |
| `scaffold-exercises` | Create exercise directory structures with sections, problems, solutions, and explainers... |
| `setup-matt-pocock-skills` | Configure this repo for the engineering skills, set up its issue tracker, triage label... |
| `setup-pre-commit` | Set up Husky pre-commit hooks with lint-staged (Prettier), type checking, and tests in the... |
| `setup-ts-deep-modules` | Wire dependency-cruiser into a TypeScript repo so each package is a deep module, with... |
| `software-factory` | Shared language for designing a software factory, the tasks it runs and the services it... |
| `tdd` | Test-driven development |
| `teach` | Teach the user a new skill or concept, within this workspace |
| `to-questionnaire` | Turn a decision you can't fully answer into a questionnaire for someone else to fill in |
| `to-spec` | Turn the current conversation into a spec and publish it to the project issue tracker, no... |
| `to-tickets` | Break a plan, spec, or the current conversation into a set of tracer-bullet tickets, each... |
| `triage` | Move issues and external PRs through a state machine of triage roles, categorise, verify,... |
| `wait-what` | Stop |
| `wayfinder` | Plan a huge chunk of work (more than one agent session can hold) as a shared map of... |
| `wizard` | Generate an interactive bash wizard that walks a human through steps only they can perform |
| `writing-beats` | Writing, exploit, assemble raw material into a journey of beats, grounding each term before... |
| `writing-for-agents` | Writing documents for agents |
| `writing-fragments` | Writing, explore, mine raw fragments, no structure yet |
| `writing-shape` | Writing, exploit, shape raw material into an article, paragraph by paragraph |

### pstack, engineering playbooks, principles and agent style

Source, https://github.com/cursor/plugins, the `pstack` plugin

| Skill | What it does |
| --- | --- |
| `architect` | Sketch types, signatures, and module structure before code, then stay in the loop while... |
| `arena` | Spawn N parallel candidates at the same task, pick a base, graft the strongest parts of the... |
| `automate-me` | Turn your preferences or working style into a reusable mode skill |
| `benchmark-checklist` | Vet a perf measurement (limiter, tuning, limits, errors, repeatability, relevance, and... |
| `blast-radius` | Find what a change could break somewhere else before it ships, beyond the diff, and prove... |
| `bro` | Restate the last message in plain human language, with no jargon |
| `correct` | Find the mistakes agents keep repeating in this repo and make each one impossible |
| `create-formal-verification-skill` | Generate a project-local skill that formally verifies the code where a bug costs the most... |
| `create-verification-skill` | Generate a project-local verification skill that drives your app the way a user does , any... |
| `figure-it-out` | Design an auditable playbook when no narrower one fits, a large migration, an ambitious... |
| `how` | Explain how a piece of code works, its placement, ownership and layering |
| `in-your-own-words` | Restate in your own words what you think the user's goals are and what problem they're... |
| `interrogate` | Adversarial multi-model review that challenges and stress tests a design or diff |
| `ketchup` | Catch the user up on what changed in this chat since their last message, in plain words and... |
| `ketchup-video` | Catch the user up like /ketchup, with a short subtitled video of slides for what happened... |
| `maintain-formal-verification-skill` | Bring a project's formal verification back in line with the code after the code changes,... |
| `maintain-verification-skill` | Periodic pass that keeps a project's verification skill and feature map honest, parallel... |
| `make-bot-ui` | Build a small bot or agent user interface |
| `no-comments` | Spawn Comment Sicko, fix accepted findings, and offer encodings for claimed constraints |
| `poteto-help` | Guides users through pstack setup, /poteto-mode, and picking the skill, playbook, or... |
| `poteto-mode` | poteto's agent style for concise, detailed responses, deliberate subagents, unslopped... |
| `principle-attack-the-premise` | Apply when two or more fixes that share one premise have failed the same gate |
| `principle-boundary-discipline` | Apply when wiring validation, error handling, or framework adapters |
| `principle-build-the-lever` | Apply to any non-trivial work, not just bulk work, edits, migrations, analyses, checks |
| `principle-encode-lessons-in-structure` | Apply when you catch yourself writing the same instruction a second time, or notice a... |
| `principle-exhaust-the-design-space` | Apply when facing a novel UI interaction or architectural decision with no precedent in the... |
| `principle-experience-first` | Apply when product, UX, or feature-scope tradeoffs come up |
| `principle-explain-the-number` | Apply before you measure, and before you trust, report, or act on a number you measured, a... |
| `principle-fix-root-causes` | Apply when debugging |
| `principle-foundational-thinking` | Apply before writing logic, choosing core types and data structures, sequencing... |
| `principle-guard-the-context-window` | Apply when context is filling up, large outputs, long files, repeated reads, fan-out planning |
| `principle-laziness-protocol` | Apply when refactoring, evaluating diff size, or tempted to add abstractions, layers, or... |
| `principle-make-operations-idempotent` | Apply when designing commands, lifecycle steps, or processing loops that run amid crashes,... |
| `principle-migrate-callers-then-delete-legacy-apis` | Apply when introducing a new internal API while old callers still exist |
| `principle-minimize-reader-load` | Apply when reviewing or shaping code that's hard to trace |
| `principle-model-the-domain` | Apply when writing stateful logic, or when code branches a lot or repeats a shape... |
| `principle-never-block-on-the-human` | Apply when tempted to ask 'should I do X?' on reversible work |
| `principle-outcome-oriented-execution` | Apply during planned rewrites and migrations with explicit phase boundaries |
| `principle-prove-it-works` | Apply after completing a task, before declaring done |
| `principle-redesign-from-first-principles` | Apply when integrating a new requirement into an existing design |
| `principle-separate-before-serializing-shared-state` | Apply when concurrent actors might write to the same file, branch, key, or state object |
| `principle-sequence-verifiable-units` | Apply to multi-step work (sweeps, migrations, runs of similar edits) and to how you stack... |
| `principle-subtract-before-you-add` | Apply when sequencing an addition, refactor, or rewrite |
| `principle-test-behavior-not-implementation` | Apply when you write, change, or keep a test |
| `principle-type-system-discipline` | Apply when designing types, reviewing a function signature, or writing code in any... |
| `pstack-tdd` | Use only when the user explicitly asks for TDD, a failing test, or a regression test, OR... |
| `pstack-teach` | Explain a body of work plainly so a person actually understands it |
| `recall` | Reconstruct your recent working context from your own chat history, live state, and the... |
| `reflect` | Mine the active transcript for durable learnings and route each to a concrete edit on an... |
| `setup-pstack` | Configure which models pstack uses per role and at what reasoning budget |
| `sharpen` | Make a task deeper, not bigger, then rewrite the prompt |
| `show-me-your-work` | Keep a reviewable decision trail for long-running or unattended work, a TSV log with one... |
| `statechart` | Check a TLA+ model of a system that moves between states, such as a product flow, a... |
| `swarm` | Fan out N parallel workers, drain them, and return one report |
| `technical-writing` | Layered technical-writing standard, Diátaxis structure, Google developer style sentences,... |
| `typescript-best-practices` | TypeScript best practices |
| `unslop` | Cut AI tells from any writing |
| `why` | Explain why code works a given way, design rationale, regressions and postmortems |

### Superpowers

Source, https://github.com/obra/superpowers

| Skill | What it does |
| --- | --- |
| `sp-brainstorming` | You MUST use this before any creative work - creating features, building components, adding... |
| `sp-diagnosing-superpowers` | Diagnose why a Superpowers session went wrong, repeated work, ignored plans or stumbles |
| `sp-dispatching-parallel-agents` | Split 2+ independent tasks across parallel workers with no shared state |
| `sp-executing-plans` | Execute an implementation plan inline, in the current session |
| `sp-finishing-a-development-branch` | Decide how to integrate a finished development branch, merge, PR or discard |
| `sp-receiving-code-review` | Verify review comments before acting on them |
| `sp-requesting-code-review` | Ask for a review of completed work before merging |
| `sp-subagent-driven-development` | Execute a plan with independent tasks through subagents |
| `sp-systematic-debugging` | Root cause debugging before proposing fixes |
| `sp-test-driven-development` | Write the failing test before the implementation |
| `sp-using-git-worktrees` | Isolate feature work in a git worktree |
| `sp-using-superpowers` | Discover and invoke Superpowers skills from the start of a session |
| `sp-verification-before-completion` | Run the proof and read the output before claiming work is complete |
| `sp-writing-plans` | Write an implementation plan from a spec before touching code |
| `sp-writing-skills` | Create or edit skills and verify they work |

### Addy Osmani agent skills

Source, https://github.com/addyosmani/agent-skills

| Skill | What it does |
| --- | --- |
| `addy-accessibility-engineering` | Audits existing interfaces for WCAG 2.2 AA conformance and remediates the violations found |
| `addy-api-and-interface-design` | Guides stable API and interface design |
| `addy-browser-testing-with-devtools` | Tests in real browsers via Chrome DevTools MCP |
| `addy-ci-cd-and-automation` | Automates CI/CD pipeline setup |
| `addy-code-review-and-quality` | Conducts multi-axis code review |
| `addy-code-simplification` | Simplifies code for clarity |
| `addy-constraint-driven-development` | Establishes a project's quality bar as a written contract and stops agents quietly lowering it |
| `addy-context-engineering` | Optimizes agent context setup |
| `addy-debugging-and-error-recovery` | Guides systematic root-cause debugging |
| `addy-deprecation-and-migration` | Manages deprecation and migration |
| `addy-documentation-and-adrs` | Records decisions and documentation, and detects when documentation has drifted from the... |
| `addy-doubt-driven-development` | Subjects every non-trivial decision to a fresh-context adversarial review before it stands |
| `addy-frontend-ui-engineering` | Builds production-quality, accessible, responsive user-facing UIs |
| `addy-git-workflow-and-versioning` | Structures git workflow practices |
| `addy-idea-refine` | Refines raw ideas into sharp, actionable concepts through structured divergent and... |
| `addy-incremental-implementation` | Delivers changes incrementally in thin, verifiable slices |
| `addy-interview-me` | Extracts what the user actually wants instead of what they think they should want |
| `addy-observability-and-instrumentation` | Instruments code so production behavior is visible and diagnosable |
| `addy-performance-optimization` | Optimizes application performance across frontend, backend, queries, and databases |
| `addy-planning-and-task-breakdown` | Breaks work into ordered tasks |
| `addy-security-and-hardening` | Hardens code against vulnerabilities |
| `addy-shipping-and-launch` | Prepares production launches |
| `addy-source-driven-development` | Grounds every implementation decision in official documentation |
| `addy-spec-driven-development` | Creates specs before coding |
| `addy-test-driven-development` | Drives development with tests using the red-green-refactor loop |
| `addy-using-agent-skills` | Discovers and invokes agent skills |

### TypeSafe

Source, https://github.com/typesafe-ai/skills

| Skill | What it does |
| --- | --- |
| `typesafe-ai` | TypeSafe integration craft for System One models (sometimes called Decision Models) such as... |

### llm-wiki

Source, https://github.com/nvk/llm-wiki

| Skill | What it does |
| --- | --- |
| `wiki` | Manage LLM-compiled wikis in DeepSeek Harness, ingest/import, shape Ideas, track inventory... |
| `wiki-query` | Fast, read-only, index-first llm-wiki queries for OpenCode and compatible instruction-file... |

### gstack, a virtual engineering team

Source, https://github.com/garrytan/gstack

| Skill | What it does |
| --- | --- |
| `gstack-autoplan` | Auto-review pipeline , runs the CEO, design, eng and DX reviews in order (lean run, one... |
| `gstack-benchmark` | Web performance regression detection |
| `gstack-benchmark-models` | Cross-model benchmark for gstack skills |
| `gstack-browse` | Drive a real browser through Aside, open a page, read it, click through a flow, take... |
| `gstack-canary` | Post-deploy canary monitoring |
| `gstack-careful` | Safety guardrails for destructive commands |
| `gstack-codex` | OpenAI Codex CLI wrapper , three modes |
| `gstack-connect-chrome` | Launch GStack Browser , AI-controlled Chromium with the sidebar extension baked in |
| `gstack-context-restore` | Restore working context saved earlier by /context-save |
| `gstack-context-save` | Save working context |
| `gstack-cso` | Security audit, supported static findings, qualified profiles add reproduction and repair... |
| `gstack-design-consultation` | Design consultation, understands your product, researches the landscape, proposes a... |
| `gstack-design-html` | Design finalization, generates production-quality Pretext-native HTML/CSS |
| `gstack-design-motion` | Design motion, animate an approved design into a seamless MP4 and GIF loop |
| `gstack-design-review` | Designer's eye QA, finds visual inconsistency, spacing issues, hierarchy problems, AI slop... |
| `gstack-design-shotgun` | Design shotgun, generate multiple AI design variants, open a comparison board, collect... |
| `gstack-deslop-shared-libs` | Find worthwhile shared-code extractions in recent work |
| `gstack-devex-review` | Live developer experience audit |
| `gstack-diagram` | Turn an English description (or mermaid source) into a diagram triplet, the source, an... |
| `gstack-document-generate` | Generate missing documentation from scratch for a feature, module, or entire project |
| `gstack-document-release` | Release documentation audit |
| `gstack-eval-plan` | Preregister a paid eval (bars, arms, decoys, stop rules), dry-run it at zero cost, then run... |
| `gstack-freeze` | Restrict file edits to a specific directory for the session |
| `gstack-guard` | Full safety mode, destructive command warnings + directory-scoped edits |
| `gstack-health` | Code quality dashboard |
| `gstack-ios-clean` | Remove the DebugBridge SPM package and all #if DEBUG wiring from an iOS app |
| `gstack-ios-design-review` | Visual design audit for iOS apps on real hardware |
| `gstack-ios-fix` | Autonomous iOS bug fixer |
| `gstack-ios-qa` | Live-device iOS QA for SwiftUI apps |
| `gstack-ios-sync` | Regenerate the iOS debug bridge against the latest upstream gstack templates |
| `gstack-land-and-deploy` | Land and deploy workflow |
| `gstack-landing-report` | Read-only queue dashboard for workspace-aware ship |
| `gstack-learn` | Manage project learnings |
| `gstack-make-pdf` | Turn any markdown file into a publication-quality PDF |
| `gstack-modernize` | Bring an aging PR onto its current base and decide, MODERNIZE, REWORK or CLOSE |
| `gstack-office-hours` | YC Office Hours , two modes |
| `gstack-open-gstack-browser` | Launch GStack Browser , AI-controlled Chromium with the sidebar extension baked in |
| `gstack-pair-agent` | Pair a remote AI agent with your browser |
| `gstack-plan-ceo-review` | CEO/founder-mode plan review |
| `gstack-plan-design-review` | Designer's eye plan review , interactive, like CEO and Eng review |
| `gstack-plan-devex-review` | Interactive developer experience plan review |
| `gstack-plan-eng-review` | Engineering manager plan review that locks architecture |
| `gstack-plan-tune` | Self-tuning question sensitivity + developer psychographic for gstack (v1, observational) |
| `gstack-qa` | Open a real browser, reproduce bugs and fix them |
| `gstack-qa-only` | Report browser/API/CLI/job/worker/webhook bugs |
| `gstack-retro` | Weekly engineering retrospective |
| `gstack-review` | Find production bugs that pass CI and fix the obvious ones |
| `gstack-runaway-stopper` | Find runaway Capy threads and subagents, stop or rotate them safely, and prevent repeats |
| `gstack-scrape` | Pull data from a web page through the Aside browser , your real, already signed-in sessions |
| `gstack-setup-browser-cookies` | Import cookies from your real Chromium browser into the headless browse session |
| `gstack-setup-deploy` | Configure deployment settings for /land-and-deploy |
| `gstack-setup-gbrain` | Set up gbrain for this coding agent, install the CLI, initialize a local PGLite or Supabase... |
| `gstack-ship` | Ship it, merge the base, run tests, review the diff, bump VERSION and CHANGELOG, push and... |
| `gstack-skillify` | Codify the most recent successful /scrape flow into a permanent browser-skill on disk |
| `gstack-spec` | Turn vague intent into a precise, executable spec in five phases |
| `gstack-sync-gbrain` | Keep gbrain current with this repo's code and refresh agent search guidance in CLAUDE.md |
| `gstack-test-audit` | Find low-value or duplicate tests and the test-only code they keep alive |
| `gstack-ubicloud` | Run a heavy suite, build or eval on an ephemeral 16-vCPU Ubicloud VM, TTL-named VMs, a... |
| `gstack-unfreeze` | Clear the freeze boundary set by /freeze, allowing edits to all directories again |
| `gstack-upgrade` | Upgrade gstack to the latest version |
| `gstack-verify` | Verify a change against its spec and evidence |
| `gstack-write-skill` | Write a new agent skill or improve one without bloat, the edit ladder, levels, drift and... |

### HyperFrames, write HTML and render video

Source, https://github.com/heygen-com/hyperframes

| Skill | What it does |
| --- | --- |
| `figma` | Bring Figma into a HyperFrames video - rendered assets, brand tokens, components,... |
| `hyperframes` | Read first to make, edit, animate or render any video with HyperFrames (HTML rendered to... |
| `hyperframes-cli` | HyperFrames CLI - scaffold, check frames, edit timelines, preview, render, share and... |
| `hyperframes-registry` | About 450 ready-made HyperFrames blocks and components installed as editable source -... |
| `media-use` | Get or make any media for a HyperFrames video - music, sound effects, images, icons, logos,... |
| `remotion-to-hyperframes` | Bring existing video code or footage into HyperFrames and verify it frame by frame against... |
| `reverse-any-video` | Rebuild any video file as an editable HyperFrames project - motion graphics, talking heads,... |
| `slideshow` | Build a HyperFrames slideshow to present live - slides, fragment reveals, branching... |
| `style-sampling` | Make a new episode in a proven video style - Collage Explainer, Finance Explainer, Animated... |

### Modern web guidance

Source, https://github.com/GoogleChrome/modern-web-guidance

| Skill | What it does |
| --- | --- |
| `chrome-extensions` | Build and publish Chrome Extensions using Manifest V3 best practices |
| `modern-web-guidance` | Search tool for modern web development best practices |

### Claude personal skills, documents, browser testing and authoring

Installed under `~/.claude/skills`.

| Skill | What it does |
| --- | --- |
| `docx` | Create, read and edit Word documents |
| `frontend-design` | Guidance for distinctive, intentional visual design when building new UI or reshaping an... |
| `jupyter-notebook` | Iterative Python via live Jupyter kernel (hamelnb) |
| `pdf` | Read, create and edit PDF files |
| `playwright` | Drive a real browser with Playwright for end to end checks |
| `pptx` | Create, read and edit PowerPoint presentations |
| `sentry-cli` | Guide for using the Sentry CLI to interact with Sentry from the command line |
| `skill-creator` | Create new skills, modify and improve existing skills, and measure skill performance |
| `webapp-testing` | Toolkit for interacting with and testing local web applications using Playwright |
| `writing-guidelines` | Review docs/prose for Writing Guidelines compliance |
| `xlsx` | Create, read and edit Excel spreadsheets |

### Cloudflare skills

Source, https://github.com/cloudflare/skills

| Skill | What it does |
| --- | --- |
| `agents-sdk` | Build, debug, or review Cloudflare Agents SDK applications using the agents package |
| `basin` | Build and troubleshoot Cloudflare Basin analytics workflows with Basin Pipelines, Basin... |
| `cf-cli` | Cloudflare's official cf CLI (beta) for the public Cloudflare API and Workers projects |
| `cloudflare` | Discover and choose Cloudflare products for apps, APIs, AI agents, storage, networking, and... |
| `cloudflare-app-bootstrap` | Get a Cloudflare Workers app to a working local request by connecting its bindings,... |
| `cloudflare-email-service` | Implement or troubleshoot Cloudflare Email Sending and Email Routing integrations and their... |
| `cloudflare-one` | Design, configure, troubleshoot, or review Cloudflare One Zero Trust and SASE deployments |
| `cloudflare-one-migrations` | Assess and plan migrations from existing VPN, SWG, or SASE platforms to Cloudflare One,... |
| `durable-objects` | Build, debug, or review Cloudflare Durable Objects code for persistent state and coordination |
| `find-skills` | Helps users discover and install agent skills when they ask questions like "how do I do X",... |
| `frameworks-on-cloudflare` | Build, migrate, and deploy web-framework applications on Cloudflare Workers |
| `gateway-workers` | Build, debug, or review Cloudflare Workers invoked by the Forward action in Gateway HTTP... |
| `k2` | Build and troubleshoot Cloudflare K2 or K2 Streams durable logs |
| `nextjs-on-cloudflare` | Build, migrate, and deploy Next.js apps on Cloudflare Workers with vinext |
| `sandbox-migrate-to-next` | Migrate Cloudflare Sandbox apps from stable @cloudflare/sandbox to @cloudflare/sandbox@next... |
| `sandbox-next` | Build or maintain Cloudflare Sandbox apps on @cloudflare/sandbox@next (SDK 1.0 preview) |
| `sandbox-stable` | Build or maintain Cloudflare Sandbox apps on the stable @cloudflare/sandbox package |
| `turnstile-spin` | Set up, repair, or migrate to Cloudflare Turnstile bot verification in an existing frontend... |
| `ui-sdk` | Builds interfaces with ui-sdk in React, Vue, Svelte, Solid or web components |
| `workers-best-practices` | Cloudflare Workers best practices for production applications |
| `workers-development` | Run, inspect, and debug Cloudflare Workers during local development with cf dev, wrangler... |
| `workers-profiling` | Profile or debug CPU usage and memory allocation in deployed Cloudflare Workers and Durable... |
| `wrangler` | Run or troubleshoot Wrangler CLI commands in projects that have a wrangler.jsonc,... |

### Vercel skills

Source, https://github.com/vercel-labs/agent-skills

| Skill | What it does |
| --- | --- |
| `deploy-to-vercel` | Deploy applications and websites to Vercel |
| `vercel-cli-with-tokens` | Deploy and manage projects on Vercel using token-based authentication |
| `vercel-composition-patterns` | React composition patterns that scale |
| `vercel-optimize` | Audit and optimize a Vercel project |
| `vercel-react-best-practices` | React and Next.js performance optimization guidelines from Vercel Engineering |
| `vercel-react-native-skills` | React Native and Expo best practices for building performant mobile apps |
| `vercel-react-view-transitions` | Guide for implementing smooth, native-feeling animations using React's View Transition API... |

### AWS skills

Installed under `~/.agents/skills`.

| Skill | What it does |
| --- | --- |
| `amazon-bedrock` | Builds generative AI applications on Amazon Bedrock |
| `aws-ai-ml` | Selects, deploys, and customizes AI models on Amazon SageMaker |
| `aws-auth` | Adds user authentication to web and mobile apps with Amazon Cognito (user pools and... |
| `aws-billing-and-cost-management` | Analyze AWS costs, find savings, manage budgets, evaluate Savings Plans and Reserved... |
| `aws-blocks` | Guides building full-stack applications with AWS Blocks , an Infrastructure-from-Code framework |
| `aws-cdk` | Authors, deploys, and troubleshoots AWS infrastructure using CDK with TypeScript or Python |
| `aws-cloudformation` | Authors, validates, and troubleshoots AWS CloudFormation templates |
| `aws-compute` | Provisions, scales, and operates Amazon EC2 virtual-machine workloads, instance-type... |
| `aws-containers` | Builds, deploys, debugs, and optimizes containerized workloads on Amazon EKS, ECS, Fargate,... |
| `aws-database` | Routes any task involving AWS databases , choosing, comparing, recommending, getting... |
| `aws-deployment` | Configures CI/CD pipelines using AWS CodePipeline, CodeBuild, CodeDeploy, CodeConnections,... |
| `aws-iam` | Provides verified corrections for IAM behaviors that AI agents frequently get wrong ,... |
| `aws-investigation` | Investigates what is happening in an AWS account from evidence already recorded there |
| `aws-messaging-and-streaming` | Guides general use of AWS messaging and streaming services |
| `aws-networking` | Routes AWS networking requests to the correct service skill for implementation |
| `aws-observability` | Investigates root causes on the Omni context graph (service dependencies) and Intelligence... |
| `aws-sdk-js-v3-usage` | AWS SDK for JavaScript v3 development patterns |
| `aws-sdk-python-usage` | AWS SDK for Python (boto3/botocore) development patterns |
| `aws-sdk-swift-usage` | AWS SDK for Swift development patterns |
| `aws-security` | Covers AWS security services and workflows , Security Hub V2 (OCSF) findings, connectors,... |
| `aws-serverless` | Routes serverless requests to a compute form factor and the skill that owns it |
| `aws-storage` | Selects, investigates, and compares AWS object, file, and block storage services, and... |
| `aws-well-architected-review` | Performs a full AWS Well-Architected Framework review evaluating every framework question... |
| `launch-with-aws` | Migrates vibe-coded web applications to AWS |
| `signing-in-to-aws` | Gets AWS credentials for CLI/SDK access via aws login |

### CrewAI skills, not used here unless a CrewAI app is built

Source, https://github.com/crewAIInc/skills

| Skill | What it does |
| --- | --- |
| `crewai-ask-docs` | Query the official CrewAI documentation for answers |
| `crewai-build-chat-frontend` | Putting a chat UI in front of a CrewAI conversational Flow or Agent with the AG-UI... |
| `crewai-build-conversational-agent` | Building experimental conversational standalone Agents on crewai 1.15.x,... |
| `crewai-build-flow` | Building CrewAI Flows on crewai 1.15.x, structured (Pydantic) vs dict state and state.id,... |
| `crewai-call-deployed-crew` | Calling a crew or flow deployed on CrewAI AMP over HTTP, the bearer token and deployment... |
| `crewai-check-crewai-api` | Current crewai 1.15.x API versus the 0.x API that coding assistants remember, imports,... |
| `crewai-connect-tools-and-mcp` | Giving crewAI agents tools and MCP servers on crewai 1.15.x, custom BaseTool with... |
| `crewai-deploy-to-amp` | Getting a CrewAI crew, flow or standalone agent onto CrewAI AMP, the project shape the... |
| `crewai-design-agent` | CrewAI agent design and configuration |
| `crewai-design-task` | CrewAI task design and configuration |
| `crewai-evaluate-agent-app` | Measuring whether a CrewAI crew, flow or chat app is good enough to ship, crewai eval... |
| `crewai-getting-started` | CrewAI architecture decisions and project scaffolding |
| `crewai-govern-agent-actions` | Deterministic controls around what a CrewAI agent may do, and evidence that they work, a... |
| `crewai-publish-to-amp-org` | Sharing reusable CrewAI pieces through a CrewAI AMP organization and exposing agents to... |
| `crewai-test-crewai-project` | Deterministic, offline testing of CrewAI crews and flows with pytest, a stub BaseLLM... |

---

# 11. Other tools, repos and CLIs on this machine

Beyond skills, these tools are installed or checked out and are worth knowing about. Check with the command shown before relying on one.

| Tool | What it is and when to use it | Where or how to get it |
| --- | --- | --- |
| `forge` | Atlassian Forge CLI, the platform the app must run on | `pnpm add -g @forge/cli`, https://developer.atlassian.com/platform/forge/getting-started/ |
| `specify` | GitHub Spec Kit CLI 1.4.7, installed with uv | `uv tool install specify-cli==1.4.7`, https://github.com/github/spec-kit |
| `cargo`, `rustc`, `rustup` | Rust toolchain, the primary language here | https://rustup.rs |
| `gh` | GitHub CLI for issues, pull requests and releases | `brew install gh`, https://cli.github.com |
| `pnpm` | JavaScript package manager, the only allowed one | https://pnpm.io |
| `uv` | Python package and tool manager | https://docs.astral.sh/uv |
| `gitleaks` | Secret scan over the repo, part of the gates | https://github.com/gitleaks/gitleaks |
| `sentry-cli` | Sentry command line, releases and source maps | https://docs.sentry.io/cli/ |
| `ffmpeg` | Media conversion and clipping for the demo | `brew install ffmpeg` |
| `jq`, `rg`, `fd` | JSON, content search and file search for the shell | `brew install jq ripgrep fd` |
| `git` | Version control | https://git-scm.com |
| `hygen` | Template based file scaffolding, run with `pnpm dlx hygen` | https://github.com/jondot/hygen |
| `cloudflared` | Cloudflare Tunnel, to expose a local Rust service over HTTPS | https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/ |
| `supabase` | Local Postgres and auth stack, if the project needs storage | https://supabase.com/docs/guides/cli |
| `z3` | SMT solver, for formal checks and pstack `statechart` | https://github.com/Z3Prover/z3 |
| `shellcheck` | Lint for shell scripts in `server/scripts/` | https://github.com/koalaman/shellcheck |
| `opencode`, `codex`, `claude`, `hermes`, `agy` | Other agent CLIs installed on the machine | Their own sites |
| `vercel` | Deploy CLI from pnpm global, only if we host something on Vercel | https://vercel.com/docs/cli |
| OpenMontage | Open source agentic video production system, for the demo trailer | https://github.com/calesthio/OpenMontage, checked out at `~/Work/OpenMontage` |
| HyperFrames repo | The full HyperFrames source, including its 9 skills | https://github.com/heygen-com/hyperframes, at `~/Work/hyperframes` |
| Agency agents | A large roster of specialist agent personas across engineering, design, finance, healthcare and more | https://github.com/msitarzewski/agency-agents, at `~/Work/agency-agents` |
| modern-web-guidance repo | Web platform guidance skills from Chrome | https://github.com/GoogleChrome/modern-web-guidance, at `~/Work/modern-web-guidance` |
| gstack repo | Source of the gstack skills | https://github.com/garrytan/gstack, at `~/Work/gstack` |
| `llm-wiki` | CLI for the notes wiki behind `wiki` and `wiki-query` | https://github.com/nvk/llm-wiki, at `~/Work/llm-wiki` |
| autoresearch | Autonomous experiment loop on one metric, needs a CUDA GPU, not for this Mac | https://github.com/karpathy/autoresearch, at `~/Work/autoresearch` |

---

# 12. The default loop

Match the loop to the size of the work.

**One file fix.** `ponytail`, then the minimal change, then run the test or the reproduction, then report what changed, what was skipped and the risk.

**Bug, refactor or performance work.** `poteto-mode` plus `blast-radius` plus `ponytail`. Reproduce or measure, fix the root cause, prove it on the real artifact, and leave the regression test behind.

**New feature or multi file change.** `grill-with-docs` if the ask is vague, `spec-kit` pre flight, `speckit-specify`, `speckit-plan` with `architect` and the `principle-*` skills and `security-audit` guidance when a trust boundary is touched, `speckit-tasks`, `speckit-analyze`, `speckit-implement` with `tdd` and `ponytail`, `speckit-converge`, then `ponytail-review` or `code-review`. The spec and its test plan land before the implementation.

**Isolation and wrap up.** `sp-using-git-worktrees` to isolate the work, `sp-finishing-a-development-branch` to merge, open a pull request or discard, always asking first.

---

# 13. Documentation duty

`docs/` is the record of the hackathon and it stays current. Every change, decision and lesson is written there in the same commit that makes the change, never later and never from memory.

Update it when the team picks, changes or drops a technology, library or Atlassian module, makes a design or architecture decision, changes the category or bonus prizes we target, hits a constraint or a blocked path, accepts a trade off and the debt that comes with it, changes what the demo video shows or how judges reach the app, or finishes or misses a milestone.

Write decisions into `docs/decisions/`, keep the submission checklist in `docs/submission.md` up to date against reality, and keep `docs/demo.md` matching the video that will actually be submitted.

If a doc disagrees with the code, fix whichever is wrong before moving on.

---

# 14. Git

1. Commit in small, coherent units that each stand on their own.
2. Write the commit subject in the imperative mood and keep the body to the why.
3. Check the root listing before committing, per section 2.
4. Never commit secrets, `.env` files, build output, dependencies, tool folders or `target/`.
5. Ask before pushing, merging, force pushing, rewriting history or deleting a branch.
6. Never add attribution lines, per section 8.3.

---

# 15. Done means proven

Before reporting work as complete, run the verification and read its output. That means the format check, the lint, the type check, the tests, the coverage floor, the security scan, the build, and a root listing that matches section 2. For a feature, it also means the spec exists, the test plan maps to every acceptance criterion, and the concurrency checklist has an answer for each case that applies.

A claim without a run behind it is not a result. If something was not run, say so plainly, next to what was skipped and the risk it carries.
