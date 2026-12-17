# Context Readiness Feature Specification


**Created** 2026-12-16

**Status** Draft, ready for plan

**Input** Build Context Readiness, a Forge app for Codegeist 2026 (Apps for Software Teams). It turns Atlassian Teamwork Graph context into a Ship Readiness Brief for a Jira issue or version, exposes the same context through a Jira panel, a Rovo agent and Atlassian MCP tools, and is destined for the Marketplace. Target one grand prize and all four bonus prizes.

---

## 0. Amendment for version 3, December 17, 2026

This section records what changed after the first submission. Where it disagrees with a later section, this section wins. The reasons are in `docs/decisions/0004-judge-copy.md` and `docs/decisions/0005-readiness-score-and-graph-depth.md`.

### 0.1 Score and verdict

- The score is 100 minus a fixed penalty per open gap. Critical 30, high 20, medium 10, low 5. It never goes below 0.
- Verdict. Not ready when any critical gap is open or the score is under 50. Almost ready when any high gap is open or the score is under 80. Ready otherwise.
- A waived gap costs nothing and stays listed as an accepted risk.

### 0.2 Rules

| Code | Severity | Fires when | Source |
| --- | --- | --- | --- |
| `BLOCKED_BY_OPEN` | critical | A direct blocker is not done | Jira, graph |
| `HIDDEN_BLOCKER` | high | An open blocker of a direct blocker exists, one hop further out | Graph, Jira as fallback |
| `DEPENDENCY_UNOWNED` | medium | An open blocker has no assignee | Jira, graph |
| `CHILD_OPEN` | medium | Any child work item is not done, one gap with a count | Jira, graph |
| `NO_OWNER` | high | The work item has no assignee | Jira |
| `GOAL_UNLINKED` | low | No Atlassian goal is linked | Graph |
| `GOAL_OFF_TRACK` | medium | The newest update of a linked goal is off track, at risk, paused or cancelled | Graph |
| `DECISION_MISSING` | high | The label asks for a decision and no page or document is linked | Jira |
| `REVIEW_CHANGES_REQUESTED` | high | An open pull request has changes requested | Graph |
| `REVIEW_STALE` | medium | An open pull request has not moved for more than 7 days | Graph |
| `REVIEW_OPEN` | medium | A linked pull request is open or draft | Graph |
| `DEPLOY_FAILED` | critical | The newest linked deployment failed or was rolled back | Graph |
| `COMMENT_UNRESOLVED` | medium | The newest comment contains a question mark | Graph, Jira as fallback |
| `OVERDUE` | low | The due date has passed and the work is not done | Jira |
| `OWNER_OVERLOADED` | low | The owner has more than 10 open work items | Graph |
| `THIN_CONTEXT` | medium | Fewer than 3 of the 7 context signals were found | Both |

The seven context signals are owner, goal, dependencies, discussion, decision record, code and deploys, and team.

### 0.3 New flows

- **Flow G, accept a risk.** The user selects Accept risk on a gap and gives a reason. The app stores `{gapId, reason, by, at}` in the Jira issue property `context-readiness`. An empty reason is refused. Accepting the same gap again replaces the reason. Reopen removes it. A waiver for a gap that no longer exists has no effect.
- **Flow H, record the decision.** The user selects Record ship or Record hold. The app recomputes the brief, posts a comment with the score, open gaps, accepted risks and context counts, and stores the decision in the same property. The same decision by the same person at the same score and gap count is recorded once. A decision comment never counts as the reply to an open question.
- **Flow I, release readiness.** The user picks a project and a fix version. The app briefs up to 20 work items, four at a time, and rolls them up. The release score is the lowest work item score, and the release verdict is the worst one. An empty release is reported as empty, never as ready.
- **Flow J, sample release.** One click creates five work items in a chosen project. A rollout, a blocker, a blocker of the blocker, a done linked task and an unowned task, plus one question comment. They carry the label `context-readiness-sample`, and a second click returns the same work items.
- **Flow K, status at a glance.** The `jira:issueContext` module shows the verdict and score on the collapsed panel through `dynamicProperties`.

