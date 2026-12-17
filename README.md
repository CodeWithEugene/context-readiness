# Context Readiness

**Build with context. Ship with confidence.**

Context Readiness is our entry for [Codegeist 2026](https://codegeist2026.devpost.com/), Atlassian's annual hackathon. It is a Forge app that tells a release manager whether a Jira issue or a release is really ready to ship, by pulling the goals, decisions, people and outcomes connected to it from the Atlassian Teamwork Graph and turning every gap into a concrete action.

## What we are building

A tech lead or release manager opens a Jira issue or a version and asks one question. What am I missing before this ships?

Context Readiness answers with a Ship Readiness Brief.

- The evidence that matters, linked goals, prior decisions, dependent work, owners and comparable past outcomes, pulled from the Teamwork Graph.
- The gaps, a missing decision, an unowned dependency, an unlinked goal, a stale review, an unresolved blocker.
- The next action for each gap, create the task, assign the owner, link the decision, or ask the connected agent.
- A confidence signal that explains itself, so the release decision is defensible.

The same context is available three ways. A Jira panel for the release manager, a Rovo agent you can mention or assign, and Atlassian MCP tools that external agents such as Claude or Cursor can call.

Category, Apps for Software Teams. Bonus prize entered, Best app with Atlassian MCP, because Devpost allows one bonus prize per entry.

Why it can win, the app uses the 2026 theme literally, combines the Teamwork Graph with Rovo and MCP in one coherent product, and ships a demo story a judge can retell in one sentence. The competitive research and the reasoning are in [docs/research/10-strategy-and-recommendation.md](docs/research/10-strategy-and-recommendation.md).

## Status

Submitted to Codegeist 2026 on December 17, 2026.

- Devpost project, https://devpost.com/software/context-readiness-for-jira
- Demo video, https://youtu.be/8RdTk81WyHY
- Production version 2.5.0 on Forge, installable through the link in `docs/submission.md`
- Atlassian Marketplace listing, Context Readiness for Jira, pending Atlassian review
- Specification under `docs/specs/001-context-readiness/`, testing notes for judges in `docs/testing-instructions.md`

## The Codegeist 2026 challenge

Codegeist is Atlassian's annual hackathon, where developers build on Forge, Atlassian's serverless app development platform, and extend Atlassian products with custom apps and integrations.

The 2026 theme is context. AI can think, but knowing what to do takes context. The Teamwork Graph connects goals, work, people, decisions and outcomes like associative memory for an organization, so teams share an understanding of who is doing what, what has already been decided, and what needs to happen next.

The brief is to build an app on Forge that uses that context to help teams ship with confidence. That can mean surfacing the right knowledge at the right moment, connecting work across silos, or turning organizational data into a decision that moves work forward.

Challenge page, [https://codegeist2026.devpost.com/](https://codegeist2026.devpost.com/)

## Planned stack

- Rust is the primary language. The backend core is a Rust workspace in `server/crates/`, with a pure `domain` crate that is easy to test and fuzz. Heavy client logic compiles to WebAssembly in `client/wasm/`.
- TypeScript handles the Forge glue, because Forge functions run on the Node runtime and call the Rust core over HTTP with signed requests.
- `cargo` manages Rust, `pnpm` manages every JavaScript and TypeScript package.

The engineering standards, including the spec, test, lint and concurrency rules every feature must meet, are in `AGENTS.md`.

## Requirements

Every submission must satisfy all of the following.

1. Build the app on Atlassian's Forge platform.
2. Integrate with at least one Atlassian product or platform capability, such as Jira, Confluence, Jira Service Management, Bitbucket, the Teamwork Graph or Rovo.
3. Enter one of the three categories below.
4. Include the materials listed under the submission checklist.

Forge LLM usage is optional and is not required to enter or win. Forge LLMs are not enabled by default and are billed per call, so most AI use cases can be handled with Rovo instead.

## Categories

- **Apps for Software Teams.** Give dev teams the context to ship with confidence, for example smarter code reviews, deployment awareness, or issue triage that understands what matters.
- **Apps for Business Teams.** Give business teams the context to act decisively, so colleagues in marketing, sales, HR, finance, support or legal move faster with the right information in front of them.
- **Apps for Specialized Industries.** Give experts in healthcare, finance, manufacturing, automotive and other fields the context to do their best work, turning insider knowledge into solutions built for their world.

## Bonus prizes

Each bonus prize pays $1,500 to 6 projects.

- **Best Agents (Rovo and assignable agents).** A Forge app that includes the `rovo:agent` module, the `rovo:agentConnector` module, or reusable `rovo:skill` and `rovo:action` modules that other agents can invoke as tools.
- **Best app with Atlassian MCP.** A Forge app that exposes tools to agents through the Rovo MCP server with the `rovo:mcp` module. These can be paired with open source `SKILL.md` files that users add to third party agents.
- **Best apps with Teamwork Graph integration.** An app that connects data into the graph, consumes data from the Teamwork Graph API, or does both.
- **Best Marketplace published app.** An app published to the Atlassian Marketplace or submitted for listing, with a link to the listing or to the Marketplace review ticket.

## Prizes

| Place | Prize | Winners |
| --- | --- | --- |
| 1st | $15,000 cash, 2 tickets per team to Team 2027 (AMER, travel not included), Atlassian blog recognition, Atlassian Williams Racing swag | 3 |
| 2nd | $8,000 cash, winner announcement feature on the Atlassian blog | 3 |
| 3rd | $5,000 cash, winner announcement feature on the Atlassian blog | 3 |
| Bonus | $1,500 cash each | 6 per bonus category |
| Participation | Atlassian Developer Swag Pack, first come first served, max 4 per submission | 300 |

Total prize pool is $120,000 or more.

## Judging criteria

Each criterion carries 20 percent of the score.

| Criterion | What judges look for |
| --- | --- |
| Technological implementation | Does the app feel like a genuine, working, non trivial implementation when tested, rather than a shallow wrapper or a single hardcoded demo path |
| Design | Does the project deliver a complete, coherent product experience rather than a technical proof of concept |
| Potential impact | Does the project make a credible, specific case for solving a real problem for a real audience, and does the demonstrated solution actually address it |
| Innovation and idea | How creative and novel is the concept, and how does it differ from existing ideas |
| Presentation | Does the video show the project working end to end, does the pitch explain the problem, the audience and why it matters, and is it easy to follow |

## Submission checklist

- [ ] Access. An installation link plus instructions, so judges and the review team can test the app.
- [ ] Demo video. Under 5 minutes, covering the project and any bonus prize specifics, uploaded to YouTube and public.
- [ ] Category and bonus prizes. State which category and which bonus prizes we enter, with the supporting material each one needs.
- [ ] Explanation. Describe how the project meets the main technology requirement.
- [ ] Devpost form. Completed in full before the deadline.

## Key dates

- Submissions opened October 27, 2026.
- Submissions close December 22, 2026.
- Winners are announced after judging, and no winners have been announced yet.

## Repository layout

| Path | Contents |
| --- | --- |
| `client/` | Frontend code for the app UI. See [client/README.md](client/README.md). |
| `server/` | Backend, server side and Forge code. See [server/README.md](server/README.md). |
| `docs/` | All hackathon documentation, including decisions, architecture, submission status and demo notes. Kept up to date with every change. See [docs/README.md](docs/README.md). |

## Working on this repo

Agents and contributors must follow `AGENTS.md`. It holds the toolkit routing, the coding rules, and the frozen root structure rule, which allows only `client/`, `server/`, `docs/`, `.gitignore`, `README.md` and `AGENTS.md` at the root.

## Challenge resources

- [Official challenge page](https://codegeist2026.devpost.com/)
- [Resources and tooling page](https://codegeist2026.devpost.com/resources)
- [Getting started with Forge](https://developer.atlassian.com/platform/forge/getting-started/)
- [Forge tutorials and guides](https://developer.atlassian.com/platform/forge/tutorials-and-guides/)
- [Forge manifest reference](https://developer.atlassian.com/platform/forge/manifest-reference/)
- [Teamwork Graph, build a connector](https://developer.atlassian.com/platform/teamwork-graph/build-a-teamwork-graph-connector/)
- [Teamwork Graph API](https://developer.atlassian.com/platform/teamwork-graph/call-the-teamwork-graph-api/)
- [Atlassian developer community](https://community.developer.atlassian.com/), tag questions with `codegeist-2026`
