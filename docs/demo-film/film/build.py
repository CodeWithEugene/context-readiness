#!/usr/bin/env python3
"""Generate the Context Readiness demo film (HyperFrames) from the edit list below.

Footage scenes play 4K screen recordings cut into segments. A camera path (keyframes in source
seconds, page CSS coordinates) pushes in on every click and on typing, and the cursor is drawn
from the recorded mouse track. Backgrounds are solid Atlassian blue or white only.

    python3 build.py      # writes index.html, compositions/*.html and mix.json
"""
import json, pathlib

HERE = pathlib.Path(__file__).parent
BLUE, WHITE, INK, SUBTLE, LIGHT = "#1868DB", "#FFFFFF", "#172B4D", "#505F79", "#CFE1FD"
NARR = {1: 5.6, 2: 12.0, 3: 14.5, 4: 10.5, 5: 8.9, 6: 7.8, 7: 8.1, 8: 7.6, 9: 12.6, 10: 5.7}

FONTS = """
@font-face { font-family: 'Atlassian Sans'; src: url('assets/fonts/AtlassianSans-latin.woff2') format('woff2'); font-weight: 100 900; }
@font-face { font-family: 'Atlassian Mono'; src: url('assets/fonts/AtlassianMono-latin.woff2') format('woff2'); font-weight: 100 800; }
"""

# Footage scenes: segments are (clip, src_in, src_out, rate). cam keys are (src_t, scale, cx, cy).
FOOTAGE = {
    "panel": dict(clip="c1", segs=[(3.0, 32.4, 1.0)], label="Open the brief", narr=[(2, 0.6), (3, 14.5)], cam=[
        (0, 1.0, 960, 540), (3.9, 1.0, 960, 540), (4.6, 2.0, 1228, 150), (7.9, 2.0, 1228, 150),
        (8.9, 1.25, 840, 560), (9.7, 1.25, 840, 560), (10.4, 1.9, 650, 540), (13.7, 1.9, 650, 540),
        (14.6, 1.3, 840, 540), (20.4, 1.3, 840, 540), (21.1, 1.8, 760, 560), (24.9, 1.8, 760, 560),
        (25.7, 1.25, 840, 560), (40, 1.25, 840, 560)]),
    "task": dict(clip="c2", segs=[(1.6, 13.6, 1.0)], label="Turn a gap into work", narr=[(4, 0.5)], cam=[
        (0, 1.25, 840, 560), (2.2, 1.25, 840, 560), (2.9, 1.8, 720, 520), (20, 1.8, 720, 520)]),
    "fixes": dict(clip="c3", segs=[(2.6, 14.9, 2.0), (15.6, 22.0, 1.0)], label="Close the gaps", narr=[(5, 0.4)], cam=[
        (0, 1.2, 900, 450), (3.0, 1.2, 900, 450), (3.7, 2.0, 1000, 430), (14.9, 2.0, 1000, 430),
        (15.6, 1.3, 840, 620), (17.0, 1.3, 840, 620), (17.7, 1.7, 700, 560), (30, 1.7, 700, 560)]),
    "reply": dict(clip="c3b", segs=[(2.8, 10.4, 1.6), (11.6, 16.6, 3.0), (17.4, 23.6, 1.0)], label="Answer in the issue", narr=[(6, 2.2)], cam=[
        (0, 1.3, 820, 700), (3.2, 1.3, 820, 700), (3.9, 1.9, 760, 900), (16.6, 1.9, 760, 900),
        (17.4, 1.3, 840, 620), (19.4, 1.3, 840, 620), (20.2, 1.75, 700, 580), (30, 1.75, 700, 580)]),
    "rovo": dict(clip="c4", segs=[(3.0, 6.2, 1.0), (27.2, 35.2, 2.0), (38.9, 44.3, 1.5), (44.3, 48.3, 1.0), (48.3, 54.8, 1.0)],
                 label="Ask the Rovo agent", narr=[(7, 0.5)], cam=[
        (0, 1.0, 960, 540), (3.4, 1.0, 960, 540), (4.1, 1.8, 1700, 120), (6.2, 1.8, 1700, 120),
        (27.2, 1.8, 1650, 300), (35.2, 1.8, 1650, 300), (38.9, 1.8, 1650, 760), (44.3, 1.8, 1650, 760),
        (44.6, 1.9, 1700, 430), (51.6, 1.9, 1700, 430), (52.7, 1.0, 960, 540), (60, 1.0, 960, 540)]),
}

