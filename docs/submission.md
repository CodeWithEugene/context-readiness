# Devpost submission tracker

Submitted on December 17, 2026 at https://devpost.com/software/context-readiness-for-jira. It can still be edited until the deadline, December 22, 2026 at 3pm EST.

Every field from the official Codegeist 2026 checklist, with status. Update this file as the submission is filled.

## Version 3 on December 17, after a review as a judge

A second pass tested the submission the way a judge would, and found problems that would have cost the entry. All are fixed and live.

| Found | Effect on a judge | Fix |
| --- | --- | --- |
| The submitted installation link no longer installed anything. An app submitted for Marketplace listing cannot be installed from a console link, and the listing is not public while in review | Nobody could install the app | A separate judge copy with its own app id and a working link, now on Devpost |
| The site id was a constant from our dev site | Every Teamwork Graph query missed on any other site | Read from the invocation context |
| Jira comment bodies were passed to the Rust core as objects | Any work item with a Jira comment and no graph comments failed to produce a brief | Flattened to text in a tested mapping layer |
| Jira link payloads carry no assignee | "Blocker has no owner" fired for owned blockers | One lookup for open blockers with unknown owners |
| The graph barely changed the answer | Nothing on screen came from the theme of the contest | Hidden blockers, goal state, owner teams and load, pull requests, deployments, and a graph mark on every evidence item |
| A work item with no gaps scored 75 | The score contradicted the verdict | 100 minus a fixed penalty per open gap |

New in the product. Accept a gap as a known risk with a reason, record a ship or hold decision on the work item, release readiness for a fix version, a one click sample release, the verdict on the collapsed panel of every work item, and three more agent tools.

Verified by hand on the dev site on December 17. Install from the public link, sample release on a software project and a service project, create task and reuse, accept risk, record decision, and the Rovo agent calling the work item and release tools. `pnpm run check` passes, 28 Rust tests and 14 JavaScript tests.

Both apps run the same commit in production. The Marketplace app is at 3.0.0 and the judge copy at 2.0.0.

MCP verified on the judge copy on December 18, through the Atlassian sign in server and the app endpoint. All six tools listed, and `getShipReadiness` for PLAT-33515 returned readiness 100, verdict ready, with Teamwork Graph evidence, in about 5 seconds.

The version 3 film is public at https://youtu.be/w2egH6rbx0s and on Devpost, with the new story and nine new gallery stills. The version 2 film is unlisted, not deleted.

## Second judge review on December 18

| Found | Fix |
| --- | --- |
| The Teamwork Graph started refusing the hierarchy kind filter with "In evaluation not implemented yet", so every brief lost its graph evidence | When the filter is refused the app asks for the hierarchy unfiltered and lets Jira supply the link kinds. Verified on PLAT-33515, 13 of 13 context items from the graph |
| The graph also returns "Permission checks are temporarily unavailable" now and then | One retry after 600 ms, and the panel says the graph did not answer instead of claiming nothing is linked |
| The Rovo starters named PLAT-12, which does not exist on a judge's site | Starters ask about "this work item" and "this project", and the actions fall back to the work item in the Rovo context. Verified, the agent answered for TD-2 without a key |
| Devpost's second link pointed at the Marketplace listing, which is not public while in review | It now points at the testing instructions, and the tagline names the hidden blocker and the decision |

Marketplace. Deleting the listing and listing again would cancel the review ticket and start the queue again, so the listing stays. Version 3.4.0, the current production build, was added to it on December 18 as a private version. It can only be made public once Atlassian approves the listing, ECOHELP-199119. The Marketplace bonus is not the one entered, so this does not affect judging.

## Version 4 on December 22

A third review asked what a judge would still doubt, and what the other release gates on the Marketplace already do.

