# Strategy and recommendation

This is the decision document. It works backwards from the prizes to what we must build and how we beat the field.

## Step 1, the money math, working backwards

There are 33 cash prizes.

- 9 grand prizes, 3 first at $15,000, 3 second at $8,000, 3 third at $5,000. One of each per category. Total $84,000.
- 24 bonus prizes at $1,500 each, 6 per bonus pool. Total $36,000.

A single submission can hold one grand prize and one bonus prize, so a single submission can yield at most $16,500. A bonus prize alone is 10 percent of a first place prize and far more probable, because there are 24 of them and they are awarded across narrow eligibility pools.

### Rough odds and expected value

These are estimates to make the trade offs explicit, not promises.

| Prize type | Winners | Likely qualifying pool | Rough base odds if the app is eligible | Expected value |
| --- | --- | --- | --- | --- |
| First place in one category | 1 of 3 | 150 to 400 submissions per category | around 1 percent or less, a standout app may reach 5 percent | $750 to $1,500 on a very strong app |
| Second place | 1 of 3 per category | same | similar | $400 to $800 |
| Third place | 1 of 3 per category | same | similar | $250 to $500 |
| Any single bonus pool | 6 | 20 to 80 qualifying apps | 8 to 30 percent if eligible | $120 to $450 per pool |
| All four bonus pools as one app | 6 x 4 | same | 25 to 60 percent of at least one bonus | $400 to $900 |
| Participation swag | 300 | first come | high if we submit early | swag packs |

The conclusion is blunt. Bonus eligibility is the highest expected value per hour we can buy, and a grand prize is a lottery ticket we should still buy on the same app. Optimize for both in one flagship.

### The stacking move

One app, one coherent story, but an eligibility footprint that touches all four bonus pools.

1. `rovo:agent` plus reusable `action` modules, and optionally `rovo:skill`, for the Agents bonus.
2. `rovo:mcp` exposing the same actions as MCP tools, for the MCP bonus.
3. The Teamwork Graph API queried through Cypher plus GraphQL, and optionally a connector that ingests data into the graph, for the Teamwork Graph bonus.
4. A Marketplace listing submitted early, plus a separate unlicensed copy for the judges' install link, for the Marketplace bonus.

One submission can only win one bonus, but it can be drawn from four pools. The chance of at least one $1,500 win is roughly four times the chance of one pool, and the same app still competes for a grand prize.

## Step 2, the flagship concept

### Recommended, Context Readiness, working name

**One line.** Context Readiness tells a release manager, before they ship, whether a Jira issue or release is really ready, by pulling the goals, decisions, people and outcomes connected to it from the Teamwork Graph and turning the gaps into actions.

**Persona.** A tech lead or release manager in a 20 to 500 person engineering org that uses Jira and Confluence. Their pain, before every release they spend hours assembling context from issues, docs, decisions and DMs, and still miss the one decision or blocking dependency that should have stopped the release.

**What the app does.**

1. Pick a Jira issue or a version.
2. The app queries the Teamwork Graph API with Cypher plus GraphQL to find linked goals, related work items, the people connected to them, decisions recorded in Confluence, and comparable past outcomes.
3. It produces a **Ship Readiness Brief**. A short evidence list, a gap list (missing decision, unowned dependency, unlinked goal, stale review, unresolved blocker), and a confidence signal that explains itself.
4. Each gap becomes a concrete action, for example create a task, assign an owner, ask the linked agent, or link the missing decision.
5. The same context is available three ways. A Jira panel UI, a Rovo agent you can @mention or assign, and MCP tools exposed to external agents such as Claude or Cursor through the Atlassian MCP server.

**Why this wins the rubric.**

| Criterion | Why Context Readiness scores |
| --- | --- |
| Technological Implementation | Real graph queries, writes back to Jira, three surfaces over one core, handles empty and permission cases, idempotent writes |
| Design | One primary flow, a clear brief screen, a gap list with actions, a seeded demo site so the judge sees value in one click |
| Potential Impact | Release managers lose hours per release to context gathering. The brief turns that into minutes and catches missed decisions before shipping |
| Innovation | Almost nobody will pair Teamwork Graph consumer with an assignable agent and MCP in one app. The brief format is new and memorable |
| Presentation | The demo tells a story, "we caught the decision that would have blocked the release". It is easy to retell in one sentence |

**The story fits the theme literally.** Build with context, Ship with confidence. It uses the graph for the context, the agent for the conversation, MCP for the escape hatch to other agents, and the Marketplace for the path to real customers.

### Runner up concepts

| Concept | Category fit | Bonus fit | Why not first |
| --- | --- | --- | --- |
| Decision Memory, a searchable "why did we decide this" agent over Confluence and Jira decisions | Business Teams or Software Teams | Agents, MCP, Teamwork Graph, Marketplace | Overlaps Context Readiness but less tied to a decision that moves work forward. Could be a second submission if time exists |
| Release Guard for regulated teams, evidence pack for healthcare or finance change approvals | Specialized Industries | Teamwork Graph, Agents, MCP, Marketplace | Strong category differentiation, higher domain risk, harder to make credible in six days |
| Backlog Signal, priorities computed from the graph and outcomes | Software Teams | Agents, MCP, Teamwork Graph, Marketplace | Crowded field, AI Backlog for Jira already won 2025 |

