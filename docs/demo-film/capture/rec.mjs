// 4K recording: the profile's default page zoom is 200%, so a 3840x2160 viewport lays the page out at 1920x1080 CSS px,
// screencast to JPEG frames with timestamps. The cursor is not drawn in the page: every mouse move,
// click and keystroke is logged in 1920x1080 space so the edit draws the cursor and aims the camera.
import { mkdirSync, writeFileSync } from 'node:fs';

// Slow motion: page animations and every scripted action run SLOW times slower; stop() divides all times by SLOW,
// so the encoded clip plays at real speed with SLOW times more frames (4K screencast only manages about 8 fps).
export const SLOW = 3;


export async function setup(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 3840, height: 2160, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Animation.enable');
  await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 / SLOW });
  return cdp;
}

let rec = null;
let pos = { x: 960, y: 540 };
const log = (type, extra = {}) => { if (rec) rec.track.push({ t: +((Date.now() / 1000 - rec.t0) / SLOW).toFixed(3), type, x: +pos.x.toFixed(1), y: +pos.y.toFixed(1), ...extra }); };

export async function start(cdp, dir) {
  mkdirSync(dir, { recursive: true });
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    const name = `${dir}/f${String(frames.length).padStart(5, '0')}.jpg`;
    writeFileSync(name, Buffer.from(f.data, 'base64'));
    frames.push({ name, t: f.metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 3840, maxHeight: 2160, everyNthFrame: 1 });
  rec = {
    t0: Date.now() / 1000, track: [], marks: [],
    mark(label) { const t = (Date.now() / 1000 - this.t0) / SLOW; this.marks.push({ label, t: +t.toFixed(3) }); console.log('mark', label, t.toFixed(2)); },
    async stop() {
      await new Promise(r => setTimeout(r, 500));
      await cdp.send('Page.stopScreencast');
      const end = Date.now() / 1000;
      const lines = [];
      frames.forEach((f, i) => {
        const next = i + 1 < frames.length ? frames[i + 1].t : end;
        lines.push(`file '${f.name}'`, `duration ${Math.max(0.001, (next - f.t) / SLOW).toFixed(4)}`);
      });
      if (frames.length) lines.push(`file '${frames[frames.length - 1].name}'`);
      writeFileSync(`${dir}/list.txt`, lines.join('\n'));
      // Times in marks and track are seconds from t0; subtract firstFrame to get video time.
      writeFileSync(`${dir}/meta.json`, JSON.stringify({ firstFrame: +((frames[0].t - this.t0) / SLOW).toFixed(3), slow: SLOW, marks: this.marks, track: this.track }, null, 1));
      console.log('frames', frames.length, 'span', ((end - frames[0].t) / SLOW).toFixed(1), 's at real speed');
      rec = null;
    },
  };
  log('move');
  return rec;
}

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export async function moveTo(page, x, y, ms = 700) {
  ms *= SLOW;
  const steps = Math.max(12, Math.round(ms / 33));
  const from = { ...pos };
  for (let i = 1; i <= steps; i++) {
    const k = ease(i / steps);
    pos = { x: from.x + (x - from.x) * k, y: from.y + (y - from.y) * k };
    await page.mouse.move(pos.x, pos.y);
    log('move');
    await page.waitForTimeout(ms / steps);
  }
}

export async function clickOn(page, locator, { ms = 800, dwell = 300, dx = 0.5, dy = 0.5, label } = {}) {
  await locator.scrollIntoViewIfNeeded({ timeout: 15000 });
  const b = await locator.boundingBox();
  await moveTo(page, b.x + b.width * dx, b.y + b.height * dy, ms);
  await page.waitForTimeout(dwell * SLOW);
  log('down', { label, box: [b.x, b.y, b.width, b.height].map(v => +v.toFixed(1)) });
  await page.mouse.down(); await page.waitForTimeout(80 * SLOW); await page.mouse.up();
  log('up');
}

export async function typeText(page, text, delay = 55) {
  log('type-start', { text });
  for (const ch of text) { await page.keyboard.type(ch); await page.waitForTimeout((delay + (ch === ' ' ? 25 : 0)) * SLOW); }
  log('type-end');
}

export async function smoothScroll(page, dy, ms = 1200) {
  ms *= SLOW;
  const steps = Math.round(ms / 33); let done = 0;
  log('scroll-start', { dy });
  for (let i = 1; i <= steps; i++) {
    const target = Math.round(dy * ease(i / steps));
    await page.mouse.wheel(0, target - done); done = target;
    await page.waitForTimeout(33);
  }
  log('scroll-end');
}

export const sleep = (page, ms) => page.waitForTimeout(ms * SLOW);
