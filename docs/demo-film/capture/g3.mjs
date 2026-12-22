// The app mentions the person who decided, on the work item.
import { setup, start, moveTo, sleep } from './rec.mjs';
import { CLIPS, openBrief } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await openBrief(page);
  const alert = page.getByText(/^Context Readiness alert/).first();
  await alert.waitFor({ timeout: 60000 });
  await page.mouse.move(820, 640);
  for (let i = 0; i < 6; i++) { const b = await alert.boundingBox(); if (Math.abs(b.y - 560) < 60) break; await page.mouse.wheel(0, b.y - 560); await page.waitForTimeout(1200); }
  const b = await alert.boundingBox();
  const rec = await start(cdp, CLIPS + 'g3');
  rec.mark('start'); await sleep(page, 900);
  await moveTo(page, b.x + 420, b.y + 40, 900); rec.mark('alert'); await sleep(page, 6000);
  await rec.stop();
  console.log(JSON.stringify(b));
};