### 0.4 Atlassian surface

- Modules. `jira:issueContext`, `jira:issuePanel`, `jira:globalPage`, `rovo:agent`, six `action` modules, `rovo:mcp`.
- Scopes. `storage:app`, `read:jira-work`, `read:jira-user`, `write:jira-work`, and the graph scopes for issue, issue status, issue comment, user, team, goal, goal update, external pull request and external deployment. The Confluence page, Jira project and Jira version graph scopes were removed because nothing read them.
- The app installs in Jira only.
- Graph queries. `jiraWorkItemGoals`, `jiraWorkItemHierarchy` once per kind, `jiraWorkItemComments`, `jiraWorkItemLinkedExternalPullRequests`, `jiraWorkItemLinkedExternalDeployments`, `atlassianGoalUpdates`, `atlassianUserInTeams` and `atlassianUserAssignedJiraWorkItems`. Root fields are sent aliased in one document, and each field is retried alone if the document fails.
- The site id comes from the invocation context, never from configuration.

### 0.5 Tools

`getShipReadiness`, `getReleaseReadiness`, `listContextGaps`, `explainEvidence`, `createGapTask` and `recordShipDecision`. The first four read, the last two write and are safe to repeat. `getShipReadiness` keeps the `confidence` and `confidenceLabel` fields of version 2 beside the new `readiness` and `verdict`.

### 0.6 Concurrency answers

| Case | Answer | Proof |
| --- | --- | --- |
| Double click on any write | The panel runs one write at a time and disables the buttons | UI code, manual check |
| Create task retried or raced across surfaces | Deterministic Jira label looked up first, and a request marker in storage holds a second caller for 30 seconds | Verified on the dev site from the panel twice |
| Two people accept the same risk | Last write wins on one gap, and other gaps in the property are kept by read then write. A lost update on a different gap in the same second is possible and accepted, the user sees the gap still open and repeats it | Accepted risk, recorded here |
| Decision recorded twice | Same decision, person, score and gap count is recorded once | Verified through Rovo and the panel |
| Stale read between brief and decision | The decision recomputes the brief first, and the panel says when the brief has changed since the last decision | Code |
| Sample seeded twice | Label search first | Verified on two projects |

### 0.7 What is still not done

- Line coverage is not measured, and mutation testing has not been run.
- There are no automated end to end, load or accessibility tests. Those checks were done by hand on the dev site, see `test-plan.md` section 0.
- Pull request and deployment rules are covered by unit tests only, because the dev site has no connected code tool.

## 1. Summary and framing

A release manager or tech lead looks at a Jira issue or a version and asks one question. What am I missing before this ships?

The answer today is scattered across issue links, comments, Confluence decisions, goals, owners, past incidents and people's heads. The context exists in the Teamwork Graph, but nothing turns it into a decision.

Context Readiness answers with a **Ship Readiness Brief**. It pulls the connected context from the Teamwork Graph, lists the evidence that supports shipping, finds the gaps (a missing decision, an unowned dependency, an unlinked goal, a stale review, an unresolved blocker), turns every gap into a concrete next action, and gives a confidence signal that explains itself.

The same context is available on three surfaces that share one core. A Jira issue panel for the release manager. A Rovo agent you can mention or assign. Atlassian MCP tools for external agents such as Claude or Cursor.

Why now. Codegeist 2026's theme is Build with context, Ship with confidence. Atlassian launched the Teamwork Graph API, Rovo agents, Rovo skills and Atlassian MCP in the window the hackathon exists to showcase. Most teams will build a chat wrapper. A working app that consumes the graph, exposes it to agents and ships to the Marketplace stands out on Innovation, Impact and Technological Implementation at once.

## 2. Goals and non goals

