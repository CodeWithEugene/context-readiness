// Accept the last gap as a known risk, then record the ship decision.
import { setup, start, clickOn, moveTo, typeText, sleep } from './rec.mjs';
import { CLIPS, openBrief, score } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await openBrief(page);
  await page.getByText('of 100').first().scrollIntoViewIfNeeded();
  await page.mouse.move(820, 560); await page.mouse.wheel(0, -120); await page.waitForTimeout(2000);
  const rec = await start(cdp, CLIPS + 'r5');
  rec.mark('start'); await sleep(page, 1400);
  await clickOn(page, page.getByRole('button', { name: 'Accept risk' }).first(), { ms: 1000, label: 'accept-risk' });
  await sleep(page, 900);
  await clickOn(page, page.getByPlaceholder('Why is it safe to ship with this gap open'), { ms: 600, label: 'reason' });
  await typeText(page, 'Maintenance release, tracked under the revenue objective.', 42);
  rec.mark('typed'); await sleep(page, 500);
  await clickOn(page, page.getByRole('button', { name: 'Accept this risk' }), { ms: 700, label: 'confirm-risk' });
  await page.getByText('Ready to ship, with 1 accepted risk.').first().waitFor({ timeout: 90000 });
  rec.mark('ready'); await sleep(page, 4200);
  const ship = page.getByRole('button', { name: 'Record ship' });
  await ship.scrollIntoViewIfNeeded(); await sleep(page, 1200);
  await clickOn(page, ship, { ms: 1100, label: 'record-ship' });
  await page.getByText(/Ship decided by/).first().waitFor({ timeout: 90000 });
  rec.mark('decided'); await sleep(page, 4500);
  await rec.stop();
  console.log('score', await score(page));
};
