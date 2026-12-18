// The recorded decision, as the comment it leaves on the work item.
import { setup, start, moveTo, sleep } from './rec.mjs';
import { SITE, MAIN, CLIPS } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto(`${SITE}/browse/${MAIN}`); await page.waitForTimeout(9000);
  const c = page.getByText(/^Context Readiness decision, SHIP/).first();
  await c.waitFor({ timeout: 60000 });
  await c.scrollIntoViewIfNeeded(); await page.mouse.wheel(0, -260); await page.waitForTimeout(2500);
  await page.mouse.move(1000, 760);
  const rec = await start(cdp, CLIPS + 'r5b');
  rec.mark('start'); await sleep(page, 1200);
  const b = await c.boundingBox();
  await moveTo(page, b.x + 40, b.y + 10, 1200);
  rec.mark('comment'); await sleep(page, 7000);
  await rec.stop();
  console.log(JSON.stringify(b));
};