### Goals

1. Produce a Ship Readiness Brief for a Jira issue in under five seconds from a warm function.
2. Explain every claim with evidence and a source reference to a real Atlassian object.
3. Turn gaps into working Jira actions that are idempotent.
4. Provide the same answer through a Jira UI, a Rovo agent and MCP tools backed by one core implementation.
5. Satisfy the manifest requirements for all four Codegeist 2026 bonus prizes honestly.
6. Install on a fresh judge site and deliver first value in under two minutes with a seeded demo scenario.
7. Degrade gracefully when the Teamwork Graph is unavailable or scopes are not granted, never showing a broken blank state.

### Non goals

1. No automatic real time sync or ingestion daemon in version one. A Teamwork Graph connector can come later.
2. No writes to the Teamwork Graph in version one. Reading the graph and writing to Jira is enough.
3. No Forge LLM dependency. Language comes from Rovo, logic stays deterministic.
4. No mobile app, no server side hosting of our own, no paid tier, no billing.
5. No support for Bitbucket or Compass data on the critical path. Optional evidence only.
6. No generic chat assistant. Every answer is scoped to a concrete issue or version and a readiness decision.

## 3. Users and jobs

| Actor | Job to be done | What they see |
| --- | --- | --- |
| Release manager, primary | Before shipping, know what is missing and who must act | The Ship Readiness Brief, gap list, confidence |
| Tech lead or engineer | Understand the context behind an issue without hunting | The evidence list with linked goals, decisions and people |
| Rovo user or agent | Ask in plain language, get an evidence backed answer and act on it | The Rovo agent and its actions |
| External agent through MCP, for example Claude or Cursor | Pull readiness context into another tool | MCP tools and a public SKILL.md |
| Site or organization admin | Install the app, grant graph scopes, control access | The admin onboarding page and the installation instructions |
| Judge, a special actor | Test the app on a fresh site and see its value fast | The demo seed action, the onboarding page, the testing instructions |

## 4. Flows end to end

### 4.1 Flow A, brief for a Jira issue (primary)

1. The user opens any Jira issue. The Context Readiness panel appears in the issue view sidebar.
2. The panel loads and shows the last brief if one exists, then a Refresh button.
3. On first run the panel calls the Forge function `getReadiness`.
4. The function resolves the issue context through the Teamwork Graph with a saved Cypher query. It looks for the issue, its linked work items, attached goals, relevant Confluence decisions, teams and people.
5. If the graph returns nothing because scopes are missing or consent was denied, it falls back to Jira issue links, labels, fix versions, project metadata and comments. The brief marks its freshness as partial and says what was unavailable.
6. The domain rules from the Rust core compute evidence, gaps and a confidence score.
7. The panel renders the brief. A header with the issue key and a confidence signal. Evidence cards each citing their source. A gap list, each gap expandable into the raw evidence and a suggested action.
8. The user leaves and returns, the stored brief is shown until the issue changes or they refresh.

### 4.2 Flow B, acting on a gap

1. Each gap has one primary action, for example Create follow up task, Assign owner, Link decision, Open evidence.
2. Create follow up task calls the Forge function `createGapTask`, which creates a Jira task in the same project, links it to the issue, and records an idempotency key so a second click returns the same task instead of creating another.
3. The gap becomes Resolved and the confidence updates on the next refresh.
4. Assign owner opens the Jira assignee picker filtered to people connected to the issue's context.
5. Link decision opens the linked Confluence page in a new tab, or opens a Jira link dialog if no decision exists.

### 4.3 Flow C, asking the Rovo agent

1. In Rovo Chat the user selects Context Readiness or mentions it, for example "is TD-12 ready to ship?".
2. The agent calls the `getShipReadiness` action with the issue key.
3. The action returns a compact structured summary. The agent answers in plain language, naming the top gaps and linking the issue.
4. "Create the tasks for those gaps" calls `createGapTask` for each confirmed gap, one by one.
5. If the user asks about an issue in another project without permission, the action returns a permission error and the agent says so.

