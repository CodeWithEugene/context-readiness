import { setup, start, clickOn, moveTo, smoothScroll, sleep } from './rec.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto('https://one-atlas-dqzk.atlassian.net/browse/PLAT-33512'); await page.waitForTimeout(6000);
  await page.getByText(/of 100 readiness/).first().waitFor({ timeout: 45000 });
  await page.mouse.move(820, 640); await page.mouse.wheel(0, 300); await page.waitForTimeout(2500);
  const rec = await start(cdp, process.env.HOME + '/Tools/capture/cr-demo/clips/c2');
  rec.mark('start'); await sleep(page, 1500);
  const btn = page.getByRole('button', { name: 'Create follow up task' }).first();
  await clickOn(page, btn, { ms: 1100, label: 'create-task' });
  await page.getByText(/created and linked/).first().waitFor({ timeout: 60000 });
  rec.mark('created'); await sleep(page, 3500);
  await clickOn(page, btn, { ms: 600, label: 'create-again' });
  await page.getByText(/existing task reused/).first().waitFor({ timeout: 60000 });
  rec.mark('reused'); await sleep(page, 3500);
  await rec.stop();
  console.log(await page.getByText(/created and linked/).first().innerText());
};