| Found | Fix |
| --- | --- |
| The hidden blocker carried a grey tag, because that hop came from Jira after the graph refused the filter | The walk asks the graph unfiltered. Every evidence item on PLAT-33515 now comes from the graph, 7 of 7 |
| A score and a verdict is what other release gates do | The first move across the blocker chain, a path to ready with the score after each fix, and a ship decision that is watched after it is made |
| A release that was only partly checked could be called ready | It never is now, and the limit is 40 open work items instead of 20 |
| A cached brief could be shown to another person | The cache is per person |

Verified by hand on the judge copy, version 2.13.0, on December 22.

- Release page, PLAT and Checkout v2. Start here names PLAT-33517, outside the release, holding up 3 of 4. 2.5 seconds.
- Watched decision. Ship recorded, PLAT-33516 reopened, one comment by the app mentioning the decider after about 3 seconds. A second blocker reopened, a second comment that names both.
- Goal that is off track, linked through the Goals field. Shown as a gap with graph evidence.
- Rovo agent, asked what to fix first and whether the decision still holds. Correct on both.
- Atlassian MCP, seven tools listed, `getShipPlan` in 3.8 seconds, `getShipReadiness` in 3.0 seconds with `decisionHolds` false, and an unknown key returns `ISSUE_NOT_FOUND`.

Not verified on live data, because the demo site has no connected code host. Pull requests and deployments. They are covered by unit tests with hand written data only.

Both apps run this code. The Marketplace app is at 3.8.0 in production.

## Status legend

done, in progress, todo.

## Submission checklist

| Item | Status | Notes |
| --- | --- | --- |
| Built on Forge and integrates an Atlassian product or capability | done | Forge app, Jira plus Teamwork Graph, `rovo:agent`, `rovo:agent` actions, `rovo:mcp` |
| Demo video under 5 minutes, public on YouTube, shows the app working | done | Version 3 film, public at https://youtu.be/w2egH6rbx0s, 2 min 38 s, 4K, published December 18. The version 2 film, https://youtu.be/8RdTk81WyHY, is now unlisted. See `docs/demo.md` |
| Installation link works for judges | done | Judge copy, app `b589c992`, production 2.13.0, Sharing with anyone, Jira only. Installed from the link on the dev site on December 17 and the brief loaded. Link in the field below |
| App ID from the Developer Console | done | `b589c992-70f1-4b2c-889e-9d072a8dfa14`, the judge copy. The Marketplace app is `61c3dd5a-b12b-4190-acfe-33417410d752` |
| Description explains features and how it meets the tech requirement | done | Project story and technology answer on Devpost |
| Category selected with short explanation | done | Apps for Software Teams |
| Bonus prizes selected, with write up | done | Devpost allows one bonus prize per entry. Entered Best apps with Teamwork Graph integration, changed from MCP on December 17 once the graph drove the brief |
| Built on an existing app, explain changes | n/a | New app |
| Teammates accepted invitations | n/a | Submitted as an individual |
| Required fields including start date, AI tools question, survey, eligibility | done | Individual, Kenya, start date December 16, 2026, new project, AI tools disclosed, eligibility confirmed by the entrant |
| Marketplace listing or review ticket link | done | Submitted for approval on December 17 as Context Readiness for Jira. Listing https://marketplace.atlassian.com/apps/3299194203, review ticket https://ecosystem.atlassian.net/browse/ECOHELP-199119 |

## Demo video checklist

- Under 5 minutes, target around 3 minutes 30.
- Public on YouTube.
- Shows the real app working in Jira.
- Calls out Forge, the Teamwork Graph, the Rovo agent, the MCP tools and the Marketplace.
- No copyrighted music or third party marks.

## Testing instructions

See `docs/testing-instructions.md`, written for judges.

## Draft description

Context Readiness tells a release manager whether a Jira issue is ready to ship. It reads the goals, people, decisions, dependencies and comments connected to the issue from the Atlassian Teamwork Graph and Jira, then returns a Ship Readiness Brief with a confidence score, the evidence behind it, the gaps that block shipping, and one click actions to close each gap.