### 4.4 Flow D, MCP tools in an external agent

1. An MCP compatible client is connected to the Atlassian MCP server for the site with Context Readiness installed.
2. The client lists tools. Context Readiness contributes `get_ship_readiness`, `list_context_gaps` and `create_gap_task`.
3. The user asks their own agent "what is blocking TD-12?" and the agent calls `get_ship_readiness` with the issue key.
4. The tool returns the same brief data as the panel, in a stable JSON schema, and the external agent answers.
5. The app exposes a public `SKILL.md` that tells third party agents how and when to use these tools.

### 4.5 Flow E, onboarding and admin consent

1. An admin installs the app. Jira opens a getting started page the first time.
2. The page checks what is available. Jira access, graph scopes granted, graph query result status.
3. If the organization admin has not granted the `read:graph:*` scopes, the page shows exactly which scopes are needed and a link to the admin consent page.
4. The page offers "Load a demo scenario" which creates or uses a small set of Jira issues and a Confluence decision page so a judge sees a full brief immediately.
5. The page shows the status of each capability, Graph, Rovo agent, MCP tools, as a checklist.

### 4.6 Flow F, version readiness (secondary)

1. The user opens the Context Readiness global page and picks a version or selects issue keys.
2. The app aggregates briefs for all issues in the version into one release view, sorted by the biggest gaps first.
3. The user can create tasks for all confirmed gaps in one batch, with idempotency per issue.

### 4.7 Branch and edge behaviours

- No issue selected, the panel shows a short explanation and the onboarding link.
- Issue has no linked context, the brief says what it checked, gives a low confidence and offers "seed context" suggestions.
- Graph returns partial data because a scope is missing, the brief degrades to the Jira fallback and marks itself partial.
- The user lacks permission to read a linked object, that object is omitted and counted as unknown, never shown as a gap.
- Rate limit from the graph or Jira, the function retries with backoff once, then returns a cached last brief with a freshness warning.
- Concurrent refresh from two tabs, the second request reuses the in flight promise or the stored brief, no duplicate writes.
- Re-clicking a gap action, the idempotency key returns the existing created issue.
- Cancel or navigate away, no partial state is persisted.
- Clock skew or a stale cached brief, freshness is computed from stored timestamps and shown.

## 5. Data

### 5.1 Key entities

| Entity | Meaning | Key attributes |
| --- | --- | --- |
| ReadinessBrief | The computed answer for one issue | issueKey, computedAt, confidence, freshness, evidence list, gap list, source status |
| Evidence | One fact supporting or weakening readiness | kind, title, summary, source object type, source id, url, weight |
| Gap | One reason the issue is not ready | code, severity, title, detail, suggested action, resolved flag, evidence refs |
| GapAction | A write the user requested for a gap | gapCode, actionType, idempotencyKey, resultRef, createdAt, status |
| ContextQuery | A persisted Teamwork Graph Cypher query used by the app | queryKey, purpose, required scopes, last result status |
| DemoScenario | A seeded set of objects to make a fresh site show value | scenarioId, created issue keys, created page ids, created at |

### 5.2 Where data lives

- Computed briefs are cached in Forge hosted storage per installation, keyed by issue key, with a computed timestamp. Cache is a derived cache only, never the source of truth.
- Gap actions are recorded in Forge hosted storage for idempotency, keyed by installation, issue key and gap code.
- No personal data beyond Atlassian identifiers. No external egress in version one.
- Graph reads happen at request time through the Teamwork Graph API. No graph data is copied outside Forge storage.

## 6. Atlassian surface

### 6.1 Products and products modules

