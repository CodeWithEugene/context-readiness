# YouTube upload kit

Everything needed to publish the Context Readiness demo video.

## File to upload

`~/Tools/OpenMontage/projects/context-readiness-demo/film/renders/Context-Readiness-Demo-v3-4K.mp4`

Version 3, 2 minutes 38 seconds, 3840 by 2160, 30 fps, H.264 with AAC audio, mastered to minus 14 LUFS. A real product demo recorded on the dev site. How it was made is in `docs/demo-film/README.md`.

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

Context Readiness answers one question for a Jira work item or a whole release. Is it really ready to ship?

It reads the goals, people, dependencies, conversations, pull requests and deployments around the work from the Atlassian Teamwork Graph and Jira. It returns a verdict and a score out of 100, finds the blocker of a blocker that the work item page never shows, and turns every gap into a linked task or an accepted risk. The ship or hold decision is recorded on the work item. The same brief is in Jira, in a Rovo agent and over Atlassian MCP.

Built for Codegeist 2026, Build with context. Ship with confidence.

Chapters

0:00 Context Readiness
0:04 Release day. Is it really ready to ship?
0:10 Release readiness for a whole fix version
0:28 The brief on a work item, and the hidden blocker
0:51 Turn a gap into a linked task, exactly once
1:05 Close the gaps, readiness climbs to 95
1:20 Accept a risk, ready at 100, record the call
1:37 The decision on the record
1:45 Ask the Context Readiness agent in Rovo
2:04 Atlassian MCP, a real tool call
2:14 Under the hood, Forge with Rust compiled to WebAssembly
2:28 End

How it is built

- Atlassian Forge, Runs on Atlassian. No external servers, no egress and no Forge LLM calls.
- Teamwork Graph API for goals, hierarchy, comments, pull requests, deployments and the blockers of each blocker.
- Readiness rules and scoring in Rust, compiled to WebAssembly inside the Forge function.
- Rovo agent, six action modules and the rovo:mcp module for Atlassian MCP tools.
- Every call runs as the signed in user. Writes are idempotent.

Code, https://github.com/CodeWithEugene/context-readiness
Devpost, https://devpost.com/software/context-readiness-for-jira

Codegeist 2026 submission, Apps for Software Teams.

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