# Order, durations, transitions into each scene (kind, overlap seconds, origin x, y).
ORDER = [
    ("intro", 4.6, None), ("question", 6.8, ("iris", 0.6, 960, 470)), ("panel", None, ("card", 0.7, 960, 540)),
    ("task", None, ("blur", 0.4, 0, 0)), ("fixes", None, ("whip", 0.4, 0, 0)), ("reply", None, ("blur", 0.4, 0, 0)),
    ("rovo", None, ("whip", 0.4, 0, 0)), ("mcp", 10.6, ("iris", 0.6, 1700, 430)), ("hood", 14.6, ("flood", 0.6, 960, 540)),
    ("end", 9.0, ("iris", 0.6, 960, 540)),
]
TEXT_NARR = {"question": [(1, 0.5)], "mcp": [(8, 0.8)], "hood": [(9, 0.6)], "end": [(10, 1.4)]}


def seg_plan(segs):
    out, t = [], 0.0
    for a, b, r in segs:
        d = (b - a) / r
        out.append(dict(src_in=a, src_out=b, rate=r, start=round(t, 3), dur=round(d, 3)))
        t += d
    return out, round(t, 3)


def entrance_js(kind, ov, x, y):
    if kind is None:
        return ""
    if kind == "iris":
        return (f"tl.fromTo('#ROOT-stage', {{clipPath: 'circle(0% at {x}px {y}px)'}}, "
                f"{{clipPath: 'circle(150% at {x}px {y}px)', duration: {ov}, ease: 'power3.in'}}, 0);")
    if kind == "flood":
        return (f"tl.fromTo('#ROOT-stage', {{clipPath: 'circle(0% at {x}px {y}px)'}}, "
                f"{{clipPath: 'circle(120% at {x}px {y}px)', duration: {ov}, ease: 'power2.inOut'}}, 0);")
    if kind == "card":
        return (f"tl.fromTo('#ROOT-stage', {{clipPath: 'inset(36% 32% 36% 32% round 28px)', scale: 0.92}}, "
                f"{{clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1, duration: {ov}, ease: 'power2.inOut'}}, 0);")
    if kind == "blur":
        return (f"tl.fromTo('#ROOT-stage', {{opacity: 0, filter: 'blur(10px)'}}, "
                f"{{opacity: 1, filter: 'blur(0px)', duration: {ov}, ease: 'power2.out'}}, 0);")
    if kind == "whip":
        return (f"tl.fromTo('#ROOT-stage', {{xPercent: 100, filter: 'blur(18px)'}}, "
                f"{{xPercent: 0, filter: 'blur(0px)', duration: {ov}, ease: 'power3.out'}}, 0);")
    raise ValueError(kind)


def scene_file(sid, dur, body, css, js, kind):
    ent = entrance_js(*kind).replace("ROOT", sid) if kind else ""
    return f"""<template>
  <style>
    {FONTS}
    #{sid} {{ position: absolute; inset: 0; overflow: hidden; font-family: 'Atlassian Sans', sans-serif; }}
    #{sid}-stage {{ position: absolute; inset: 0; overflow: hidden; }}
    {css}
  </style>
  <div id="{sid}" data-composition-id="{sid}" data-width="1920" data-height="1080" data-layout-allow-overflow>
    <div id="{sid}-stage">
{body}
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    {ent}
    {js}
    window.__timelines["{sid}"] = tl;
  </script>
</template>
"""


CURSOR_SVG = ('<svg width="34" height="46" viewBox="0 0 28 38"><path d="M3 2 L3 30 L10 23.5 L14.6 34 L19.2 32 '
              'L14.8 21.6 L24.5 21.6 Z" fill="#172B4D" stroke="#FFFFFF" stroke-width="2.2" stroke-linejoin="round"/></svg>')


