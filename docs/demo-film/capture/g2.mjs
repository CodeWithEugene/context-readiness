// The decision no longer holds. The brief says so, and the app has mentioned the person who decided.
import { setup, start, moveTo, smoothScroll, sleep } from './rec.mjs';
import { CLIPS, openBrief, score } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await openBrief(page);
  const banner = page.getByText('The ship decision no longer holds').first();
  await banner.waitFor({ timeout: 60000 });
  const alert = page.getByText(/^Context Readiness alert/).first();
  await alert.waitFor({ timeout: 60000 });
  const b = await banner.boundingBox();
  await page.mouse.move(900, 600); await page.mouse.wheel(0, b.y - 330); await page.waitForTimeout(2500);
  const rec = await start(cdp, CLIPS + 'g2');
  rec.mark('start'); await sleep(page, 900);
  const n = await banner.boundingBox();
  await moveTo(page, n.x + 120, n.y + 14, 800); rec.mark('banner'); await sleep(page, 4200);
  await moveTo(page, 820, 640, 500);
  const a = await alert.boundingBox();
  await smoothScroll(page, Math.round(a.y - 480), 2000); rec.mark('alert'); await sleep(page, 6500);
  await rec.stop();
  console.log('score', await score(page), JSON.stringify(await alert.boundingBox()));
};
