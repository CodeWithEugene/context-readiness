// Release readiness for the Checkout v2 fix version, worst work item first.
import { setup, start, clickOn, moveTo, smoothScroll, sleep } from './rec.mjs';
import { APP, CLIPS, pick } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto(APP); await page.waitForTimeout(9000);
  await page.getByText('Release readiness').first().waitFor({ timeout: 45000 });
  await page.mouse.move(1100, 700);
  const rec = await start(cdp, CLIPS + 'r1');
  rec.mark('start'); await sleep(page, 1600);
  await pick(page, page.getByText('Project', { exact: true }).first(), 'Platform Dev', 'project');
  rec.mark('project');
  await pick(page, page.getByText('All unreleased versions', { exact: true }).first(), 'Checkout v2', 'version');
  rec.mark('version');
  await clickOn(page, page.getByRole('button', { name: 'Check release' }), { ms: 900, label: 'check' });
  await page.getByText(/work items block this release|work items are ready/).first().waitFor({ timeout: 90000 });
  rec.mark('result'); await sleep(page, 1500);
  await moveTo(page, 1000, 620, 900);
  await sleep(page, 6500);
  await rec.stop();
  console.log(await page.evaluate(() => document.body.innerText.match(/Not ready\.[^\n]*/)?.[0]));
};