| Item | Detail |
| --- | --- |
| Product | Jira, installed Jira only to keep the `rovo:mcp` option open |
| Forge UI module | `jira:issuePanel` for the sidebar panel, `jira:globalPage` or `jira:adminPage` for the onboarding and version view. Prefer UI Kit so it runs inside Jira with no external hosting |
| Agent module | `rovo:agent` with a prompt, conversation starters and actions |
| Action module | `action` entries that back both the agent and MCP, with `actionVerb` GET, CREATE and UPDATE as needed |
| MCP module | `rovo:mcp` exposing the actions as tools, at most one module per app |
| Skill module | Optional `rovo:skill` with a `SKILL.md` describing the tool workflow. If used, add `app.rovo` metadata and keep the skill name 55 characters or fewer |
| Remote agents | Optional later, `rovo:agentConnector` with a Rust A2A server, only after the Forge native app is submitted |

### 6.2 Scopes and permissions

- Teamwork Graph per object type scopes, for example `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:issue:jira`, and the exact set for goals, Confluence pages and work items discovered during the query spike. Every type in a traversal needs its scope, including intermediate types.
- Jira scopes needed to read issues and create linked tasks, and read the current user for permission checks. Keep the final list minimal and justify every scope in the submission.
- The organization admin grants graph scopes on install. Missing scopes return empty data without an error, so the app must detect empty results and show the consent state rather than pretending there are no gaps.

### 6.3 Teamwork Graph access shape

- Use a persisted Cypher query registered against the Forge app, then call it with the GraphQL `customQuery` field and the saved `queryKey`, exactly as the official tutorial shows.
- Backend calls use `api.asUser().requestTeamworkGraph(query, variables)` from `@forge/api`, so the graph respects the viewing user's permissions.
- The query builder at https://teamwork-graph.atlassian.com/query-builder is used to design and validate Cypher before saving.
- Curated queries are used instead of custom Cypher where one already covers the need.

### 6.4 Marketplace

- Submit a listing on the Atlassian Marketplace before the deadline, with the privacy and security tab completed.
- Provide a separate unlicensed copy under its own app ID for the judges' installation link, while the listing or review ticket link goes into the Marketplace bonus URL field.
- The listed app must contain the judged features.

## 7. Runtime architecture

- Forge functions in the Node runtime are the entry points, in `server/src/entry/`.
- The pure domain logic (readiness rules, gap detection, confidence scoring, evidence merging) is a Rust workspace in `server/crates/`, with `domain` free of IO. It is compiled to WebAssembly and called synchronously from the Forge function, so the app stays Forge native with no external hosting.
- The integration layer (Teamwork Graph client, Jira client) lives in TypeScript in `server/src/services/`, thin enough to swap in tests.
- The UI is a Forge UI Kit module for the Jira issue panel and the onboarding page. If UI Kit cannot express a state, a Custom UI resource is the fallback, but it must not require a server we host.
- Cache and idempotency records live in Forge hosted storage.
- No Forge LLM calls. Rovo supplies the conversation. All scoring is deterministic.
- No external egress in version one. Every network call goes to Atlassian APIs through Forge.

## 8. Contracts

### 8.1 Internal function contracts

| Function | Input | Output |
| --- | --- | --- |
| `getReadiness` | `{ issueKey }` | `ReadinessBrief` JSON, with `sourceStatus` describing graph, fallback and cache |
| `createGapTask` | `{ issueKey, gapCode, idempotencyKey }` | `{ issueKey, created: boolean, linkedIssueKey }` |
| `seedDemo` | `{ scenarioId }` | `{ issueKeys, pageIds, created }` |
| `getCapabilityStatus` | none | `{ graphScopes, consent, graphReachable, rovoEnabled }` |
| `getVersionReadiness` | `{ versionId or issueKeys }` | list of briefs and an aggregate |

All function outputs follow one JSON schema per entity, shared between backend and UI and generated from the Rust types where practical.

### 8.2 Rovo agent contract

