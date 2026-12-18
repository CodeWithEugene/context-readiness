# Demo film

Published at https://youtu.be/w2egH6rbx0s on December 18, 2026. Version 3, 2 minutes 38 seconds, 4K, narrated with the KittenTTS voice Miles, music from MusicGen, mastered to minus 14 LUFS. It is a real demo of the app on the dev site, recorded in Jira, not slides. How it is made and rebuilt is in `docs/demo-film/README.md`.

## Story

One release goes from not ready to shipped on camera, and every surface of the app appears on the way.

| Time | Scene | What is on screen |
| --- | --- | --- |
| 0:00 | Logo | The Context Readiness mark builds on white |
| 0:04 | The question | Solid Atlassian blue, "Release day. Is it really ready to ship?" |
| 0:10 | Release readiness | The app page, Platform Development and the Checkout v2 fix version, Check release, 25, Not ready, five work items worst first |
| 0:28 | The brief | PLAT-33515 opened from app actions, 25 of 100, five open gaps, the hidden blocker PLAT-33517 two steps away with its evidence, the seven context signals |
| 0:51 | Turn a gap into work | Create task, PLAT-33520 created and linked, a second click reuses it |
| 1:05 | Close the gaps | The blocker set to Done in the linked work table, the open question answered in a reply, Refresh brief, 95, Ready to ship |
| 1:20 | Accept a risk, record the call | Accept risk with a reason, 100, Ready to ship with one accepted risk, Record ship |
| 1:37 | On the record | The decision comment on the work item, with the score, the open gaps and the accepted risk |
| 1:45 | Rovo | The Context Readiness agent asked whether the Checkout v2 release is ready, and its answer |
| 2:04 | Atlassian MCP | The real `getShipReadiness` call through the Atlassian MCP server and its JSON result |
| 2:14 | Under the hood | Jira and the Teamwork Graph into a Forge function running Rust compiled to WebAssembly, out to the panel, Rovo and MCP |
| 2:28 | End | The logo, Context Readiness for Jira, the tagline, Built on Atlassian Forge, Runs on Atlassian |

The narration is in `docs/demo-film/audio/narration.txt`.

## Honesty rules the film follows

- Every screen is the real app on the dev site. The hidden blocker was closed off camera between the brief and the fixes scene, and the narration says the blockers are closed.
- The MCP card is built from a saved real response, `data/mcp-ready.json`, captured with an Atlassian MCP sign in. The film builder refuses to run without it.

## Earlier films

- Version 2, https://youtu.be/8RdTk81WyHY, now unlisted.
- Version 1, https://youtu.be/vPGPf5sI3MM, still named Context Compass.
