# Testing instructions for judges

Context Readiness is a Forge app for Jira. It answers one question about a work item or a whole release, is it really ready to ship, from the goals, people, dependencies and conversations around the work in the Atlassian Teamwork Graph and Jira.

The whole test takes about six minutes and needs no data of your own. One click creates a sample release.

## Requirements

- A Jira Cloud site where you are an admin, with Rovo enabled. The free Codegeist development site meets this.
- Nothing else. The app installs in Jira only, has no external servers and makes no Forge LLM calls.

## 1. Install, about one minute

1. Open the installation link.

```text
https://developer.atlassian.com/console/install/b589c992-70f1-4b2c-889e-9d072a8dfa14?signature=AYABeA61ylYsU84WVy%2Bs2a8GAk4AAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBWocLNyzi%2BgBZeJN8%2BxwEXQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDLAWhbRVZBw1LOYjtgIBEIA7QIVVJuBkDPMDz98eK6JeLinTY6Wz2YEJeX37NMorWTW20BsMxL93oKyVQMMuQ0FRZQOg9ZMjHvUQljwAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgE4vakXFBvZgSteEInDwE0lAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMEz9RrSO%2Ba2NmGw97AgEQgDutjtCudJatibMk8%2FBVMg5CnIELkdxOOHzp2jXjksos5ZTTT2sFILZK4cJ6Bx6jCKttHfIWz1fcaO38igAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAUot0%2F0W7vxSqBOZIqu2rIEAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwa%2B8herXm1tsxIv20CARCAO%2FKqwKNEEdQlFN6fnjkWbnM8C1WwSZB8tzxzDPQqHNpetUfDSYCuBbtLIf6UfGQ9fEkznpyjmW7w8no5AgAAAAAMAAAQAAAAAAAAAAAAAAAAAPi65tVTcHN5Qn4t0kyNIk3%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJlEKk7r4nPjh9iZR%2F9Lo4deUrQw0ImGWCHQTWxh8M35bGH45nYZ3QO8qt6je3igPiAF9HLoY3c5R5WQ%2BXPNwtPbGU%3D&product=jira
```

2. Select **Get app**, pick your site and select **Install**. The app asks to read and create Jira work items, and to read work items, comments, users, teams, goals, goal updates, pull requests and deployments through the Teamwork Graph.

App id, `b589c992-70f1-4b2c-889e-9d072a8dfa14`.

## 2. Create the sample release, about one minute

1. In Jira, open **Apps** in the left sidebar and select **Context Readiness**.
2. Under **Release readiness**, pick any project in the Project field. A software project works best.
3. Under **New here? Try a sample release**, select **Create the sample release**.

Five work items appear, and the release above fills in. Expect a verdict of **Not ready**. What to look for.

- **Start here** names Rotate payment gateway credentials. It holds up three of the five work items, and no page in Jira says so.
- **Blocker chain** shows the order the work can be finished in.
- The table lists every work item, worst first.

Selecting the button again reuses the same five work items.

## 3. Read the brief on a work item, about two minutes

1. Select the first work item in the success message, Checkout v2 rollout.
2. In the details on the right of the work item, find **Context Readiness** under Apps. It already shows the verdict, for example Not ready 35. Select it to open the brief.

**Path to ready** at the top lists the fixes in order, with the score after each one. Below it, what you should see.

| Gap | Why it is there |
| --- | --- |
| A blocking work item is still open | Fix payment retry bug blocks the rollout |
| A hidden blocker sits two steps away | Rotate payment gateway credentials blocks the fix. It is not linked to the rollout at all, so it never shows on the work item page. The app finds it by walking one hop further through the Teamwork Graph |
| An open question has no reply | The newest comment is a question |
| No goal is linked to this work | Nothing ties the rollout to an Atlassian goal |

Depending on your project settings, you may also see **A blocker has no owner**.

Now try the actions.