- Agent key `context-compass-agent`, name Context Readiness.
- Actions are `getShipReadiness`, `listContextGaps`, `createGapTask` and `explainEvidence`.
- Action inputs validated. Issue keys are validated against Jira before any read or write.
- Errors return a stable error code the agent can explain, never a stack trace.

### 8.3 MCP tools

- Tool names, `get_ship_readiness`, `list_context_gaps`, `create_gap_task`.
- Each tool returns JSON with the same schemas as the panel.
- Read tools are safe on any permitted issue. Write tools require explicit user confirmation in the calling agent.
- Public `SKILL.md` documents when to call each tool, the parameters, and one worked example.

### 8.4 Error codes

| Code | Meaning |
| --- | --- |
| `ISSUE_NOT_FOUND` | The issue key does not exist or the user cannot see it |
| `PERMISSION_DENIED` | The user lacks permission for the issue or a linked object |
| `GRAPH_UNAVAILABLE` | Teamwork Graph returns an error or times out |
| `GRAPH_SCOPES_MISSING` | Graph returned empty, and capability check says scopes are not granted |
| `RATE_LIMITED` | Upstream is throttling, retry after backoff |
| `INVALID_ACTION` | Unknown gap code, action or issue key |
| `ALREADY_RESOLVED` | The gap is already resolved and no write is needed |

## 9. State and concurrency

### 9.1 State machine

- A gap is `open`, `resolved` or `ignored`.
- A brief is `fresh`, `stale` or `partial`.
- A gap action is `requested`, `succeeded` or `failed`.

### 9.2 Concurrency cases to handle and test

- Two tabs click Create task on the same gap at the same time. The idempotency key is derived deterministically from installation, issue key and gap code. The second write returns the first task.
- A refresh starts while a previous refresh is running. The function returns the stored brief or shares the in flight promise. Never writes twice.
- A graph query times out while the UI waits. The function falls back to the cached brief and marks it stale, with a retry hint.
- Jira issue changes while a brief is displayed. The next refresh compares an updated timestamp and recomputes.
- A gap action partially fails, for example the task is created but linking fails. The action records the created key, retries only the link, and is safe to repeat.
- A user loses permission between the query and the action. The action re-checks permission before writing and returns `PERMISSION_DENIED`.
- Web trigger or scheduled refresh, if added, processes the same issue twice. Processing is idempotent per issue and time bucket.
- Duplicate action invocations from the Rovo agent, since agents may retry. Same idempotency key path.

### 9.3 Persistence rules

- Cache writes use conditional writes with a version or overwrite guarded by a timestamp compare, never blind overwrite of a newer brief.
- Idempotency records are written before the Jira call with status `requested`, then updated to `succeeded` with the result. On retry, an existing `succeeded` record is returned directly.

## 10. Failure modes and recovery

| Failure | Detection | User sees | Recovery |
| --- | --- | --- | --- |
| Graph scope missing | Empty result plus capability check | A callout with the exact missing scopes and a link, plus a Jira fallback brief marked partial | Admin grants scopes, refresh |
| Graph timeout or 5xx | HTTP status or timeout | Cached brief with a stale badge, or a partial fallback | Retry with backoff once, then user refresh |
| Jira rate limit 429 | HTTP status | A short wait message | Retry after backoff, honour Retry-After |
| Issue not visible | Jira 404 or 403 | A clear "you cannot see this issue" message | None needed |
| Action fails to create issue | Jira error | A toast with the failure and a Retry button, gap unchanged | Retry is idempotent |
| Rust Wasm panic | Trap caught at the boundary | A generic failure with a request id, logged | Return fallback evidence list, no false confidence |
| Storage unavailable | Storage error | Brief computed live without caching | Continue without persistence |
| Invalid input from agent or MCP | Schema validation | A stable error code | Agent explains the error |

## 11. Security and privacy