def footage_scene(sid, spec, kind):
    meta = json.loads((HERE / "data" / f"{spec['clip']}.json").read_text())
    ff = meta["firstFrame"]
    segs, dur = seg_plan(spec["segs"])
    track = [[round(e["t"] - ff, 3), e["x"], e["y"]] for e in meta["track"] if e["type"] in ("move", "down", "up")]
    downs = [round(e["t"] - ff, 3) for e in meta["track"] if e["type"] == "down"]
    vids = "\n".join(
        f'      <video id="{sid}-v{i}" class="clip" src="assets/clips/{spec["clip"]}.mp4" muted playsinline '
        f'data-start="{s["start"]}" data-duration="{s["dur"]}" data-media-start="{s["src_in"]}" '
        f'data-playback-rate="{s["rate"]}" data-track-index="{i + 1}"></video>' for i, s in enumerate(segs))
    body = f"""      <div id="{sid}-bg"></div>
      <div id="{sid}-cam">
{vids}
      </div>
      <div id="{sid}-cursor">{CURSOR_SVG}</div>
      <div id="{sid}-chip" class="clip" data-start="0.5" data-duration="{round(dur - 0.6, 2)}" data-track-index="9">
        <img src="assets/brand/logo.svg" alt="" /><span>{spec['label']}</span>
      </div>"""
    css = f"""
    #{sid}-bg {{ position: absolute; inset: 0; background: {WHITE}; }}
    #{sid}-cam {{ position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; transform-origin: 0 0; }}
    #{sid}-cam video {{ position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: contain; }}
    #{sid}-cursor {{ position: absolute; left: 0; top: 0; width: 34px; height: 46px; transform-origin: 3px 2px;
      filter: drop-shadow(0 3px 6px rgba(9, 30, 66, 0.35)); }}
    #{sid}-chip {{ position: absolute; left: 56px; bottom: 52px; display: flex; align-items: center; gap: 14px;
      padding: 12px 26px 12px 12px; background: {BLUE}; color: {WHITE}; border-radius: 40px; font-size: 30px; font-weight: 600;
      box-shadow: 0 8px 24px rgba(9, 30, 66, 0.25); }}
    #{sid}-chip img {{ width: 46px; height: 46px; }}"""
    js = f"""
    const SEGS = {json.dumps(segs)};
    const CAM = {json.dumps(spec['cam'])};
    const TRACK = {json.dumps(track)};
    const DOWNS = {json.dumps(downs)};
    const cam = document.getElementById('{sid}-cam'), cur = document.getElementById('{sid}-cursor');
    const io = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    function srcAt(t) {{
      let s = SEGS[0];
      for (const g of SEGS) if (t >= g.start) s = g;
      return s.src_in + Math.min(t - s.start, s.dur) * s.rate;
    }}
    function camAt(u) {{
      if (u <= CAM[0][0]) return CAM[0];
      for (let i = 1; i < CAM.length; i++) if (u <= CAM[i][0]) {{
        const a = CAM[i - 1], b = CAM[i], k = io((u - a[0]) / (b[0] - a[0]));
        return [u, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
      }}
      return CAM[CAM.length - 1];
    }}
    function curAt(u) {{
      if (!TRACK.length || u <= TRACK[0][0]) return TRACK.length ? TRACK[0] : [0, 960, 540];
      let lo = 0, hi = TRACK.length - 1;
      while (hi - lo > 1) {{ const m = (lo + hi) >> 1; if (TRACK[m][0] <= u) lo = m; else hi = m; }}
      const a = TRACK[lo], b = TRACK[hi], k = Math.max(0, Math.min(1, (u - a[0]) / ((b[0] - a[0]) || 1)));
      return [u, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }}
    function apply(t) {{
      const u = srcAt(t);
      const [, s, cx, cy] = camAt(u);
      const tx = Math.min(0, Math.max(1920 - 1920 * s, 960 - cx * s));
      const ty = Math.min(0, Math.max(1080 - 1080 * s, 540 - cy * s));
      cam.style.transform = `translate(${{tx}}px, ${{ty}}px) scale(${{s}})`;
      const [, x, y] = curAt(u);
      let press = 1;
      for (const d of DOWNS) {{ const e = u - d; if (e > -0.05 && e < 0.22) press = 0.82; }}
      cur.style.transform = `translate(${{x * s + tx - 3}}px, ${{y * s + ty - 2}}px) scale(${{press}})`;
    }}
    const st = {{ t: 0 }};
    tl.to(st, {{ t: {dur}, duration: {dur}, ease: 'none', onUpdate: () => apply(st.t) }}, 0);
    apply(0);
    tl.fromTo('#{sid}-chip', {{ opacity: 0, x: -24 }}, {{ opacity: 1, x: 0, duration: 0.45, ease: 'power4.out' }}, 0.6);"""
    return scene_file(sid, dur, body, css, js, kind), dur