**Recommendation.** Build Context Readiness in Apps for Software Teams, with a deliberate second look at Specialized Industries if the demo and story turn out to be stronger there. Keep Decision Memory as the one possible second submission if Context Readiness is submitted by December 20 with time left.

## Step 3, how we beat the field

What competitors will do, and our surgical counter.

| Competitor behaviour | How we beat it |
| --- | --- |
| Build a generic Rovo chat wrapper over Confluence | We ship a decision the user can make, with evidence and actions, not a chat box |
| Enter one bonus pool | Our app is eligible for four bonus pools, and we document each claim explicitly in the submission and the video |
| Demo with fixtures and hope | Real Forge app on a judge's site, seeded by one click, a scripted demo scenario that works on any fresh site |
| Use LLM calls that cost the judge money or hit a cap | Core logic is deterministic. The Rovo agent supplies the language. No Forge LLM dependency, so no budget surprise |
| Hit the Jira plus Confluence MCP bug | Install Jira only for the MCP path and say so in the instructions, with a documented Jira only test path |
| Ignore admin consent and scopes | Testing instructions list scopes and consent first, with a screenshot of the exact consent screen |
| Leave the Marketplace bonus to the last hour | Start the Marketplace listing early, keep the separate unlicensed judge copy ready, put the review ticket link in the bonus URL field |
| Ship a rushed 9 minute video | A scripted 3 minute 30 video, hook in the first 15 seconds, every bonus named out loud |
| Submit at 11:58 am Pacific | Submit the first complete version by December 21 at the latest, to lock the participation swag and leave buffer |

## Step 4, architecture for the six days

The project standards in `AGENTS.md` say Rust is the primary language where we own the runtime, and Forge is the platform of record. The six day clock changes what "smart" means.

**Path A, Forge native, default and safest.** All modules (`rovo:agent`, `action`, `rovo:mcp`, `teamwork-graph` queries) are Forge functions in Node. A Rust crate holds the pure domain logic, compiled to WebAssembly so it runs inside the Forge function and in the client if needed. No external hosting, no egress, judges can install and use it without anything we operate.

**Path B, Forge Remote plus Rust A2A agent, only if time allows.** A Rust service hosted on a public HTTPS endpoint implements the Agent2Agent protocol and registers through `rovo:agentConnector`, so the agent is assignable to Jira work items. This is the most exciting version of the Agents bonus and the strongest Rust story, but it adds hosting, auth, uptime and a failure surface during January judging. Add it only after Path A is submitted and only if there is a reliable place to host it for free for the judging window.

Recommendation. Ship Path A. Add Path B only as a stretch after submission, never as a dependency of the submitted app.

## Step 5, the plan to December 22

### December 16, today

- Lock the concept and write `docs/specs/001-context-readiness/spec.md` through the Spec Kit flow.
- Get the Atlassian API token and run `forge login`. Provision the dev site with `forge site provision`. This is a human step and is the critical path.
- Scaffold the Forge app under `server/` with the `rovo:agent`, `action` and `rovo:mcp` modules. Deploy a hello path to the dev site.

### December 17

- Teamwork Graph API query. Scopes. Test the Cypher query and the GraphQL fetch on the dev site.
- Domain crate with the readiness rules and gap detection.
- The Jira issue panel or global page for the brief.

### December 18

- Rovo agent and its actions working in Jira.
- MCP tools listed and callable in a Jira only install.
- Seed data button and a demo scenario that works on a fresh site.

### December 19

- Start the Marketplace listing submission. Capture the review ticket link.
- Record and edit the demo video, upload to YouTube as public.
- Rough-cut the Devpost description and testing instructions.

### December 20

- Create the separate unlicensed app copy and its installation link.
- Test the whole flow as a stranger would, on a fresh dev site. Fix install friction.
- Finalize the submission form.

### December 21

- Submit. Early enough to lock the participation swag and to discover any missing field.
- If everything is green, consider a second distinct submission only with leftover capacity.

### December 22

- 12:00 pm Pacific is the lock. Do not edit the submission. Only act if Atlassian and Devpost permit it.

## Step 6, ownership of the biggest risks

| Risk | Owner | Mitigation |
| --- | --- | --- |
| Atlassian login and dev site not provisioned in time | human | Do it first thing on December 16, nothing else can be tested without it |
| Teamwork Graph admin consent blocks the judge | team | Write the consent step first in the instructions, test it as a non admin, and degrade gracefully to project data if consent is refused |
| MCP bug for multi product installs | team | Jira only install and documented Jira only test path |
| Marketplace review ticket not ready | team | Submit the listing on day one with a minimal compliant app, update it before the deadline |
| Forge LLM cost or rate limit | team | No Forge LLM dependency. Rovo handles the language layer |
| Time | human | Ship Path A only. Reject scope every day |
| Eligibility of a team member or payout country | human | Check the rules exclusions list now |
| Video quality | team | Script first, record in one take per section, edit, upload by December 19 |

## The bottom line

Maximize expected money by maximizing eligibility surface and execution quality in one app. Context Readiness in Apps for Software Teams, running on Forge, consuming the Teamwork Graph, shipped as a Rovo agent and an MCP tool set, submitted to the Marketplace, with a plug and play demo and a three and a half minute video. One submission, four bonus pools, and a genuine shot at first place in the least crowded part of the Software Teams field, which is context and release readiness rather than another triage bot.