- Trust boundaries. The user, the Forge function, the Teamwork Graph API, the Jira API, the Forge storage. Every call is made as the user with `asUser`, so permissions follow the user.
- Never use app system tokens to read data the user cannot see.
- No secrets in code. No API tokens in the app. Forge handles auth.
- Input validation on every issue key, gap code and idempotency key. Reject anything that does not match Jira's issue key pattern.
- No injection into Jira queries. Use the Jira REST API with structured parameters.
- Never log issue titles or content at info level. Log only keys, counts, durations and error codes.
- The public `SKILL.md` must contain no internal identifiers or secrets.
- Data classification, all data is customer data inside the tenant. No external egress in version one.
- Tenant isolation is Forge's, and the app must never cache across installations.
- The admin consent flow explains exactly which scopes are requested and why.

## 12. Performance budgets

| Metric | Budget |
| --- | --- |
| Cold `getReadiness` p50 | under 3 seconds |
| Warm `getReadiness` p50 | under 1 second |
| Warm `getReadiness` p95 | under 3 seconds |
| Panel first paint with a cached brief | under 500 ms |
| `createGapTask` p95 | under 2 seconds |
| Payload size of a brief | under 64 KB |
| Graph query complexity | bounded to 25 results per relationship, no unbounded traversal |
| Cache TTL | 15 minutes, or until the issue changes |

If the graph query exceeds the budget after tuning, limit result counts and cache more aggressively, and record the measured number in the plan.

## 13. Observability

- Structured `tracing` style logs with request id, installation id hashed, issue key, duration and outcome.
- Metrics worth tracking, briefs computed, graph fallback rate, gaps per brief by code, actions created, error codes by rate.
- Every error surfaced to the user carries a short request id that appears in logs.
- No PII in logs. No issue content in logs.
- A health view in the admin onboarding page showing graph reachability and last error.

## 14. UX states

- Loading. Skeleton cards with the issue key visible.
- Empty, no context found. A calm explanation, what was checked, the seed context button.
- Partial, some data unavailable. A visible "partial" chip and a short reason.
- Error. One line, a request id and a retry button.
- Permission denied. Plain language and what to ask an admin for.
- Success with no gaps. A confident brief with evidence, "Ready to ship" state.
- Success with gaps. Gap cards sorted by severity, each with one primary action.
- Read only viewer, actions hidden or disabled with a tooltip.
- Concurrent state, the button disabled while a write is in flight.
- Stale. A timestamp badge and refresh.
- Offline or slow. Progressive loading, cached data first.

## 15. Accessibility

- WCAG 2.2 AA.
- Keyboard reachable in logical order. The first tab stop is Refresh.
- The confidence signal has a text label, not colour alone.
- Status changes announced through a live region.
- Contrast at least 4.5 to 1 for normal text.
- Focus order preserved when the brief refreshes, focus not lost.
- Motion respected, no flashing, reduced motion honoured.
- Screen reader names for icon buttons.

## 16. Rollout

- Development environment first, then a staging install on the same dev site.
- The `rovo:agent`, `action` and `rovo:mcp` modules are in the manifest from the first deploy so the agent and MCP tests can start early.
- Feature flag style, the version readiness view (Flow F) is optional and can ship after the core brief.
- Rollback is a Forge version rollback, no data migration.
- The Marketplace listing is submitted early with the app's current state, then updated before the deadline.
- No breaking schema changes. Any brief schema change is additive with a version field.

## 17. Test plan

The detailed matrix is in `test-plan.md`. Summary.

- Unit tests on the Rust domain rules, every gap rule, confidence scoring, evidence merging.
- Property based tests on scoring invariants, confidence stays in range, more evidence never lowers confidence without a reason, ordering is deterministic.
- Contract tests for the brief JSON schema shared by panel, agent and MCP.
- Integration tests with a fake Teamwork Graph and fake Jira using `wiremock`.
- Concurrency tests for the idempotency path and double refresh.
- Accessibility checks on both UI modules.
- End to end on the dev site, installing the app and running the demo seed.
- Regression test for each bug found during implementation.