1. **Evidence** on a gap shows the items behind it, each one a link.
2. **Create task** on the first gap creates a linked Jira task. Select it again and the same task is reused, never a duplicate.
3. **Accept risk** on a gap asks for a reason, then lifts its penalty. The gap moves to Accepted risks with your name and reason, and the score rises.
4. Reply to the question in the Jira comments, then select **Refresh brief**. The open question gap disappears.
5. Open the blocking work items and move them to Done, then refresh. The verdict climbs to Ready to ship.
6. **Record ship** or **Record hold** posts the decision as a Jira comment, with the score, the open gaps and the accepted risks, so the call can be audited later.

Now break the decision. This is the part no checklist does.

1. With **Record ship** done and the blockers in Done, open Fix payment retry bug and move it back to To Do.
2. Return to the rollout. The app has commented and mentioned you, because the ship decision no longer holds, and the brief says why. It took about three seconds on our site. Atlassian documents that events can take up to three minutes, so refresh if it is not there yet.
3. Do it again. The same problem is reported once, not on every change.

Under **Context**, seven signals show what the app looked for. Purple ones came from the Teamwork Graph. If your site has Atlassian Goals, link a goal to the work item and refresh. The goal appears as graph evidence, and a goal that is at risk or off track becomes a gap of its own.

## 4. Ask the Rovo agent, about one minute

1. Select **Ask Rovo**, open the agent picker and choose **Context Readiness**.
2. Ask, `What should we fix first on KEY-1, and does the ship decision still hold?` with the key of the sample rollout. The agent answers with the work item that holds up the most, and whether the decision still stands.
3. Ask, `Create a task for the hidden blocker`. The agent calls Create follow up task.
4. Ask, `Record a hold decision`. The agent calls Record ship decision and the comment appears on the work item.

## 5. Call the Atlassian MCP tools, optional

The app exposes seven tools through the Atlassian MCP server with the `rovo:mcp` module, `getShipReadiness`, `getReleaseReadiness`, `getShipPlan`, `listContextGaps`, `explainEvidence`, `createGapTask` and `recordShipDecision`.

1. External exposure is off by default on every site. Open Atlassian Administration, **Apps**, **Sites**, your site, **Connected apps**, **Context Readiness**, and turn the tools on.
2. Connect any MCP client to `https://mcp.atlassian.com/forge/b589c992-70f1-4b2c-889e-9d072a8dfa14`. In Claude Code that is one command.

```bash
claude mcp add --transport http context-readiness https://mcp.atlassian.com/forge/b589c992-70f1-4b2c-889e-9d072a8dfa14
```

3. Complete the Atlassian sign in, pick your site, then call `getShipReadiness` with `{"issueKey": "KEY-1"}`.

Open the app once in Jira before the first MCP call. An MCP call does not carry the site id, so the app reuses the one it saw last on your site, and without it the first answer rests on Jira data only.

The same tools are also available without any client. In Rovo Studio, create an agent and add the Context Readiness tools to it.

A ready made `SKILL.md` for third party agents is in the repository at `docs/skill/context-readiness/SKILL.md`.

## If something looks wrong

- **The brief says the Teamwork Graph has nothing indexed.** The brief still works from Jira data. The graph usually catches up within a minute of a work item being created, so select Refresh brief. Under **Check the context sources** on the app page, enter a work item key to see exactly what each source returned.
- **The app is not on the work item.** Reload the page once after installing.
- **The sample release button reports an error.** Pick a project where you can create work items.

## What the app does not do

- It makes no Forge LLM calls and no external network calls. Every request goes to Atlassian APIs through Forge, and it runs on Atlassian.
- It reads the Teamwork Graph and writes only to Jira, as the signed in user, so it never shows a person something they could not already see. The watch on a ship decision is the one thing that runs as the app. Its comment never names work in another project.
- It stores a 15 minute cache of the last brief for each person in Forge storage, and the list of watched decisions for 90 days. Accepted risks and decisions are stored on the Jira work item itself.