def logo_svg(pref):
    nodes = [(72, 28), (110, 50), (110, 94), (72, 116), (34, 94), (34, 50)]
    circles = "".join(f'<circle id="{pref}-n{i}" cx="{x}" cy="{y}" r="7" fill="#fff"/>' for i, (x, y) in enumerate(nodes))
    return (f'<svg id="{pref}-logo" viewBox="0 0 144 144"><rect id="{pref}-tile" width="144" height="144" rx="32" fill="{BLUE}"/>'
            f'<circle id="{pref}-ring" cx="72" cy="72" r="44" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="3" '
            f'stroke-dasharray="2 10" stroke-linecap="round"/>{circles}'
            f'<circle id="{pref}-disc" cx="72" cy="72" r="26" fill="#fff"/>'
            f'<polyline id="{pref}-tick" points="60,73 69,82 85,63" fill="none" stroke="{BLUE}" stroke-width="7" '
            f'stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="40" stroke-dashoffset="40"/></svg>')


def logo_js(p, t0):
    return f"""
    tl.fromTo('#{p}-tile', {{ scale: 0.5, opacity: 0, transformOrigin: '50% 50%' }}, {{ scale: 1, opacity: 1, duration: 0.7, ease: 'expo.out' }}, {t0});
    tl.fromTo('#{p}-ring', {{ opacity: 0, rotation: -40, transformOrigin: '72px 72px' }}, {{ opacity: 1, rotation: 0, duration: 0.9, ease: 'power3.out' }}, {t0 + 0.25});
    for (let i = 0; i < 6; i++) tl.fromTo('#{p}-n' + i, {{ scale: 0, transformOrigin: '50% 50%' }}, {{ scale: 1, duration: 0.45, ease: 'back.out(1.6)' }}, {t0 + 0.35} + i * 0.07);
    tl.fromTo('#{p}-disc', {{ scale: 0, transformOrigin: '50% 50%' }}, {{ scale: 1, duration: 0.5, ease: 'expo.out' }}, {t0 + 0.75});
    tl.fromTo('#{p}-tick', {{ strokeDashoffset: 40 }}, {{ strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }}, {t0 + 1.05});"""


def letters(pref, text):
    return "".join(f'<span class="{pref}-ch">{"&nbsp;" if c == " " else c}</span>' for c in text)


