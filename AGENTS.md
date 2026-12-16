# AGENTS.md

Instructions for every agent working in this repository. Read this file before touching anything.

This file restates the person's global rules from `~/.freehand/AGENTS.md` at project level, in full, so an agent can work correctly from this repo alone. The global file still applies and still wins where it is stricter. Where this file adds project specific rules, this file wins.

---

# 1. The project

A submission for Codegeist 2026, Atlassian's annual hackathon, titled Build with context. Ship with confidence.

The app must run on Atlassian Forge and integrate with at least one Atlassian product or platform capability (Jira, Confluence, Jira Service Management, Bitbucket, Teamwork Graph, Rovo). It is judged on technological implementation, design, potential impact, innovation and presentation, 20 percent each.

Read `README.md` for the challenge brief, categories, bonus prizes, judging criteria, submission checklist and key dates. Read `docs/README.md` for how documentation is kept.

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
2. Never create a root level file because a tool suggested it. Move the tool inside the owning folder, point the tool at a path inside that folder, or ask the person first.
3. Common offenders and where they belong are listed below. Everything on the right is a path inside a folder, never at the root.

| Tempting root entry | Where it belongs instead |
| --- | --- |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `node_modules/` | `client/` for frontend, `server/` for backend. Use two independent packages, or a workspace config that lives inside a folder |
| `tsconfig.json`, `vite.config.ts`, `next.config.*`, `tailwind.config.*`, `postcss.config.*` | `client/` |
| `manifest.yml`, `forge.*.yml`, `src/` for resolvers | `server/` |
| `.env`, `.env.example`, `.env.local` | `server/` for secrets, `client/` only for public values. Both stay out of git |
| `.github/` workflows, `CODEOWNERS`, issue templates | Ask the person first. If approved, `.github/` is the one tolerated addition, and it is not a place for project logic |
| `LICENSE`, `CONTRIBUTING.md`, `CHANGELOG.md` | `docs/` |
| `scripts/` for build or deploy helpers | `server/scripts/` or `client/scripts/`, whichever owns the job |
| `docker-compose.yml`, `Dockerfile` | `server/` |
| `specs/`, `plans/`, feature artifacts | `docs/specs/` |
| test fixtures, seed data | Inside the folder that owns the code under test |

4. Tool owned dotfolders such as `.git/`, `.specify/` and `.claude/` are not project content. Keep them ignored in `.gitignore` so the tracked root stays exactly as listed above. Do not commit them.
5. If a tool genuinely cannot work from a path inside a folder, stop and ask the person. Do not break the rule silently and do not leave a stray file behind.

## Completion criterion for this rule

Before any commit, run the root listing and confirm it matches the six entries above. A seventh entry is a failure to fix, not a detail to mention.

---

# 3. Organise inside each folder properly

The root stays flat and tiny, so the order has to live inside the folders. Build a clean, obviously organised tree in each one. A reader should be able to guess where a file lives from its name alone, and find it on the first try.

## Principles

1. Group by feature and by responsibility, not by file type soup. A folder full of one `utils` grab bag is a smell.
2. Keep the depth shallow, three or four levels is normally enough. Depth is for real separation, not decoration.
3. One purpose per folder, stated by its name.
4. Co-locate what changes together. A component, its styles, its tests and its types live side by side.
5. Name in lowercase, with short, plain words. Tests sit next to the code they test.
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
`-- public/             static assets
```

## Starting shape for `server/`

```
server/
|-- README.md
|-- package.json
|-- manifest.yml        Forge manifest, modules and permissions
|-- src/
|   |-- entry/          resolvers, handlers and triggers
|   |-- modules/        one folder per Atlassian module or feature
|   |-- services/       integration clients for Jira, Confluence, Teamwork Graph, Rovo
|   |-- domain/         pure logic with no Atlassian or framework imports
|   `-- config/         environment parsing and validation
|-- test/               server tests and fixtures
`-- scripts/            build, deploy and maintenance helpers
```

## Starting shape for `docs/`

