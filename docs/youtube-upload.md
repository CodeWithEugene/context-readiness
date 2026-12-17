# YouTube upload kit

Everything needed to publish the Context Readiness demo video.

## File to upload

`~/Tools/OpenMontage/projects/context-readiness-demo/film/renders/Context-Readiness-Demo-4K.mp4`

2 minutes 9 seconds, 3840 by 2160, 30 fps, H.264 with AAC audio, mastered to minus 14 LUFS. A real product demo recorded on the dev site. How it was made is in `docs/demo-film/README.md`.

## Thumbnail

`~/Tools/OpenMontage/projects/context-readiness-demo/thumb/youtube-thumbnail.png`

1280 by 720, solid Atlassian blue, the logo, the line "Is it really ready to ship?" and a real frame of the brief at 0 of 100.

## Title

Use this exact title, 71 characters, under the 100 character limit.

```text
Context Readiness for Jira: is it really ready to ship? | Codegeist 2026
```

Shorter alternative if you prefer a tighter line.

```text
Context Readiness, ship with confidence | Codegeist 2026
```

## Description

Paste the block between the lines.

---

Context Readiness tells a release manager whether a Jira issue is ready to ship. It reads the goals, people, decisions, dependencies and comments connected to the issue from the Atlassian Teamwork Graph and Jira, then returns a Ship Readiness Brief with a confidence score, the evidence behind it, the gaps that block shipping, and one click actions to close each gap.

The same brief is available three ways. A Jira issue panel, a Rovo agent you can mention or assign, and Atlassian MCP tools that external agents can call.

Built for Codegeist 2026, the theme Build with context, Ship with confidence.

What you will see

0:00 Context Readiness
0:04 Release day. Is it really ready to ship?
0:10 Open the brief on a real Jira issue, 0 of 100
0:39 Turn a gap into linked work, without duplicates
0:50 Close the gaps, readiness rises to 55
1:02 Answer the open question in the issue, 60
1:15 Ask the Context Readiness agent in Rovo
1:37 Atlassian MCP, any agent can call the same check
1:47 Under the hood, Forge with Rust compiled to WebAssembly
2:01 End

Technical notes

- Atlassian Forge app, Jira only install, no external servers.
- Readiness rules and confidence scoring in Rust, compiled to WebAssembly inside the Forge function.
- Teamwork Graph API for context, Jira REST for issue data and linked task writes.
- Rovo agent through the rovo:agent module, actions, and the rovo:mcp module for MCP tools.
- No Forge LLM calls. No external egress. Deterministic, testable scoring.
- Brief cache in Forge hosted storage with a 15 minute TTL. Task creation is idempotent through a Jira label, so a retry never creates a duplicate.

Links

Code, https://github.com/CodeWithEugene/context-readiness
Challenge, https://codegeist2026.devpost.com/

Built with the Atlassian Forge platform, the Atlassian Teamwork Graph, Rovo and the Atlassian MCP server. Codegeist 2026 submission, Apps for Software Teams.

---

## Tags

Paste this into the Tags field, comma separated, under 500 characters.

```text
atlassian forge, forge app, codegeist, codegeist 2026, teamwork graph, atlassian teamwork graph, rovo, rovo agent, atlassian mcp, mcp tools, jira, jira app, jira cloud, release readiness, ship with confidence, developer tools, devops, release management, rust wasm, webassembly, app development, hackathon, atlassian developer
```

## Upload settings

| Field | Value |
| --- | --- |
| Visibility | Public |
| Audience | Not made for kids |
| Age restriction | No |
| Category | Science and Technology |
| Video language | English |
| Caption certification | None, or add captions later |
| Comments | On |
| License | Standard YouTube licence |
| Altered content disclosure | Yes, synthetic narration and music. See the note below |
| Embedding | On |
| Notifications | On, to subscribers |

## Altered content disclosure

YouTube asks whether the content is altered or synthetic. The narration is a synthetic text to speech voice, so answer Yes and describe it as a synthetic narration voice over a real screen recording. The music is AI generated too. That is the honest answer and it does not limit reach.

## Chapters

Paste into the description if YouTube does not auto detect them. The first chapter must be 0:00.

```text
0:00 Context Readiness
0:04 The question
0:10 The readiness brief
0:39 Gaps into linked work
0:50 Close the gaps
1:02 Answer in the issue
1:15 Rovo agent
1:37 Atlassian MCP
1:47 Under the hood
2:01 End
```

## After upload

1. Set the thumbnail to `youtube-thumbnail.png`.
2. Copy the public watch link.
3. Paste it into Devpost as the demo video.
4. Confirm the video plays while logged out.
