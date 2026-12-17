import { setup, start, clickOn, moveTo, typeText, sleep } from './rec.mjs';
export default async (page) => {
  const cdp = await setup(page);
  await page.goto('https://one-atlas-dqzk.atlassian.net/browse/PLAT-33512'); await page.waitForTimeout(7000);
  await page.getByText(/of 100 readiness/).first().waitFor({ timeout: 45000 });
  await page.mouse.move(900, 500);
  const rec = await start(cdp, process.env.HOME + '/Tools/capture/cr-demo/clips/c4');
  rec.mark('start'); await sleep(page, 1200);
  await clickOn(page, page.getByRole('button', { name: /Ask Rovo/ }), { ms: 1100, label: 'ask-rovo' });
  await sleep(page, 2500);
  const newChat = page.getByRole('button', { name: /new chat/i }).filter({ visible: true });
  if (await newChat.count()) { await clickOn(page, newChat.first(), { ms: 600, label: 'new-chat' }); await sleep(page, 1500); }
  const picker = page.getByRole('button', { name: /^Change agent/ }).filter({ visible: true }).first();
  await clickOn(page, picker, { ms: 900, label: 'agent-picker' });
  await sleep(page, 1000);
  await clickOn(page, page.getByPlaceholder('Search agents'), { ms: 500, label: 'search-agents' });
  await typeText(page, 'Context', 60); await sleep(page, 1500);
  await clickOn(page, page.getByText('Context Readiness', { exact: true }).filter({ visible: true }).last(), { ms: 700, label: 'pick-agent' });
  rec.mark('agent'); await sleep(page, 1800);
  await clickOn(page, page.locator('[contenteditable=true]').filter({ visible: true }).last(), { ms: 800, label: 'chat-box', dx: 0.2 });
  await typeText(page, 'Is PLAT-33512 ready to ship? What is still missing?', 45);
  await page.keyboard.press('Enter'); rec.mark('asked');
  await page.waitForFunction(() => /Confidence|confidence:?\s*\d+/i.test([...document.querySelectorAll('[data-testid*=message], [role=log], body')].pop().innerText.slice(-3000)), null, { timeout: 120000 }).catch(() => {});
  await sleep(page, 1000);
  await page.waitForTimeout(8000);
  rec.mark('answered'); await sleep(page, 3500);
  await rec.stop();
};