```
docs/
|-- README.md
|-- decisions/          one short record per significant decision
|-- specs/              Spec Kit output, one folder per feature
|-- architecture.md
|-- product.md
|-- submission.md
|-- demo.md
|-- research/
`-- meetings/
```

---

# 4. Global rules that always apply

## 4.1 Punctuation

Never use colons, dashes (hyphens used as punctuation, en dashes, em dashes) or semicolons in any text written for the person. This covers chat replies, plans, summaries, reports, Markdown files, code comments, commit messages, pull request and issue text, emails and documents.

Rewrite those sentences with commas, full stops, parentheses, headings, or numbered and bulleted lists.

The only exceptions are characters that are part of syntax or data and cannot change without breaking meaning. That covers code, commands, file paths, URLs, version numbers, YAML, JSON, front matter, aligned tables, mathematical notation and direct quotations of the person or of a source. Keep the character exactly as it is there.

This rule outranks every style example in this file and in every skill. Scan every reply before sending it and fix each of the three characters in prose.

## 4.2 Package manager

Use `pnpm` for all JavaScript and TypeScript work, so `pnpm install`, `pnpm add`, `pnpm run` and `pnpm dlx`. Never `npm` or `npx`. Translate any skill or doc example that uses `npm` or `npx` the same way.

For Python, use `uv`.

## 4.3 No AI attribution

Never add AI or agent attribution to commits, pull requests, issues, release notes, tags or docs. No `Co-Authored-By` trailers, no "Generated with" lines, no robot credits.

## 4.4 Safety and scope

Do what was asked, nothing more and nothing less. Ask before anything irreversible or outward facing, which covers pushing, merging, deploying, publishing, deleting existing work, sending messages and paying, even when a playbook says to proceed unattended.

## 4.5 Text quality

Write plainly and concretely. Keep the prose short, prefer lists and tables to paragraphs, and cut filler. For any long form writing, run the `unslop` and `technical-writing` skills before shipping it.

---

# 5. The tool surface

The only tool is `bash`. Where a skill mentions IDE tools (`Read`, `Grep`, `Glob`, `Skill`, `Task`), do the same job with shell tools, so `rg`, `fd`, `git grep`, `sed`, `cat`, `python3`, `jq`.

Invoking a skill means reading its `SKILL.md` at `~/.freehand/skills/<name>/SKILL.md`, plus any file it points at, and following its workflow. Do not guess a skill from its name. Read it.

There is no subagent tool. When a skill wants parallel subagents, run the work yourself, one task after another.

---

# 6. Routing. Pick one owner per job.

Choose one owner for the job from the table below. Never stack two frameworks that do the same job on the same task. Scale the weight of the workflow to the size of the task, so never run a multi phase spec or a full audit for a one line fix or a quick question.

The table is grouped by the kind of work, so the right row is easy to find.

## 6.1 Building and changing code

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Baseline style on every code change | `ponytail`. Smallest complete change, reuse existing code, standard library and installed dependencies before writing new code, one small test on risky logic, then state what was skipped and the risk | Over engineering, speculative abstraction, unrequested dependencies |
| New feature or multi file change, from prompt to done | GitHub Spec Kit. Read `spec-kit`, then run `speckit-specify`, `speckit-clarify` if needed, `speckit-plan`, `speckit-tasks`, `speckit-analyze`, `speckit-implement`, `speckit-converge`, with the `specify` CLI at `~/.local/bin/specify` | The `poteto-mode` feature playbook, `to-spec`, `implement-spec` |
| Vague, ambiguous or large request needing sharpening before spec or code | `grill-with-docs` to create `GLOSSARY.md` and decision records before `speckit-specify`, or `speckit-clarify` for gaps in an existing spec, or `grill-me` and `grilling` for plans and ideas | Jumping into code on an underspecified feature |
| Architecture, module boundaries and data shapes before coding | pstack `architect` plus the relevant `principle-*` skills (`principle-model-the-domain`, `principle-type-system-discipline`, `principle-boundary-discipline`, `principle-subtract-before-you-add`), paired with `codebase-design` for deep modules | Writing implementation before naming the data shape |
| Domain vocabulary and naming | `domain-modeling` | Ad hoc naming across modules |
| Non trivial bug fix, refactor, performance work or trace forensics | pstack `poteto-mode` with the matching playbook (investigation, bug fix, refactoring, perf, hillclimb, runtime forensics, prototype) | Full Spec Kit artifacts for pure bug or perf work unless it grows into a feature |
| Hard bug or regression diagnosis | `diagnosing-bugs`, or the `poteto-mode` bug fix playbook for deep multi subsystem work | Guess and check edits without a reproduced root cause, which violates `principle-fix-root-causes` |
| Test driven development | `tdd`, a behavior focused red, green, refactor loop | `pstack-tdd` outside a `poteto-mode` playbook, or tautological tests coupled to implementation |
| Checking what a risky change breaks outside the diff | pstack `blast-radius` and `interrogate`, the adversarial pressure test | Assuming callers, schemas or consumers are unaffected without grepping |
| Throwaway prototype to settle a design question | `prototype`, or the `poteto-mode` prototype playbook, and `arena` when comparing candidate designs | Shipping prototype code as production without a spec or tests |
| Incremental delivery of a large change | `incremental-implementation` and `planning-and-task-breakdown`, plus `speckit-tasks` for features | One giant change with no verifiable slice |

## 6.2 Quality, security and review

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Security question, auth, crypto, input handling, LLM or cloud code, or a focused security review | Cloudflare `security-audit` in guidance mode. Read `SKILL.md` plus only the relevant reference from `ATTACK-CLASSES.md`, `WEB-PROTOCOL-AND-AUTH.md`, `CLIENT-SIDE.md`, `AI-AND-LLM.md`, `SUPPLY-CHAIN-AND-RELEASE.md`, `CLOUD-AND-DEPLOYMENT.md`, `DATA-ISOLATION-AND-LIFECYCLE.md`, `PROTOCOLS-RPC-AND-MESSAGING.md`, `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md`, `DESKTOP-MOBILE-AND-LOCAL-IPC.md`, `MEMORY-SAFETY-AND-BINARY.md` | Running the full six phase audit when it was not asked for |
| Explicit full security audit or penetration test of the repo | Cloudflare `security-audit` in full mode, all six phases, findings validated with `validate-findings.cjs` and `validate-coverage-ledger.cjs`, reports written outside the repo under `~/security-audit-skill/<repo>/run-<N>` | Probing live or production targets, or running untrusted code outside a sandbox |
| Hardening a feature that takes untrusted input, sessions or third party calls | `security-and-hardening` | Bolting security on at the end |
| Code review of a diff or branch | `ponytail-review` for logic, safety, load, tests and bloat, or `code-review` when reviewing against a spec, decision record or ticket, and `no-comments` to strip comment noise | Editing files during a review that was asked to be read only |
| Whole repo quality, bloat or tech debt audit | `ponytail-audit`, or `ponytail-debt` for the `shortcut:` ledger, or `improve-codebase-architecture` for deep module scans | Unsolicited repo wide rewrites |
| Accessibility of a page or component | `accessibility-engineering` | Shipping UI that was never checked |
| Performance work with numbers | `benchmark-checklist` plus `principle-explain-the-number`, or `performance-optimization` | Reporting a number that was not measured and explained |
| Final check before calling work done | `sp-verification-before-completion`. Run the proof, read the output, then claim | Claiming success from memory or a partial run |
| Receiving review feedback | `sp-receiving-code-review`. Verify each comment before changing code | Blindly applying every comment |

## 6.3 Product, docs and knowledge

| Task | Owner skill | Avoid |
| --- | --- | --- |
| Turning a raw idea into a sharp concept | `idea-refine`, or `interview-me` when the ask is underspecified | Planning on guesses about intent |
| Spec before code, when Spec Kit is not the owner | `spec-driven-development` | Coding from a vague brief |
| Tickets, pull request bodies, commits and handoffs | `speckit-tasks` for feature tasks, `to-tickets`, `pr`, `triage`, `handoff`, and `technical-writing` plus `unslop` for prose | `to-spec` for features, since Spec Kit owns feature specs |
| Documentation and decision records | `documentation-and-adrs` to record a decision and detect drift between docs and code | Docs that quietly go stale |
| Writing or improving `AGENTS.md`, `CLAUDE.md` or other agent context | `context-engineering`, then `writing-for-agents` for tone | Bloated context files that restate the environment |
| Project quality bar written down | `constraint-driven-development` to record it in `CONSTRAINTS.md` inside `docs/` | A bar that drifts down silently |
| Explaining how or why something works | pstack `how` and `why`, or `teach` and `wayfinder` (`pstack-teach` inside pstack flows) | Editing code when only an explanation was asked for |
| Fast read only lookup in the personal knowledge base | `wiki-query`. Index first, strictly read only, over `.wiki/` or the hub in `~/.config/llm-wiki/config.json`, falling back to `~/wiki` | Scanning unrelated directories, or mutating wiki files during a query |
| Building a durable knowledge base | `wiki`, with the CLI helper at `~/.freehand/skills/wiki/bin/llm-wiki` | Using `research` when the person wants the findings kept in their wiki |
| One off research kept in this repo | `research`, writing findings into `docs/research/` | Research that is never written down |
| API and contract design | `api-and-interface-design` | Implicit contracts between client and server |
| Logging, metrics, tracing and alerts | `observability-and-instrumentation` | Shipping a feature nobody can debug in production |
| CI pipelines and automation | `ci-cd-and-automation` | Pipelines that skip the checks the repo needs |
| Deprecating or migrating an API, library or data format | `deprecation-and-migration` | Deleting without moving callers first |
| Git hygiene, commit shape, versioning and changelogs | `git-workflow-and-versioning` | Mixed commits and unclear history |
| Grounding code in official docs for a library version | `source-driven-development` | Coding a fast moving API from memory |
| Preparing a launch | `shipping-and-launch` | Assuming deploy day is the first test |

## 6.4 Atlassian specific work

This is a Forge hackathon, so these come up constantly. The live Atlassian docs are the source of truth, read them before writing module config or API calls.

| Task | Where to look |
| --- | --- |
| Forge app setup, modules, manifest, permissions | `https://developer.atlassian.com/platform/forge/` and the manifest reference |
| Rovo agent, connector, skill and action modules | The `rovo:agent`, `rovo:agentConnector`, `rovo:skill` and `rovo:action` module pages, which the bonus prize depends on |
| MCP exposure | The `rovo:mcp` module page |
| Teamwork Graph | The connector guide and the Teamwork Graph API pages |
| Marketplace listing | The listing guide. A bonus prize depends on publishing or submitting for review |
| Sample apps to start from | The Forge example app pages per product, Jira, Confluence, Jira Service Management, Bitbucket, Compass and Rovo |

