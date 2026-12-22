// Shared constants and helpers for the version 3 clips.
import { clickOn, sleep } from './rec.mjs';
export const SITE = 'https://one-atlas-dqzk.atlassian.net';
export const APP = `${SITE}/jira/apps/b589c992-70f1-4b2c-889e-9d072a8dfa14/04356294-0261-4309-8465-711154343e16`;
export const MAIN = 'PLAT-33515', BLOCKER = 'PLAT-33516';
export const CLIPS = process.env.HOME + '/Tools/capture/cr-demo/clips/';

/** Open the work item and make sure the brief panel is on the page, off camera. */
export async function openBrief(page) {
  await page.goto(`${SITE}/browse/${MAIN}`); await page.waitForTimeout(4000);
  await page.getByText('of 100').first().waitFor({ timeout: 30000 }).catch(() => {});
  if (!(await page.getByText('of 100').count())) {
    await page.getByRole('button', { name: /View app actions|Add apps/ }).first().click(); await page.waitForTimeout(1500);
    await page.getByText('Context Readiness', { exact: true }).last().click();
  }
  await page.getByText('of 100').first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(2500);
}

/** Pick an option in a UI Kit select by typing into it. */
export async function pick(page, trigger, text, label) {
  await clickOn(page, trigger, { ms: 900, label });
  await sleep(page, 500);
  for (const ch of text) { await page.keyboard.type(ch); await page.waitForTimeout(160); }
  await sleep(page, 700);
  await page.keyboard.press('Enter');
  await sleep(page, 900);
}

export const score = (page) => page.evaluate(() => (document.body.innerText.match(/(\d+)\s*of 100/) || [])[1]);
