# Devpost submission tracker

Every field from the official Codegeist 2026 checklist, with status. Update this file as the submission is filled.

## Status legend

done, in progress, todo.

## Submission checklist

| Item | Status | Notes |
| --- | --- | --- |
| Built on Forge and integrates an Atlassian product or capability | done | Forge app, Jira plus Teamwork Graph, `rovo:agent`, `rovo:agent` actions, `rovo:mcp` |
| Demo video under 5 minutes, public on YouTube, shows the app working | todo | Script in `docs/demo.md`, record and upload by Dec 19 |
| Installation link works for judges | todo | Create a separate unlicensed app copy for sharing and its install link |
| App ID from the Developer Console | done | `61c3dd5a-b12b-4190-acfe-33417410d752` |
| Description explains features and how it meets the tech requirement | in progress | Draft below |
| Category selected with short explanation | todo | Apps for Software Teams |
| Bonus prizes selected, with write up | todo | Best Agents, Best Atlassian MCP, Best Teamwork Graph integration, Best Marketplace published app |
| Built on an existing app, explain changes | n/a | New app |
| Teammates accepted invitations | n/a | Solo entry unless a team is added |
| Required fields including start date, AI tools question, survey, eligibility | todo | AI tools used, Codex and Claude via Freehand agent harness, disclose honestly |
| Marketplace listing or review ticket link | todo | Submit listing early, capture the link for the Marketplace bonus URL |

## Demo video checklist

- Under 5 minutes, target around 3 minutes 30.
- Public on YouTube.
- Shows the real app working in Jira.
- Calls out Forge, the Teamwork Graph, the Rovo agent, the MCP tools and the Marketplace.
- No copyrighted music or third party marks.

## Testing instructions

See `docs/testing-instructions.md`, written for judges.

## Draft description

Context Compass tells a release manager whether a Jira issue is ready to ship. It reads the goals, people, decisions, dependencies and comments connected to the issue from the Atlassian Teamwork Graph and Jira, then returns a Ship Readiness Brief with a confidence score, the evidence behind it, the gaps that block shipping, and one click actions to close each gap.

It runs on Atlassian Forge. The readiness rules and scoring are written in Rust, compiled to WebAssembly and run inside the Forge function, with no external hosting and no Forge LLM calls. The same brief is available three ways, in the Jira issue panel, through a Rovo agent that can be mentioned in Rovo Chat, and as Atlassian MCP tools that external agents can call. Gaps become linked Jira tasks idempotently.

Category, Apps for Software Teams. Bonus prizes, Best Agents, Best app with Atlassian MCP, Best apps with Teamwork Graph integration, Best Marketplace published app.

## How it meets the main technology requirement

The app is a Forge app. It is deployed on Forge, uses Forge modules `jira:issuePanel`, `jira:globalPage`, `rovo:agent`, `action` and `rovo:mcp`, and calls the Atlassian Teamwork Graph API and the Jira REST API through Forge. It integrates the Teamwork Graph and Rovo, and exposes tools through the Atlassian MCP server.