def text_scenes():
    out = {}
    # 1. Intro, white: the logo builds, the wordmark arrives letter by letter.
    out["intro"] = (f"""      <div id="intro-bg"></div>
      <div id="intro-lock">{logo_svg('intro')}
        <div id="intro-word">{letters('intro', 'Context Readiness')}</div>
      </div>""", f"""
    #intro-bg {{ position: absolute; inset: 0; background: {WHITE}; }}
    #intro-lock {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 44px; }}
    #intro-logo {{ width: 230px; height: 230px; overflow: visible; }}
    #intro-word {{ font-size: 96px; font-weight: 700; color: {INK}; letter-spacing: -0.02em; }}
    .intro-ch {{ display: inline-block; }}""", logo_js("intro", 0.2) + """
    tl.fromTo('.intro-ch', { opacity: 0.0, filter: 'blur(6px)', y: 10 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.35, ease: 'power3.out', stagger: 0.035 }, 1.45);""")

    # 2. The question, solid blue.
    out["question"] = (f"""      <div id="question-bg"></div>
      <div id="question-copy">
        <div id="question-l1"><span class="question-w">Release</span> <span class="question-w">day.</span></div>
        <div id="question-l2"><span class="question-w2">Is</span> <span class="question-w2">it</span> <span class="question-w2 question-acc">really</span> <span class="question-w2">ready</span> <span class="question-w2">to</span> <span class="question-w2">ship?</span></div>
      </div>""", f"""
    #question-bg {{ position: absolute; inset: 0; background: {BLUE}; }}
    #question-copy {{ position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; color: {WHITE}; }}
    #question-l1 {{ font-size: 64px; font-weight: 500; color: {LIGHT}; }}
    #question-l2 {{ font-size: 124px; font-weight: 700; letter-spacing: -0.025em; }}
    .question-w, .question-w2 {{ display: inline-block; }}
    .question-acc {{ color: {LIGHT}; }}""", """
    tl.fromTo('.question-w', { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.16, ease: 'power2.out', stagger: 0.1 }, 0.7);
    tl.fromTo('.question-w2', { opacity: 0, filter: 'blur(8px)', y: 14 }, { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.22, ease: 'power3.out', stagger: 0.09 }, 2.4);
    tl.to('#question-copy', { scale: 1.06, opacity: 0, filter: 'blur(10px)', duration: 0.45, ease: 'power3.in' }, 6.15);""")

    # 8. MCP, white with a terminal card showing the real tool call and result.
    lines = [("c", "agent ▸ tools/call  getShipReadiness"), ("p", '        { "issueKey": "PLAT-33512" }'), ("g", ""),
             ("m", "← 200  in 4.8 s"), ("p", "{"), ("p", '  "issueKey": "PLAT-33512",'),
             ("h", '  "confidence": 60,'), ("h", '  "confidenceLabel": "medium",'), ("h", '  "readyToShip": false,'),
             ("p", '  "topGaps": [{ "code": "GOAL_UNLINKED", … }]'), ("p", "}")]
    term = "\n".join(f'          <div class="mcp-line mcp-{k}" id="mcp-l{i}">{(t or "&nbsp;").replace("<", "&lt;")}</div>' for i, (k, t) in enumerate(lines))
    out["mcp"] = (f"""      <div id="mcp-bg"></div>
      <div id="mcp-left">
        <div id="mcp-kicker">Atlassian MCP</div>
        <div id="mcp-title">Any agent can call<br/>the same check</div>
        <div id="mcp-sub">getShipReadiness<br/>listContextGaps<br/>createGapTask</div>
      </div>
      <div id="mcp-card" data-hold>
        <div id="mcp-bar"><span></span><span></span><span></span><em>mcp.atlassian.com/forge/…</em></div>
        <div id="mcp-body">
{term}
        </div>
      </div>""", f"""
    #mcp-bg {{ position: absolute; inset: 0; background: {WHITE}; }}
    #mcp-left {{ position: absolute; left: 140px; top: 330px; width: 640px; }}
    #mcp-kicker {{ display: inline-block; background: {BLUE}; color: {WHITE}; font-size: 26px; font-weight: 600; padding: 8px 20px; border-radius: 30px; }}
    #mcp-title {{ margin-top: 30px; font-size: 76px; line-height: 1.06; font-weight: 700; color: {INK}; letter-spacing: -0.02em; }}
    #mcp-sub {{ margin-top: 30px; font-family: 'Atlassian Mono', monospace; font-size: 28px; color: {SUBTLE}; }}
    #mcp-card {{ position: absolute; left: 820px; top: 190px; width: 1010px; height: 700px; background: {WHITE}; border: 2px solid #DCDFE4; border-radius: 22px;
      box-shadow: 0 24px 60px rgba(9, 30, 66, 0.16); overflow: hidden; }}
    #mcp-bar {{ height: 64px; border-bottom: 2px solid #DCDFE4; display: flex; align-items: center; gap: 12px; padding: 0 26px; }}
    #mcp-bar span {{ width: 16px; height: 16px; border-radius: 50%; background: #DCDFE4; }}
    #mcp-bar em {{ margin-left: 18px; font-style: normal; font-family: 'Atlassian Mono', monospace; font-size: 28px; color: {SUBTLE}; }}
    #mcp-body {{ padding: 30px 40px; font-family: 'Atlassian Mono', monospace; font-size: 28px; line-height: 1.55; color: {INK}; }}
    .mcp-line {{ white-space: pre; }}
    .mcp-c {{ color: {BLUE}; font-weight: 700; }}
    .mcp-m {{ color: {SUBTLE}; }}
    .mcp-h {{ color: {BLUE}; font-weight: 700; }}""", """
    tl.fromTo('#mcp-left > *', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power4.out', stagger: 0.12 }, 0.5);
    tl.fromTo('#mcp-card', { opacity: 0, y: 40, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'expo.out' }, 0.7);
    tl.fromTo('#mcp-l0', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'steps(36)' }, 1.4);
    tl.fromTo('#mcp-l1', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.7, ease: 'steps(36)' }, 2.4);
    tl.fromTo('#mcp-body .mcp-line:nth-child(n+3)', { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.25, ease: 'power2.out', stagger: 0.12 }, 4.0);
    tl.fromTo('.mcp-h', { backgroundColor: 'rgba(24,104,219,0)' }, { backgroundColor: 'rgba(24,104,219,0.10)', duration: 0.4, ease: 'power2.out' }, 5.8);""")

    # 9. Under the hood, solid blue, a diagram that draws itself.
    boxes = [("hood-in1", 150, 330, "Jira issue"), ("hood-in2", 150, 620, "Teamwork Graph"),
             ("hood-out1", 1430, 250, "Issue panel"), ("hood-out2", 1430, 475, "Rovo agent"), ("hood-out3", 1430, 700, "MCP tools")]
    bx = "\n".join(f'      <div class="hood-node" id="{i}" style="left:{x}px;top:{y}px">{t}</div>' for i, x, y, t in boxes)
    paths = [("M490 380 C 600 380, 620 470, 720 470"), ("M490 670 C 600 670, 620 600, 720 600"),
             ("M1200 470 C 1300 470, 1320 300, 1430 300"), ("M1200 535 C 1300 535, 1330 525, 1430 525"), ("M1200 600 C 1300 600, 1320 750, 1430 750")]
    svgp = "".join(f'<path class="hood-wire" d="{d}" pathLength="1"/>' for d in paths)
    out["hood"] = (f"""      <div id="hood-bg"></div>
      <div id="hood-kicker">Under the hood</div>
      <svg id="hood-wires" viewBox="0 0 1920 1080">{svgp}</svg>
{bx}
      <div id="hood-core" data-hold>
        <div id="hood-core-t">Forge function</div>
        <div class="hood-chip" id="hood-chip1">Rust</div><div id="hood-arrow">→</div><div class="hood-chip" id="hood-chip2">WebAssembly</div>
        <div id="hood-core-s">Readiness rules and scoring</div>
      </div>
      <div id="hood-foot" data-hold>No external servers. No data leaves your site.</div>""", f"""
    #hood-bg {{ position: absolute; inset: 0; background: {BLUE}; }}
    #hood-kicker {{ position: absolute; left: 150px; top: 110px; font-size: 34px; font-weight: 600; color: {LIGHT}; }}
    #hood-wires {{ position: absolute; inset: 0; width: 1920px; height: 1080px; }}
    .hood-wire {{ fill: none; stroke: {WHITE}; stroke-width: 4; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: .85; }}
    .hood-node {{ position: absolute; width: 340px; height: 100px; border: 3px solid {WHITE}; border-radius: 18px; display: flex; align-items: center;
      justify-content: center; color: {WHITE}; font-size: 34px; font-weight: 600; }}
    #hood-core {{ position: absolute; left: 720px; top: 330px; width: 480px; height: 410px; background: {WHITE}; border-radius: 28px;
      display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 22px 16px; color: {INK}; }}
    #hood-core-t {{ width: 100%; text-align: center; font-size: 46px; font-weight: 700; color: {BLUE}; }}
    .hood-chip {{ font-size: 32px; font-weight: 600; padding: 10px 22px; border-radius: 30px; background: {BLUE}; color: {WHITE}; }}
    #hood-arrow {{ font-size: 36px; font-weight: 700; color: {BLUE}; align-self: center; }}
    #hood-core-s {{ width: 100%; text-align: center; font-size: 28px; color: {SUBTLE}; }}
    #hood-foot {{ position: absolute; left: 0; right: 0; bottom: 120px; text-align: center; font-size: 44px; font-weight: 700; color: {WHITE}; }}""", """
    tl.fromTo('#hood-kicker', { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.3, ease: 'power2.out' }, 0.5);
    tl.fromTo('#hood-in1, #hood-in2', { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 0.55, ease: 'expo.out', stagger: 0.15 }, 0.9);
    tl.fromTo('.hood-wire:nth-child(-n+2)', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut', stagger: 0.12 }, 1.6);
    tl.fromTo('#hood-core', { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.7, ease: 'expo.out' }, 2.2);
    tl.fromTo('#hood-core > *', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.12 }, 2.6);
    tl.fromTo('.hood-wire:nth-child(n+3)', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.7, ease: 'power2.inOut', stagger: 0.12 }, 6.4);
    tl.fromTo('#hood-out1, #hood-out2, #hood-out3', { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.55, ease: 'expo.out', stagger: 0.15 }, 6.9);
    tl.fromTo('#hood-foot', { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.25, ease: 'power2.out' }, 9.6);""")

    # 10. End card, white: the lockup is performed, then the claim and the platform line.
    out["end"] = (f"""      <div id="end-bg"></div>
      <div id="end-lock">{logo_svg('end')}
        <div id="end-words"><div id="end-name">{letters('end', 'Context Readiness')}</div><div id="end-for">for Jira</div></div>
      </div>
      <div id="end-tag">Build with context. Ship with confidence.</div>
      <div id="end-foot"><img src="assets/brand/atlassian-mark.svg" alt="" /><span>Built on Atlassian Forge</span><i></i><span>On the Atlassian Marketplace</span></div>""", f"""
    #end-bg {{ position: absolute; inset: 0; background: {WHITE}; }}
    #end-lock {{ position: absolute; left: 0; right: 0; top: 300px; display: flex; align-items: center; justify-content: center; gap: 42px; }}
    #end-logo {{ width: 190px; height: 190px; overflow: visible; }}
    #end-name {{ font-size: 100px; font-weight: 700; color: {INK}; letter-spacing: -0.02em; line-height: 1; }}
    #end-for {{ margin-top: 14px; font-size: 44px; font-weight: 600; color: {BLUE}; }}
    .end-ch {{ display: inline-block; }}
    #end-tag {{ position: absolute; left: 0; right: 0; top: 620px; text-align: center; font-size: 54px; font-weight: 600; color: {INK}; }}
    #end-foot {{ position: absolute; left: 0; right: 0; bottom: 120px; display: flex; align-items: center; justify-content: center; gap: 18px; font-size: 30px; font-weight: 600; color: {SUBTLE}; }}
    #end-foot img {{ width: 44px; height: 44px; }}
    #end-foot i {{ width: 8px; height: 8px; border-radius: 50%; background: #DCDFE4; margin: 0 10px; }}""", logo_js("end", 0.6) + """
    tl.fromTo('.end-ch', { opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.3, ease: 'power3.out', stagger: 0.03 }, 1.4);
    tl.fromTo('#end-for', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power4.out' }, 2.1);
    tl.fromTo('#end-tag', { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.3, ease: 'power2.out' }, 3.4);
    tl.fromTo('#end-foot', { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power4.out' }, 4.4);""")
    return out


