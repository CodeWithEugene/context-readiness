import { setup, start, clickOn, moveTo, smoothScroll, typeText, sleep } from './rec.mjs';
const statusBtn = (page, key) => page.locator('tr', { hasText: key }).getByRole('button', { name: /Change status/ });
async function setDone(page, key) {
  await clickOn(page, statusBtn(page, key), { ms: 900, label: `status-${key}` });
  await sleep(page, 900);
  const opts = await page.getByRole('option').allInnerTexts().catch(() => []);
  const menu = opts.length ? opts : await page.getByRole('menuitem').allInnerTexts().catch(() => []);
  console.log('status options', key, JSON.stringify(menu));
  let done = page.getByRole('option', { name: /^Done/ });
  if (!(await done.count())) done = page.getByRole('menuitem', { name: /^Done/ });
  if (!(await done.count())) done = page.getByText('Done', { exact: true }).last();
  await clickOn(page, done.first(), { ms: 600, label: `done-${key}` });
  await sleep(page, 2200);
}
export default async (page) => {
  const cdp = await setup(page);
  await page.goto('https://one-atlas-dqzk.atlassian.net/browse/PLAT-33512'); await page.waitForTimeout(6000);
  await page.getByText(/of 100 readiness/).first().waitFor({ timeout: 45000 });
  await page.mouse.move(700, 600);
  const rec = await start(cdp, process.env.HOME + '/Tools/capture/cr-demo/clips/c3');
  rec.mark('start'); await sleep(page, 1500);
  await setDone(page, 'PLAT-33513'); rec.mark('blocker-done');
  await setDone(page, 'PLAT-33514'); rec.mark('task-done');
  const refresh = page.getByRole('button', { name: 'Refresh brief' });
  await clickOn(page, refresh, { ms: 1200, label: 'refresh-1' });
  await page.getByText(/(\d+) gaps? before this ships/).first().waitFor();
  await page.waitForFunction(() => !/^0\s/.test((document.body.innerText.match(/\d+\s*of 100 readiness/) || ['0 '])[0]), null, { timeout: 60000 });
  rec.mark('score-up'); await sleep(page, 1200);
  await moveTo(page, 700, 500, 700); await smoothScroll(page, -400, 1400); await sleep(page, 2500);
  console.log('after fix 1:', (await page.evaluate(() => document.body.innerText.match(/\d+\s*of 100 readiness[\s\S]{0,80}/)[0])).replace(/\s+/g, ' '));
  await rec.stop();
};
