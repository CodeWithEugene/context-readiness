// Somebody reopens the blocker after the ship decision.
import { setup, start, clickOn, sleep } from './rec.mjs';
import { SITE, BLOCKER, CLIPS } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto(`${SITE}/browse/${BLOCKER}`); await page.waitForTimeout(9000);
  await page.mouse.move(1100, 620);
  const rec = await start(cdp, CLIPS + 'g1');
  rec.mark('start'); await sleep(page, 1300);
  // The page also lists linked work with its own status buttons, so take the one in the right column.
  const all = await page.getByRole('button', { name: /Done/ }).filter({ visible: true }).all();
  let status; for (const b of all) { const r = await b.boundingBox(); if (r && r.x > 1300 && r.y < 200) { status = b; break; } }
  if (!status) throw new Error('main status button not found');
  await clickOn(page, status, { ms: 900, label: 'status' });
  await sleep(page, 900);
  let todo = page.getByRole('option', { name: /To Do/ });
  if (!(await todo.count())) todo = page.getByRole('menuitem', { name: /To Do/ });
  if (!(await todo.count())) todo = page.getByText('To Do', { exact: true }).last();
  await clickOn(page, todo.first(), { ms: 600, label: 'reopen' });
  rec.mark('reopened'); await sleep(page, 3200);
  await rec.stop();
};
