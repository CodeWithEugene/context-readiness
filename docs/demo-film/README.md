# Demo film pipeline

Everything that made the Context Readiness demo film, so it can be rebuilt or re-cut. The film is a real product demo recorded on the dev site `one-atlas-dqzk`, not slides.

## Folders

| Folder | What lives there |
| --- | --- |
| `capture/` | The 4K screen recorder and one script per clip |
| `film/` | `build.py`, which writes the HyperFrames composition, and the thumbnail page |
| `audio/` | Narration lines, the MusicGen script and the music mix |

## How a clip is recorded

1. `capture/browser.mjs` opens a Chromium window with its own profile and remote debugging on port 9333. Sign in to Jira once in that window.
2. The profile's default page zoom is 200 percent. `capture/rec.mjs` sets a 3840 by 2160 viewport, so the page lays out like a 1920 by 1080 screen but renders twice the pixels. Popups position correctly at this zoom, unlike a CSS zoom.
3. Chrome's screencast at 4K only manages about 8 frames a second, so recording runs in slow motion. Page animations run at one third speed and every scripted move, click, scroll and keystroke takes three times as long. All times are divided by three when the clip is written, which gives 24 to 36 frames a second of real speed.
4. The cursor is not drawn in the page. Every mouse move, click and keystroke is logged to the clip's `meta.json`, so the film draws a sharp cursor and aims the camera at what is being clicked.
5. Run a clip with `node run.mjs c1.mjs` from the capture folder.

| Clip | Shows |
| --- | --- |
| `r1` | The Checkout v2 release checked, 15, Start here, the blocker chain |
| `r2` | The brief on the rollout, the hidden blocker with its graph evidence, the goal that is off track, the path to ready |
| `r4` | The blocker set to Done and the open question answered, the brief climbs to 90 |
| `r5` | Record ship, and the decision is being watched |
| `g1` | Somebody reopens the blocker on its own page |
| `g2` | The brief says the ship decision no longer holds, and why |
| `g3` | The comment by the app that mentions the person who decided |
| `r6` | The Context Readiness agent in Rovo, asked what to fix first and whether the decision still holds |

Record them in that order. `capture/reset.py start` puts the demo data back, and `reset.py hidden` closes the hidden blocker off camera between `r2` and `r4`. Wait for the alert comment between `g1` and `g2`.

The demo data is the Checkout v2 release in PLAT, with PLAT-33515 (the rollout), blocked by PLAT-33516, which is blocked by PLAT-33517, a work item outside the release.

## How the film is built

`film/build.py` writes `index.html` and one scene file per scene into the HyperFrames project at `~/Tools/OpenMontage/projects/context-readiness-demo/film`. Footage scenes are lists of clip segments with a speed each. The camera is a list of keyframes in source seconds, scale and centre point, and the cursor follows the recorded track. Backgrounds are solid Atlassian blue `#1868DB` or white only, and all type is Atlassian Sans and Atlassian Mono.

## Audio

- Narration uses the KittenTTS 2 stock voice Miles, the default for every demo, through `~/Tools/voice/narrate.py`.
- Music is MusicGen large, generated on the marimo molab GPU with `audio/music.py`. Take 3 was kept because it had the steadiest level.
- `audio/mux.sh` ducks the music under the voice and masters to minus 14 LUFS for YouTube.

## Rendering on molab

Use the notebook "Codegeist 2026 Context Readiness film". The account runs two sandboxes at a time, a sandbox stops when no tab holds its session page, and a sandbox lasts about 30 minutes, so upload, render and mix in one sitting. Clips are encoded on the Mac with `h264_videotoolbox` before upload.


The render runs on a molab sandbox (20 cores, an RTX PRO 6000) rather than the Mac. Keep the molab page open in one tab and drive the session from a second, because leaving the molab page stops the sandbox. The file API refuses uploads over about 100 MB, so split larger clips. Upload the project with the molab file API, then run the render as root with `HOME=/root` and `HYPERFRAMES_CACHE_DIR=/root/hfx`, because HyperFrames refuses a cache folder owned by another user.

```bash
pnpm dlx hyperframes@0.9.72 render --resolution landscape-4k --crf 12 --fps 30 --workers auto -o renders/cr4-4k.mp4
bash mux.sh film/renders/cr4-4k.mp4 out/bed3-v3.wav film/renders/Context-Readiness-Demo-v4-4K.mp4
```