def main():
    comp = HERE / "compositions"; comp.mkdir(exist_ok=True)
    texts = text_scenes()
    hosts, narration, t = [], [], 0.0
    for i, (sid, dur, kind) in enumerate(ORDER):
        if kind and i:
            t -= kind[1]
        if sid in FOOTAGE:
            html, dur = footage_scene(sid, FOOTAGE[sid], kind)
            narr = FOOTAGE[sid]["narr"]
        else:
            body, css, js = texts[sid]
            html, narr = scene_file(sid, dur, body, css, js, kind), TEXT_NARR.get(sid, [])
        (comp / f"{sid}.html").write_text(html)
        start = round(t, 3)
        hosts.append(f'      <div id="{sid}" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" '
                     f'data-start="{start}" data-duration="{round(dur, 3)}" data-track-index="{i + 1}" data-track-kind="graphics" '
                     f'data-width="1920" data-height="1080" style="z-index:{i + 1}"></div>')
        for n, off in narr:
            narration.append(dict(n=n, start=round(start + off, 3), dur=NARR[n]))
        t += dur
    total = round(t, 3)
    audio = "\n".join(f'      <audio id="narr{a["n"]:02d}" class="clip" src="assets/audio/{a["n"]:02d}.wav" data-start="{a["start"]}" '
                      f'data-duration="{a["dur"]}" data-track-index="20" data-volume="1"></audio>' for a in narration)
    (HERE / "index.html").write_text(f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: {WHITE}; }}
      #root {{ position: relative; width: 100%; height: 100%; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="1920" data-height="1080">
{chr(10).join(hosts)}
{audio}
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
""")
    (HERE / "mix.json").write_text(json.dumps(dict(total=total, narration=narration), indent=1))
    print("total", total, "s")
    for h, (sid, _, _) in zip(hosts, ORDER):
        print(sid, h.split('data-start="')[1].split('"')[0], h.split('data-duration="')[1].split('"')[0])


if __name__ == "__main__":
    main()
