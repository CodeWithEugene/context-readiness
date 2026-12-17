import { setup, start, clickOn, moveTo, smoothScroll, typeText, sleep } from './rec.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto('https://one-atlas-dqzk.atlassian.net/browse/PLAT-33512'); await page.waitForTimeout(6000);
  await page.getByText(/of 100 readiness/).first().waitFor({ timeout: 45000 });
  await page.mouse.move(700, 600);
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 400); await page.waitForTimeout(600); }
  await page.waitForTimeout(1500);
  // Discard any leftover draft off camera.
  const draft = page.getByText(/unsaved comment/i);
  if (await draft.count()) {
    await draft.first().click(); await page.waitForTimeout(1200);
    await page.keyboard.press('Meta+a'); await page.keyboard.press('Backspace'); await page.waitForTimeout(400);
    const cancel = page.getByRole('button', { name: 'Cancel' }).filter({ visible: true });
    if (await cancel.count()) await cancel.first().click();
    await page.waitForTimeout(1500);
    const discard = page.getByRole('button', { name: /discard/i }).filter({ visible: true });
    if (await discard.count()) await discard.first().click();
    await page.waitForTimeout(1500);
  }
  const ed = page.locator('[contenteditable=true]').filter({ visible: true });
  for (let i = 0; i < await ed.count(); i++) {
    if ((await ed.nth(i).innerText()).trim()) { await ed.nth(i).click(); await page.keyboard.press('Meta+a'); await page.keyboard.press('Backspace'); }
  }
  const cancel2 = page.getByRole('button', { name: 'Cancel' }).filter({ visible: true });
  if (await cancel2.count()) { await cancel2.first().click(); await page.waitForTimeout(1200); }
  const discard2 = page.getByRole('button', { name: /discard/i }).filter({ visible: true });
  if (await discard2.count()) { await discard2.first().click(); await page.waitForTimeout(1200); }
  console.log('editors with text left', await page.evaluate(() => [...document.querySelectorAll('[contenteditable=true]')].filter(e => e.innerText.trim()).length));
  const replies = await page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.getAttribute('aria-label')).filter(Boolean).filter(l => /repl/i.test(l)));
  console.log('reply buttons', replies);
  await page.mouse.move(900, 450);
  const rec = await start(cdp, process.env.HOME + '/Tools/capture/cr-demo/clips/c3b');
  rec.mark('start'); await sleep(page, 1200);
  await clickOn(page, page.getByRole('button', { name: /^Reply/ }).filter({ visible: true }).first(), { ms: 1000, label: 'reply' });
  await sleep(page, 1200);
  await typeText(page, 'Yes. The payments team signed off the rollback plan this morning.', 45);
  rec.mark('typed'); await sleep(page, 600);
  await clickOn(page, page.getByRole('button', { name: 'Send' }).filter({ visible: true }).first(), { ms: 800, label: 'send' });
  await sleep(page, 2500); rec.mark('saved');
  const refresh = page.getByRole('button', { name: 'Refresh brief' });
  await clickOn(page, refresh, { ms: 1300, label: 'refresh-2' });
  await page.waitForFunction(() => /1 gap before this ships|No gaps found/.test(document.body.innerText), null, { timeout: 60000 });
  rec.mark('score-up-2'); await sleep(page, 1000);
  await moveTo(page, 700, 520, 600); await smoothScroll(page, -420, 1400); await sleep(page, 3000);
  console.log('after fix 2:', (await page.evaluate(() => document.body.innerText.match(/\d+\s*of 100 readiness[\s\S]{0,90}/)[0])).replace(/\s+/g, ' '));
  await rec.stop();
};