It runs on Atlassian Forge. The readiness rules and scoring are written in Rust, compiled to WebAssembly and run inside the Forge function, with no external hosting and no Forge LLM calls. The same brief is available three ways, in the Jira issue panel, through a Rovo agent that can be mentioned in Rovo Chat, and as Atlassian MCP tools that external agents can call. Gaps become linked Jira tasks idempotently.

Category, Apps for Software Teams. Bonus prize, Best apps with Teamwork Graph integration.

## How it meets the main technology requirement

The app is a Forge app. It is deployed on Forge, uses Forge modules `jira:issuePanel`, `jira:globalPage`, `rovo:agent`, `action` and `rovo:mcp`, and calls the Atlassian Teamwork Graph API and the Jira REST API through Forge. It integrates the Teamwork Graph and Rovo, and exposes tools through the Atlassian MCP server.


## Production installation link

This is the link in the Devpost installation field. It installs the judge copy of the app, app id `b589c992-70f1-4b2c-889e-9d072a8dfa14`, see `docs/decisions/0004-judge-copy.md`.

```text
https://developer.atlassian.com/console/install/b589c992-70f1-4b2c-889e-9d072a8dfa14?signature=AYABeA61ylYsU84WVy%2Bs2a8GAk4AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBWocLNyzi%2BgBZeJN8%2BxwEXQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLAWhbRVZBw1LOYjtgIBEIA7QIVVJuBkDPMDz98eK6JeLinTY6Wz2YEJeX37NMorWTW20BsMxL93oKyVQMMuQ0FRZQOg9ZMjHvUQljwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE4vakXFBvZgSteEInDwE0lAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMEz9RrSO%2Ba2NmGw97AgEQgDutjtCudJatibMk8%2FBVMg5CnIELkdxOOHzp2jXjksos5ZTTT2sFILZK4cJ6Bx6jCKttHfIWz1fcaO38igAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAUot0%2F0W7vxSqBOZIqu2rIEAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwa%2B8herXm1tsxIv20CARCAO%2FKqwKNEEdQlFN6fnjkWbnM8C1WwSZB8tzxzDPQqHNpetUfDSYCuBbtLIf6UfGQ9fEkznpyjmW7w8no5AgAAAAAMAAAQAAAAAAAAAAAAAAAAAPi65tVTcHN5Qn4t0kyNIk3%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJlEKk7r4nPjh9iZR%2F9Lo4deUrQw0ImGWCHQTWxh8M35bGH45nYZ3QO8qt6je3igPiAF9HLoY3c5R5WQ%2BXPNwtPbGU%3D&product=jira
```

## Demo film

The submitted film is described in `docs/demo.md` and published at https://youtu.be/w2egH6rbx0s. It is 2 minutes 9 seconds in 4K. The file is `~/Tools/OpenMontage/projects/context-readiness-demo/film/renders/Context-Readiness-Demo-4K.mp4`, and the pipeline that made it is in `docs/demo-film/`. The first cut, https://youtu.be/vPGPf5sI3MM, still carried the old name and was replaced.

## Marketplace and MCP status on December 16

Marketplace.

- The Developer Space Context Compass is now published, so the vendor profile exists on the Atlassian Marketplace. Vendor id 994542380.
- The Forge app listing is created. On `marketplace.atlassian.com/manage/apps/create` the "Upload app" dropdown has a "Forge app" option that reveals the context-readiness app selector. Listing chosen, vendor Context Compass, version 2.2.0, Jira Cloud compatibility, app key `com.codewitheugene.contextcompass`, app name Context Readiness, logo uploaded, tagline "Ship readiness briefs from the Teamwork Graph", summary 239 characters, categories Software development and Project management, keywords Release Management, Work item Tracking, Automation and Reporting, more details filled, personal data answered No.
- Marketplace app id `3299194203`, version `2002000`. The listing is a draft while the public transition wizard is unfinished. The wizard is stuck on the About app step, the Next button does not advance and no validation message appears. Continue the transition at `https://marketplace.atlassian.com/manage/apps/3299194203/versions/2002000/transition`, then take the listing or review ticket link into the Marketplace bonus URL field.
- `forge build` succeeds, build tag `b1bce8f1-e5f1-4041-9ec5-93af5d3be47a`.

