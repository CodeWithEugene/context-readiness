// Ask the Rovo agent about the whole release.
import { setup, start, clickOn, typeText, sleep } from './rec.mjs';
import { APP, CLIPS } from './demo.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto(APP); await page.waitForTimeout(9000);
  await page.mouse.move(900, 500);
  const rec = await start(cdp, CLIPS + 'r6');
  rec.mark('start'); await sleep(page, 1200);
  await clickOn(page, page.getByRole('button', { name: /Ask Rovo/ }), { ms: 1100, label: 'ask-rovo' });
  await sleep(page, 2500);
  const newChat = page.getByRole('button', { name: /new chat/i }).filter({ visible: true });
  // Only when an old conversation is showing, so the agent answers from a clean chat.
  if (await newChat.count() && await newChat.first().boundingBox()) { await clickOn(page, newChat.first(), { ms: 600, label: 'new-chat' }).catch(() => {}); await sleep(page, 1500); }
  await clickOn(page, page.getByRole('button', { name: /^Change agent/ }).filter({ visible: true }).first(), { ms: 900, label: 'agent-picker' });
  await sleep(page, 1000);
  await clickOn(page, page.getByPlaceholder('Search agents'), { ms: 500, label: 'search-agents' });
  await typeText(page, 'Context Readiness', 60); await sleep(page, 1800);
  await clickOn(page, page.getByText('Context Readiness', { exact: true }).filter({ visible: true }).last(), { ms: 700, label: 'pick-agent' });
  rec.mark('agent'); await sleep(page, 1800);
  await clickOn(page, page.locator('[contenteditable=true]').filter({ visible: true }).last(), { ms: 800, label: 'chat-box', dx: 0.2 });
  await typeText(page, 'What should we fix first in Checkout v2 in PLAT, and does the ship decision on PLAT-33515 still hold?', 45);
  await page.keyboard.press('Enter'); rec.mark('asked');
  await page.waitForFunction(() => /no longer holds|does not hold|broken/i.test(document.body.innerText.slice(-2500)) && /PLAT-33516/.test(document.body.innerText.slice(-2500)), null, { timeout: 150000 }).catch(() => {});
  await page.waitForTimeout(9000);
  rec.mark('answered'); await sleep(page, 3500);
  await rec.stop();
  console.log(await page.evaluate(() => document.body.innerText.slice(-900)));
};
