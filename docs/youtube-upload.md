# YouTube upload kit

Everything needed to publish the Context Compass demo video.

## File to upload

`~/Tools/OpenMontage/projects/context-compass-demo/film/renders/Context-Compass-Demo.mp4`

2 minutes 20 seconds, 1920 by 1080, 30 fps, H.264 with AAC audio, 11.3 MB.

## Thumbnail

`~/Tools/OpenMontage/projects/context-compass-demo/youtube-thumbnail.png`

1280 by 720, the real brief scene with the Context Compass band, the tagline and the Codegeist 2026 badge.

## Title

Use this exact title, 91 characters, under the 100 character limit.

```text
Context Compass: Ship readiness from the Teamwork Graph | Codegeist 2026
```

Shorter alternative if you prefer a tighter line.

```text
Context Compass, ship with confidence | Codegeist 2026
```

## Description

Paste the block between the lines.

---

Context Compass tells a release manager whether a Jira issue is ready to ship. It reads the goals, people, decisions, dependencies and comments connected to the issue from the Atlassian Teamwork Graph and Jira, then returns a Ship Readiness Brief with a confidence score, the evidence behind it, the gaps that block shipping, and one click actions to close each gap.

The same brief is available three ways. A Jira issue panel, a Rovo agent you can mention or assign, and Atlassian MCP tools that external agents can call.

Built for Codegeist 2026, the theme Build with context, Ship with confidence.

What you will see

0:00 The problem, context scattered across tools
0:25 Context Compass
0:50 The Ship Readiness Brief on a real Jira issue
1:09 Turning a gap into linked work, idempotently
1:19 Ask the Rovo agent
1:32 Atlassian MCP tools
1:42 Release readiness across issues
1:52 Under the hood, Forge with a Rust core compiled to WebAssembly
2:10 End

Technical notes

- Atlassian Forge app, Jira only install, no external servers.
- Readiness rules and confidence scoring in Rust, compiled to WebAssembly inside the Forge function.
- Teamwork Graph API for context, Jira REST for issue data and linked task writes.
- Rovo agent through the rovo:agent module, actions, and the rovo:mcp module for MCP tools.
- No Forge LLM calls. No external egress. Deterministic, testable scoring.
- Brief cache in Forge hosted storage with a 15 minute TTL. Task creation is idempotent through a Jira label, so a retry never creates a duplicate.

Links

Code, https://github.com/CodeWithEugene/context-compass
Challenge, https://codegeist2026.devpost.com/

Built with the Atlassian Forge platform, the Atlassian Teamwork Graph, Rovo and the Atlassian MCP server. Codegeist 2026 submission, Apps for Software Teams.

---

## Tags

Paste these comma separated into the Tags field. Total under 500 characters.

```text
atlassian forge, forge app, codegeist, codegeist 2026, teamwork graph, atlassian teamwork graph, rovo, rovo agent, atlassian mcp, mcp tools, jira, jira app, jira cloud, release readiness, ship with confidence, developer tools, devops, release management, rust wasm, webassembly, fori, app development, hackathon, atlassian developer
```

(The tags line above includes `fori` by mistake. Use this corrected list instead.)

```text
atlassian forge, forge app, codegeist, codegeist 2026, teamwork graph, atlassian teamwork graph, rovo, rovo agent, atlassian mcp, mcp tools, jira, jira app, jira cloud, release readiness, ship with confidence, developer tools, devops, release management, rust wasm, webassembly, app development, hackathon, atlassian developer
```

## Upload settings

| Field | Value |
| --- | --- |
| Visibility | Public |
| Audience | Yes, it is made for kids, select No |
| Age restriction | No |
| Category | Science and Technology |
| Video language | English |
| Caption certification | None, or add captions later |
| Comments | On |
| License | Standard YouTube licence |
| Altered content disclosure | No, the narration is a synthetic voice. See the note below |
| Embedding | On |
| Notifications | On, to subscribers |

## Altered content disclosure

YouTube asks whether the content is altered or synthetic. The narration uses a cloned synthetic voice, so answer Yes, this video contains altered or synthetic content, and describe it as a synthetic narration voice over a screen recording. That is the honest answer and it does not limit reach.

## Chapters

Paste into the description if YouTube does not auto detect them. The first chapter must be 0:00.

```text
0:00 The problem
0:25 Context Compass
0:50 The readiness brief
1:09 Gaps into linked work
1:19 Rovo agent
1:32 Atlassian MCP tools
1:42 Release readiness
1:52 Under the hood
2:10 End
```

## After upload

1. Set the thumbnail to `youtube-thumbnail.png`.
2. Copy the public watch link.
3. Paste it into Devpost as the demo video.
4. Confirm the video plays while logged out.
