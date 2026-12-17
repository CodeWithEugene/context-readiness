# Devpost submission tracker

Submitted on December 17, 2026 at https://devpost.com/software/context-readiness-for-jira. It can still be edited until the deadline, December 22, 2026 at 3pm EST.

Every field from the official Codegeist 2026 checklist, with status. Update this file as the submission is filled.

## Status legend

done, in progress, todo.

## Submission checklist

| Item | Status | Notes |
| --- | --- | --- |
| Built on Forge and integrates an Atlassian product or capability | done | Forge app, Jira plus Teamwork Graph, `rovo:agent`, `rovo:agent` actions, `rovo:mcp` |
| Demo video under 5 minutes, public on YouTube, shows the app working | done | Public at https://youtu.be/8RdTk81WyHY, 2 min 9 s, 4K. A real demo of PLAT-33512 going from 0 to 60, see `docs/demo.md` |
| Installation link works for judges | done | Production 2.5.0 with the Context Readiness name, panel polish and logo icon, distribution set to Sharing with anyone, Jira install target. Link in the field below |
| App ID from the Developer Console | done | `61c3dd5a-b12b-4190-acfe-33417410d752` |
| Description explains features and how it meets the tech requirement | done | Project story and technology answer on Devpost |
| Category selected with short explanation | done | Apps for Software Teams |
| Bonus prizes selected, with write up | done | Devpost allows one bonus prize per entry. Entered Best app with Atlassian MCP |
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

Category, Apps for Software Teams. Bonus prizes, Best Agents, Best app with Atlassian MCP, Best apps with Teamwork Graph integration, Best Marketplace published app.

## How it meets the main technology requirement

The app is a Forge app. It is deployed on Forge, uses Forge modules `jira:issuePanel`, `jira:globalPage`, `rovo:agent`, `action` and `rovo:mcp`, and calls the Atlassian Teamwork Graph API and the Jira REST API through Forge. It integrates the Teamwork Graph and Rovo, and exposes tools through the Atlassian MCP server.


## Production installation link

Paste this into the Devpost installation link field. It points at the latest production deployment.

```text
https://developer.atlassian.com/console/install/61c3dd5a-b12b-4190-acfe-33417410d752?signature=AYABeIidXmxn5lu%2FCAR%2FhMD%2Bt3cAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB4YScHWunevFvjD4SqKlfwQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDBtV9472RSuYuXFg6gIBEIA7XcPQruhFl7%2BRCGzCYKsqBRxrjxghQM8EROaLpNinyqY8rgNICKvqhycgrUO2CYGOQoSlnV5xuUaczzwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFBQUej7v3bAgpWhqpVzM53AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMnDSP6G6gwB8oYiFNAgEQgDvybb2cLOvvzYa3o0LHrpFf%2FXclkeKjemEkXGKFnJa5KKr7jVyShbOnbGaniF58%2BX%2BlpUHi2%2B2pvIy47QAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAV1j8%2BwKQ6BWy4lSy5rUDcwAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzjSKP%2BgwiyL7xYCkgCARCAO7e2kGecYBTi1V%2FgCxf0I%2B%2Br5X%2BWnYscovUWIJjjr%2FU5NgDlieKNWmcmstq4nJXp0psYBZf8vadaBH0wAgAAAAAMAAAQAAAAAAAAAAAAAAAAAMparE2zL4vAOtP6HT2OfEb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLjKfZa3DAvN9bpsuu%2FQ%2F29cPwZUzHy9X%2FPeOuO%2BP%2FRfGZ69ZGcyN0MmXGQsYgXIsEHE0lyADRViJAaNuNiSnhJVxk%3D&product=jira

## Publishing actions still to do

- Submit the Marketplace listing and paste the listing or review ticket link into the Marketplace bonus prize URL field.
- Paste the YouTube link https://youtu.be/8RdTk81WyHY into the Devpost video field.


## Demo film

Path, `~/Tools/OpenMontage/projects/context-compass-demo/film/renders/Context-Compass-Demo.mp4`

- 2 minutes 20 seconds, 1920 by 1080, 30 fps, H.264 with AAC audio.
- Built with hygen scaffolding, HyperFrames, KittenTTS narration in Eugene's cloned voice, and MusicGen music, the same pipeline as the past dakika demo. The hygen generator and rebuild steps are in that folder's README.
- That folder's `README.md` has the rebuild steps.
- Published on YouTube as public at https://youtu.be/vPGPf5sI3MM on December 17. Paste the link into the Devpost video field.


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