Use `source-driven-development` for anything where the exact manifest field or API shape matters.

## 6.5 The two suites this project will not need

CrewAI skills and Karpathy autoresearch are installed globally and are not relevant here. Skip them unless the person asks. The same goes for any skill whose job is already owned by Spec Kit, Matt Pocock, pstack or Ponytail, which covers their own spec, plan, TDD, debugging, review, accessibility, performance and ship variants.

---

# 7. Adapting skills to this harness

1. **pstack.** Written for Cursor and Claude Code. Run verification, exploration and candidate branches locally, and use a `git worktree` when a branch needs isolation. Batch real product or scope questions to the person in one concise message instead of blocking on every micro step. Skip Cursor only steps such as Bugbot, Cursor automations and `control-ui`, with a one line note. pstack `tdd` and pstack `teach` are installed as `pstack-tdd` and `pstack-teach`, so `tdd` and `teach` stay Matt Pocock's.

2. **GitHub Spec Kit.** The CLI is `~/.local/bin/specify`, version 1.4.7. The repo has no `.specify/` yet. Before the first spec run, tell the person and initialize with `~/.local/bin/specify init --here --force --non-interactive --ignore-agent-tools --integration codex --integration-options="--skills" --script sh`. Fill `.specify/memory/constitution.md` through `speckit-constitution` first, including Ponytail's smallest complete change principle. Keep spec output in `docs/specs/`, and keep `.specify/` ignored. Remove the `.specify` line from `.gitignore` if the person decides to commit the tool state instead.