## 18. Acceptance criteria

Each criterion is testable without interpretation. Every one maps to at least one automated test in `test-plan.md`.

- **AC-01** The app installs on a fresh Jira site from the installation link and shows the Context Readiness issue panel on any issue.
- **AC-02** With a cached brief present, the panel renders it in under 500 ms and marks it fresh or stale correctly.
- **AC-03** `getReadiness` returns a brief with confidence, evidence and gaps for an issue with linked context in the Teamwork Graph.
- **AC-04** Every evidence item carries a source type, source id and URL, and every URL resolves to a real Atlassian object for the viewer.
- **AC-05** With graph scopes missing, the brief returns success, is marked partial, names the missing scopes and still includes Jira fallback evidence.
- **AC-06** With the graph unavailable, the function returns the cached brief marked stale, or a partial fallback, never a 500.
- **AC-07** A gap resolved by the user shows as resolved after refresh, and the confidence changes consistently.
- **AC-08** Clicking Create task twice on one gap creates exactly one Jira task, linked to the issue.
- **AC-09** Concurrent Create task calls from two tabs create exactly one Jira task.
- **AC-10** The Rovo agent answers "is KEY ready to ship" with the top gaps from the brief and can create the tasks.
- **AC-11** The MCP server lists `get_ship_readiness`, `list_context_gaps` and `create_gap_task`, and each returns the documented schema on a Jira only install.
- **AC-12** The onboarding page reports capability status for graph, consent, Rovo and MCP, and links to the admin consent page when needed.
- **AC-13** The demo seed action creates a scenario that produces a brief with at least three different gap codes on a fresh site.
- **AC-14** Invalid issue keys, unknown gap codes and unauthorized users are rejected with the documented error codes.
- **AC-15** No PII or issue content appears in logs at info level.
- **AC-16** All UI states in section 14 are present and keyboard reachable, and automated accessibility checks pass.
- **AC-17** The app makes no external egress and contains no Forge LLM call.
- **AC-18** The manifest includes `rovo:agent`, `action`, `rovo:mcp`, the Teamwork Graph scopes and, if used, `rovo:skill` with `app.rovo` metadata, and `forge lint` passes.
- **AC-19** Cold and warm `getReadiness` latencies meet the budgets in section 12 on the dev site.
- **AC-20** `docs/specs/001-context-readiness/` documents, README and testing instructions match the shipped behaviour.

## 19. Risks, assumptions and open questions

| Item | Type | Owner | Resolution |
| --- | --- | --- | --- |
| The exact Teamwork Graph object types and relationships available to a Forge app in December 2026 | Open question | team | Run a spike on the dev site with the query builder and inspect the curated query catalog before writing the persisted query |
| Persisted Cypher query registration flow and limits | Open question | team | Follow the persisted Cypher query docs and save the query during setup, not per request |
| Graph index lag after seeding demo data | Risk | team | Seed via Jira REST, then poll the graph for up to 60 seconds, fall back to fallback brief if not indexed in time |
| Admin consent friction in judging | Risk | team | Document the exact steps and show capability status clearly, fall back gracefully |
| Judge site has a different seeded dataset | Assumption | team | The demo seed action creates its own scenario, does not depend on the site's data |
| Jira only install for the MCP bonus avoids the known multi product bug | Assumption | team | Keep the app Jira only and document a Jira only test path |
| No dedicated hosting for a Rust A2A service in the judging window | Assumption | team | Ship Forge native with Rust compiled to Wasm, agentConnector only as a stretch |
| Rust Wasm build size limits inside Forge functions | Risk | team | Measure bundle size early, keep the domain crate small |
| Six day timeline | Risk | team | Ship the P1 and P2 stories first, P3 and P4 next, Flow F last, and stop adding scope |
| Whether a single submission can claim several bonus prizes at once | Open question | team | Claim all we are eligible for, one bonus per submission can win, no downside to multiple claims when real |
