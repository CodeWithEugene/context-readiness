# YouTube upload kit

Everything used to publish the Context Readiness demo video, https://youtu.be/iuEumHw5zd0.

## File to upload

`~/Tools/OpenMontage/projects/context-readiness-demo/film/renders/Context-Readiness-Demo-v4-4K.mp4`

Version 4, 2 minutes 8 seconds, 3840 by 2160, 30 fps, H.264 with AAC audio, mastered to minus 14 LUFS. A real product demo recorded on the dev site. How it was made is in `docs/demo-film/README.md`.

## Thumbnail

`~/Tools/OpenMontage/projects/context-readiness-demo/thumb/youtube-thumbnail-v4.png`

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

It follows the chain of blockers through the Atlassian Teamwork Graph and names the one work item to fix first, even when it is not in the release. It shows the path to ready, with the score after each fix. When you record a ship decision it keeps watching, and it mentions you on the work item if the decision stops holding. The same brief is in Jira, in a Rovo agent and over Atlassian MCP.

Built for Codegeist 2026, Build with context. Ship with confidence.

Chapters

0:00 Release day. Is it really ready to ship?
0:10 The whole release, and the one thing to fix first
0:27 The brief, the hidden blocker and the path to ready
0:47 Close the gaps, readiness climbs to 90
0:58 Record the call, and it is watched
1:09 A blocker reopens, and you are told why
1:25 Ask the Context Readiness agent in Rovo
1:38 Atlassian MCP, a real tool call
1:48 Under the hood, Forge with Rust compiled to WebAssembly

How it is built

- Atlassian Forge, eligible for Runs on Atlassian. No external servers, no egress and no Forge LLM calls.
- Teamwork Graph API for goals, hierarchy, comments, pull requests, deployments and every step of the blocker chain.
- Seventeen rules, the score and the ship plan in Rust, compiled to WebAssembly inside the Forge function.
- Rovo agent, seven action modules and the rovo:mcp module for Atlassian MCP tools.
- Each brief runs as the signed in user. The watch on a decision runs as the app and never names work in another project.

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

They are in the description above. Each one is at least ten seconds long, because YouTube ignores the whole list otherwise.

## After upload

1. Set the thumbnail to `youtube-thumbnail-v4.png`.
2. Copy the public watch link.
3. Paste it into Devpost as the demo video.
4. Confirm the video plays while logged out.