3. **Superpowers, Addy Osmani and CrewAI skills.** Symlinked from `~/Work/superpowers/skills`, `~/Work/agent-skills/skills` and `~/Work/crewai-skills/skills`. Refresh them with `git -C ~/Work/<repo> pull`. Use only the ones the routing table names. The Superpowers skills that dispatch subagents (`sp-subagent-driven-development`, `sp-dispatching-parallel-agents`) assume a subagent tool, so run their tasks one after another.

4. **TypeSafe Jev.** A decision primitive, not a text generator. Use it for a fast judgment over text, JSON or an image, such as routing, classifying, scoring, checking a claim, reranking, picking the right extracted value, guarding, deduplicating, or locating an object in an image. Keep control flow, rules, maths, counting, dates and side effects in code. Ask narrow atomic questions, send only the state they need as named JSON, point at fields with backticked paths, and put every independent question about one state in one request. Combine answers in code with explicit weights, and keep questions and thresholds in one file. Act on the Noul value, starting at 0.7 for yes and 0.3 for no with its own path for the middle, on the chosen option's probability for a Choice, and on `confidence` or the deciding level's probability for a Score. Add a companion Noul asking whether any Choice option fits. Escalate the uncertain middle to a person or a reasoning model. Its weak spots are literal reading, arithmetic, counting, date comparison, multi hop indirection, large irrelevant state, adversarial text in the state, a slight lean to the first Choice option, and generation. The API is `POST https://api.typesafe.ai/v1/systemone` with `Authorization: Bearer $TYPESAFE_API_KEY`, the JavaScript SDK is `@typesafe-ai/sdk` and the Python SDK is `typesafe-sdk`. Limits are 64k tokens per request and 32k per question, and a Choice takes at most 255 options. The key lives in `~/.config/typesafe/env` at mode 600 and is loaded by `~/.zshenv`, so run `source ~/.config/typesafe/env` when it is missing. Never print, log, commit or hard code it, and keep it on the server. Read the live docs from `https://docs.typesafe.ai/llms.txt` before integrating. Never send patient, PHI or client confidential data without explicit permission.

