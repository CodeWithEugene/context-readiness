// Turn a gap into a linked task, then show the second click reuses it.
import { setup, start, clickOn, sleep } from './rec.mjs';
import { CLIPS, openBrief } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await openBrief(page);
  await page.getByText('open gaps').first().scrollIntoViewIfNeeded();
  await page.mouse.move(820, 640); await page.mouse.wheel(0, -160); await page.waitForTimeout(2500);
  const rec = await start(cdp, CLIPS + 'r3');
  rec.mark('start'); await sleep(page, 1400);
  const btn = page.getByRole('button', { name: 'Create task' }).first();
  await clickOn(page, btn, { ms: 1100, label: 'create-task' });
  await page.getByText(/created and linked/).first().waitFor({ timeout: 60000 });
  rec.mark('created'); await sleep(page, 3600);
  await clickOn(page, btn, { ms: 700, label: 'create-again' });
  await page.getByText(/so it was reused/).first().waitFor({ timeout: 60000 });
  rec.mark('reused'); await sleep(page, 3600);
  await rec.stop();
};
