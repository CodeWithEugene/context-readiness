# Demo film

Published at https://youtu.be/8RdTk81WyHY. The submitted film is 2 minutes 9 seconds, 4K, narrated, with music. It is a real demo of the app on the dev site, recorded in Jira, not slides. How it is made and rebuilt is in `docs/demo-film/README.md`.

## Story

One release issue goes from not ready to nearly ready on camera, and every surface of the app appears on the way.

| Time | Scene | What is on screen | Narration |
| --- | --- | --- | --- |
| 0:00 | Logo | The Context Readiness mark builds on white | None |
| 0:04 | The question | Solid Atlassian blue, "Release day. Is it really ready to ship?" | Release day. The checkout rollout is scheduled. But is it really ready to ship? |
| 0:10 | Open the brief | PLAT-33512 in Jira, View app actions, Context Readiness, the brief loads at 0 of 100 with four gaps and their evidence | Context Readiness lives inside the Jira issue. One click, and it reads the goals, people, dependencies and conversations around this work from the Teamwork Graph. Then, the answer is honest. Zero out of a hundred. A blocking fix is still open, nobody owns it, no goal is linked, and a question about the rollback plan has no reply. Every gap shows its evidence. |
| 0:39 | Turn a gap into work | Create follow up task, PLAT-33514 created and linked, click again and it is reused | Turn a gap into work with one click. The follow up task is created and linked. Click again, and it reuses the same task, so there are never duplicates. |
| 0:50 | Close the gaps | PLAT-33513 and PLAT-33514 set to Done in the linked work table, Refresh brief, 55 of 100 | Now the team closes the gaps. The blocking fix is done, and so is the follow up. Refresh, and readiness jumps to fifty five. |
| 1:02 | Answer in the issue | A reply typed under the open question, Refresh brief, 60 of 100 with one gap left | Answer the open question right in the issue, and the brief updates again. Sixty, with one gap left. |
| 1:15 | Ask the Rovo agent | Rovo, pick the Context Readiness agent, ask what is still missing, it calls Get ship readiness and answers with confidence 60 | Prefer to ask? The Context Readiness agent in Rovo reads the same brief, and tells you exactly what is still missing. |
| 1:37 | Atlassian MCP | The real getShipReadiness call and its JSON result, confidence 60, readyToShip false | And through Atlassian MCP, any agent your team already uses can call the same readiness check as a tool. |
| 1:47 | Under the hood | A diagram, Jira and the Teamwork Graph into a Forge function running Rust compiled to WebAssembly, out to the panel, Rovo and MCP | Under the hood, it is pure Forge. The readiness rules are Rust, compiled to WebAssembly, running inside the Forge function. No external servers, and no data leaves your site. |
| 2:01 | End | The logo, Context Readiness for Jira, the tagline, Built on Atlassian Forge | Context Readiness for Jira. Build with context. Ship with confidence. |

## Craft rules the film follows

- Only solid Atlassian blue `#1868DB` or white backgrounds, Atlassian colours only, Atlassian Sans and Atlassian Mono.
- The camera pushes in on every click and on typing, and the cursor is drawn from the real mouse track.
- Transitions each have a cause, an iris from the logo, the Jira window growing out of a card, blur swaps and whips between footage beats, and colour floods into the diagram and the end card.
- The narrator is the KittenTTS 2 voice Miles. The music is MusicGen large, ducked under the voice, mastered to minus 14 LUFS.

## The first film

The first cut, still named Context Compass, was published at https://youtu.be/vPGPf5sI3MM. It was replaced because it read as slides rather than a demo, used off brand colours and fonts, had a weak voice and music, and carried the old name.