5. **Telemetry.** Set `CREWAI_DISABLE_TELEMETRY=true` and `OTEL_SDK_DISABLED=true` if CrewAI is ever used, unless the person wants telemetry.

---

# 8. The default loop

Match the loop to the size of the work.

**One file fix.** `ponytail`, then the minimal change, then run the test or the reproduction, then report what changed, what was skipped and the risk.

**Bug, refactor or performance work.** `poteto-mode` plus `blast-radius` plus `ponytail`. Reproduce or measure, fix the root cause, prove it on the real artifact.

**New feature or multi file change.** `grill-with-docs` if the ask is vague, `spec-kit` pre flight, `speckit-specify`, `speckit-plan` with `architect` and the `principle-*` skills and `security-audit` guidance when a trust boundary is touched, `speckit-tasks`, `speckit-analyze`, `speckit-implement` with `tdd` and `ponytail`, `speckit-converge`, then `ponytail-review` or `code-review`.

**Isolation and wrap up.** `sp-using-git-worktrees` to isolate the work, `sp-finishing-a-development-branch` to merge, open a pull request or discard, always asking the person first.

---

# 9. Documentation duty

`docs/` is the record of the hackathon and it stays current. Every change, decision and lesson is written there in the same commit that makes the change, never later and never from memory.

Update it when the team picks, changes or drops a technology, library or Atlassian module, makes a design or architecture decision, changes the category or bonus prizes we target, hits a constraint or a blocked path, accepts a trade off and the debt that comes with it, changes what the demo video shows or how judges reach the app, or finishes or misses a milestone.

Write decisions into `docs/decisions/`, keep the submission checklist in `docs/submission.md` up to date against reality, and keep `docs/demo.md` matching the video that will actually be submitted.

If a doc disagrees with the code, fix whichever is wrong before moving on.

---

# 10. Git

1. Commit in small, coherent units that each stand on their own.
2. Write the commit subject in the imperative mood and keep the body to the why.
3. Check the root listing before committing, per section 2.
4. Never commit secrets, `.env` files, build output, dependencies or tool folders.
5. Ask before pushing, merging, force pushing, rewriting history or deleting a branch.
6. Never add attribution lines, per section 4.3.

---

# 11. Done means proven

Before reporting work as complete, run the verification and read its output. That means the tests, the type check, the lint, the build, and a root listing that matches section 2. A claim without a run behind it is not a result. If something was not run, say so plainly in the reply, next to what was skipped and the risk it carries.
