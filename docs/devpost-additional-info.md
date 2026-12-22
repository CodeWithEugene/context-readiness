# Devpost additional info

The answers on the judges only form. The form and this file say the same thing.

<!-- testing -->

The whole test takes about six minutes and needs no data of your own. Full instructions are in the repository at docs/testing-instructions.md.

Requirements. A Jira Cloud site where you are an admin, with Rovo enabled, such as the free Codegeist development site. The app installs in Jira only.

1. Install. Open the installation link above, select Get app, pick your site, select Install.

2. Create the sample release. In Jira open Apps in the left sidebar, then Context Readiness. Pick any project, then select Create the sample release. The release shows Not ready, and Start here names Rotate payment gateway credentials. That is the one work item to fix first, and it holds up three of the five. Under it is the blocker chain in order.

3. Read the brief. Open Checkout v2 rollout. In the details on the right, under Apps, Context Readiness already shows the verdict. Select it. Path to ready lists the fixes in order with the score after each one. Then read the gaps. The hidden blocker sits two steps away and is not on this Jira page at all. Select Evidence. Items in purple came from the Teamwork Graph.

4. Act on a gap. Create task makes a linked Jira task, and a second click reuses it. Accept risk asks for a reason and lifts the penalty.

5. Ship it. Move the blockers to Done, reply to the open question, then select Refresh brief. The verdict climbs to Ready to ship. Select Record ship. The score and open gaps are posted on the work item, and the decision is now watched.

6. Break the decision. Move one blocker back to To Do. The app posts one comment on Checkout v2 rollout that mentions you and says why the decision no longer holds. It took about three seconds on our site. Atlassian documents that these events can take up to three minutes. Reload the page and the brief says the same.

7. Ask Rovo. Open Rovo Chat, pick the Context Readiness agent and ask, what should we fix first, and does the ship decision still hold. The agent can take a few minutes to appear after an install.

8. Optional, Atlassian MCP. The same seven tools are exposed at the MCP address printed on the app page. An admin turns them on under Atlassian Administration, Connected apps. The steps are in docs/testing-instructions.md.

<!-- technology -->

Context Readiness is built entirely on Atlassian Forge and integrates Jira, the Teamwork Graph and Rovo. It is eligible for Runs on Atlassian, with no external servers, no egress and no Forge LLM calls.

Forge modules. jira:issueContext with a dynamic status, so the verdict shows on every work item before it is opened. jira:issuePanel and jira:globalPage in UI Kit. rovo:agent with seven action modules. rovo:mcp exposing the same seven actions as Atlassian MCP tools. A Jira trigger that watches ship decisions.

Teamwork Graph. Every brief calls the Teamwork Graph API as the signed in user. It returns the linked goals and their latest state, the hierarchy, comments, pull requests and deployments of the work item, and the owner's teams and open work. The app then walks the blocker chain up to four steps through the graph. That walk is what names the one work item holding up a release, even when it is not in the release. Every evidence item says whether the graph supplied it. On our demo rollout that is all seven of seven items.

Jira. The app writes back as the user. Linked follow up tasks, accepted risks in a work item property, and ship or hold decisions as comments. After a ship decision, a trigger on work item changes checks it again as the app, and comments once if a new serious gap opens.

Rovo. The agent answers for one work item or a whole fix version, names what to fix first, says whether a decision still holds, creates follow up tasks and records decisions.

The readiness rules are Rust compiled to WebAssembly and run inside the Forge function. 17 rules, 42 Rust tests including property tests, and 32 JavaScript tests that cover duplicate events, races and failed writes.

<!-- track -->

Context Readiness is built for the moment a software team ships, and for the release manager who has to say ship or hold and own it. The answer is spread across linked work, comments, goals, pull requests and people, and what stops a release is often a blocker of a blocker that nobody in the meeting can see. The app follows that chain through the Teamwork Graph, names the one thing to fix first for a work item or a whole fix version, and shows the score after each fix. Then it does what a meeting cannot. It keeps watching the ship decision and tells the person who made it when it stops being true. That is release readiness for dev teams, which is the Apps for Software Teams brief.

<!-- experience -->

What worked well. UI Kit with Atlassian Design System components made the panel look native with very little code. Forge actions gave the Rovo agent the same logic with almost no extra work, and rovo:mcp exposed it to external agents in a few lines of manifest. Our Rust rules compiled to WebAssembly run well inside a Forge function. Work item triggers reached our function in about three seconds.

What we struggled with. The Teamwork Graph hierarchy field accepts a filter by kind in the schema and then answers "An operation is not implemented", so our graph evidence quietly fell back to Jira until we walked it unfiltered. The graph can only be called as a user, so an event handler, which has no user, cannot use it. Forge storage is partitioned per product installation, so the Jira install and the MCP path saw different idempotency records until we moved the key into a Jira label. External MCP tools must be enabled per connection by an admin, which took time to discover.

What we would improve. Graph access for the app itself inside triggers, schema notes for arguments that are not implemented yet, a documented order for graph results, a simple switch to share storage across one app's installations, and one guide that shows the full path from a Forge function to an MCP tool.
