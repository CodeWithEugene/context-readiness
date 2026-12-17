// Headed Chromium with its own profile for recording the Context Readiness demo. Stays open; scripts attach over CDP on 9333.
import { chromium } from 'playwright';
const ctx = await chromium.launchPersistentContext(process.env.HOME + '/Tools/capture/cr-demo/profile', {
  headless: false, viewport: null,
  args: ['--remote-debugging-port=9333', '--window-size=1920,1180', '--window-position=0,0', '--force-device-scale-factor=1'],
});
const page = ctx.pages()[0] || await ctx.newPage();
await page.goto('https://one-atlas-dqzk.atlassian.net/browse/PLAT-33509');
console.log('ready');
await new Promise(r => ctx.on('close', r));
