# Demo film

Published at https://youtu.be/iuEumHw5zd0 on December 22, 2026. Version 4, 2 minutes 8 seconds, 4K, narrated with the KittenTTS voice Miles, music from MusicGen, mastered to minus 14 LUFS. It is a real demo of the app on the dev site, recorded in Jira, not slides. How it is made and rebuilt is in `docs/demo-film/README.md`.

## Story

One release goes from not ready to shipped, and then the decision breaks, on camera.

| Time | Scene | What is on screen |
| --- | --- | --- |
| 0:00 | Logo | The Context Readiness mark builds on white |
| 0:03 | The question | Solid Atlassian blue, "Release day. Is it really ready to ship?" |
| 0:09 | Release readiness | Checkout v2 checked, 15, Not ready, Start here names PLAT-33517, outside the release and holding up three of four, with the blocker chain |
| 0:27 | The brief | PLAT-33515 at 20, the hidden blocker with its graph evidence, the goal that is off track, the path to ready |
| 0:47 | Close the gaps | The blocker set to Done, the open question answered, Refresh brief, 90, Ready to ship |
| 0:58 | Record the call | Record ship, the decision still holds and is watched |
| 1:09 | After the meeting | Somebody reopens PLAT-33516 on its own page |
| 1:16 | The watched decision | The brief says the ship decision no longer holds, then the comment by the app that mentions the person who decided |
| 1:25 | Rovo | The agent asked what to fix first and whether the decision still holds, and its answer |
| 1:38 | Atlassian MCP | The real `getShipPlan` call through the Atlassian MCP server and part of its JSON result |
| 1:47 | Under the hood | Jira and the Teamwork Graph into a Forge function running Rust compiled to WebAssembly, out to the panel, Rovo and MCP |
| 2:00 | End | The logo, the tagline, Built on Atlassian Forge, Runs on Atlassian |

The narration is in `docs/demo-film/audio/narration.txt`.

## Honesty rules the film follows

- Every screen is the real app on the dev site. The hidden blocker was closed off camera between the brief and the fixes scene, and the narration says the blockers are closed. Waiting and typing are sped up.
- The MCP card is built from a saved real response, `data/mcp-plan.json`, captured with an Atlassian MCP sign in. The film builder refuses to run without it.

## Earlier films

- Version 3, https://youtu.be/w2egH6rbx0s, replaced on December 22.
- Version 2, https://youtu.be/8RdTk81WyHY, now unlisted.
- Version 1, https://youtu.be/vPGPf5sI3MM, still named Context Compass.
