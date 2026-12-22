// Record the ship decision, which is watched from then on.
import { setup, start, clickOn, sleep } from './rec.mjs';
import { CLIPS, openBrief, score } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await openBrief(page);
  await page.getByText('of 100').first().scrollIntoViewIfNeeded();
  await page.mouse.move(820, 560); await page.mouse.wheel(0, -120); await page.waitForTimeout(2000);
  const rec = await start(cdp, CLIPS + 'r5');
  rec.mark('start'); await sleep(page, 1400);
  const ship = page.getByRole('button', { name: 'Record ship' });
  await ship.scrollIntoViewIfNeeded(); await sleep(page, 1200);
  await clickOn(page, ship, { ms: 1100, label: 'record-ship' });
  await page.getByText(/It is being watched from now on/).first().waitFor({ timeout: 90000 });
  rec.mark('decided'); await sleep(page, 6000);
  await rec.stop();
  console.log('score', await score(page));
};
