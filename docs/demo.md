# Demo video script and storyboard

Target length 3 minutes 30, hard limit 5 minutes. Public on YouTube. Record the real app on the dev site.

## 0:00 to 0:20, the hook

On camera or voice over. A release manager is about to ship. They ask, is this really ready? Today they spend hours piecing together issues, docs, decisions and DMs, and still miss the one blocked dependency or the decision nobody made.

## 0:20 to 0:50, the promise

Context Readiness answers that question in seconds from the Teamwork Graph. Show one sentence on screen. Build with context, ship with confidence.

## 0:50 to 2:30, the live demo

1. Open Jira issue PLAT-33509. Click View app actions, then Context Readiness. The panel opens.
2. Show the confidence score, the freshness chip, the gaps sorted by severity and the evidence list.
3. Expand a gap with Show evidence.
4. Click Create follow up task. Show the new linked task key PLAT-33510. Click again and show it reuses the same task, no duplicate.
5. Open Rovo Chat, ask the Context Readiness agent, is PLAT-33509 ready to ship. Show the agent answer with gaps and confidence. Ask it to create the tasks.
6. Open the MCP tools, list get_ship_readiness, list_context_gaps and create_gap_task, and call get_ship_readiness.
7. Open the Context Readiness global page, show onboarding and the release readiness table for several issues.

## 2:30 to 3:00, under the hood

Say the Forge modules used, the issue panel, global page, Rovo agent, actions and MCP. Show the manifest. Say the readiness rules and scoring are Rust compiled to Wasm inside the Forge function, no external hosting, no Forge LLM calls.

## 3:00 to 3:30, impact and callouts

The impact. Release managers cut readiness checks from hours to seconds and catch blocked dependencies and missing decisions before they ship. Call out every bonus prize on screen.

- Best Agents, Rovo and Assignable agents, the `rovo:agent` and `action` modules.
- Best app with Atlassian MCP, the `rovo:mcp` module.
- Best apps with Teamwork Graph integration, curated graph queries.
- Best Marketplace published app, the listing link.

Close on the tagline and the Marketplace call to action.

## Production notes

- Record in one continuous browser session at 1080p, edit out dead time.
- Seed the dev site first with the issues used in the demo, and confirm the graph has indexed them.
- Keep the panel visible on screen for the whole demo, no slides over it.
- Subtitles optional but helpful.
