// Open the brief on the worst work item and show the hidden blocker with its evidence.
import { setup, start, clickOn, moveTo, smoothScroll, sleep } from './rec.mjs';
import { SITE, MAIN, CLIPS, score } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto(`${SITE}/browse/${MAIN}`); await page.waitForTimeout(9000);
  // Remove the panel if an earlier take left it open, so the clip shows it being opened.
  if (await page.getByText('of 100').count()) {
    const y = await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === 'More actions for Context Readiness')?.getBoundingClientRect());
    if (y) { await page.mouse.click(y.x + y.width / 2, y.y + y.height / 2); await page.waitForTimeout(1000); await page.getByRole('menuitem', { name: /remove/i }).first().click().catch(() => {}); await page.waitForTimeout(2000); }
  }
  await page.mouse.move(900, 500);
  const rec = await start(cdp, CLIPS + 'r2');
  rec.mark('start'); await sleep(page, 1800);
  await clickOn(page, page.getByRole('button', { name: /View app actions|Add apps/ }).first(), { ms: 1100, label: 'app-actions' });
  await sleep(page, 900);
  await clickOn(page, page.getByText('Context Readiness', { exact: true }).last(), { ms: 700, label: 'menu-item' });
  rec.mark('panel-open');
  await page.getByText('of 100').first().waitFor({ timeout: 60000 });
  rec.mark('brief'); await sleep(page, 3000);
  await moveTo(page, 820, 640, 900);
  await smoothScroll(page, 330, 1500); rec.mark('gaps'); await sleep(page, 3200);
  await clickOn(page, page.getByRole('button', { name: 'Evidence', exact: true }).nth(1), { ms: 1000, label: 'evidence' });
  rec.mark('evidence'); await sleep(page, 5200);
  await moveTo(page, 860, 700, 700);
  await smoothScroll(page, 520, 1800); rec.mark('context'); await sleep(page, 4200);
  await rec.stop();
  console.log('score', await score(page));
};