MCP with Claude.

- Endpoint shape, `https://mcp.atlassian.com/forge/61c3dd5a-b12b-4190-acfe-33417410d752`.
- Before a client can list tools, an admin turns on each tool under Atlassian Administration, Apps, Sites, `one-atlas-dqzk`, Connected apps, Context Readiness, Tools. Done on December 16, see below.
- Client step, `claude mcp add --transport http context-readiness https://mcp.atlassian.com/forge/61c3dd5a-b12b-4190-acfe-33417410d752`, then `/mcp` and complete OAuth.

MCP verified end to end on December 16.

- The admin Tools toggle was enabled for both the Jira and the Confluence install of the app. External MCP exposure is per connection, so both were needed.
- Claude Code connected and listed three tools, `getShipReadiness_development`, `listContextGaps_development` and `createGapTask_development`. The names carry the environment suffix because the install under test is the development install.
- `getShipReadiness` for PLAT-33509 returned confidence 40, medium, `readyToShip false`, top gap `GOAL_UNLINKED`, two evidence items.
- `listContextGaps` returned the same gap with its evidence ids.
- `createGapTask` returned PLAT-33510 as an idempotent reuse after the fix below.

Idempotency fix found and shipped.

- The first MCP create made a second task, PLAT-33511, because the Forge key value store is partitioned per product installation, so the Jira panel and the MCP call saw different records.
- The fix computes the key from the issue key and gap code only, and tags every created task with a deterministic Jira label `cc-<hash>`.
- Creation now looks up that label first, so a retry from any surface, the panel, the Rovo agent or MCP, reuses the same task. Verified, the next create returned PLAT-33510 with `created false`.
- PLAT-33511 was the duplicate from the test that exposed the bug. On December 17 its `cc-c1cc409efad9` label was removed, so the label lookup can never match it, and it was moved to Done.

## Rename to Context Readiness on December 17

- The Marketplace naming check rejects any app name that contains Compass, because Compass is an Atlassian product. Context Compass for Jira was rejected too. This was the silent blocker on the About app step.
- The app is now Context Readiness, and the Marketplace listing is Context Readiness for Jira.
- The listing was submitted with license Commercial no charge, version not supported, our own `docs/terms.md` as customer terms, `docs/privacy.md` as the privacy statement and the README as documentation. Version 2.2.0 shows as public and the app is pending Atlassian approval, review ticket ECOHELP-199119.
- The repository is now public at https://github.com/CodeWithEugene/context-readiness. A gitleaks scan of all 26 commits found no secrets before it went public.
- In code, display names, crate names, the npm package name and GraphQL operation names changed. Manifest module keys such as `context-compass-agent` and `context-compass-mcp`, the `cc-` idempotency label and the Marketplace app key `com.codewitheugene.contextcompass` did not change, because existing installs, MCP tool names and created tasks depend on them.
- The Developer Space and vendor are still named Context Compass.

## Product changes made for the new film on December 17

- The issue panel shows the score as a large number with an Atlassian progress bar, drops the repeated heading, lists real evidence titles under Show evidence and quiets the footer.
- The issue panel and the Rovo agent use the Context Readiness logo as their icon, served from the `icons` resource.
- Bug fix. The open question rule read the last comment in the order the source returned them, and the Teamwork Graph does not return them by date, so an answered question could still count as open. The rule now takes the newest comment by its timestamp. A regression test covers it, and all 14 domain tests pass.

