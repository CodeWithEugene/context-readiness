import { setup } from './rec.mjs';
export default async (page) => {
  await setup(page);
  await page.goto('https://one-atlas-dqzk.atlassian.net/browse/PLAT-33512'); await page.waitForTimeout(8000);
  const has = await page.getByText(/of 100 readiness|Reading context/).count();
  if (has) {
    const y = await page.evaluate(() => { const el = [...document.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === 'Context Readiness'); return el && el.getBoundingClientRect().y; });
    await page.mouse.click(1312, y + 6); await page.waitForTimeout(1000);
    await page.getByRole('menuitem', { name: /remove/i }).first().click(); await page.waitForTimeout(1500);
  }
  console.log('panel present before:', has, 'after:', await page.getByText(/of 100 readiness/).count());
};
