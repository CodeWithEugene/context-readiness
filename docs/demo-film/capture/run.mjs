// Attach to the demo browser on 9333 and run a step module: node run.mjs step.mjs [args]
import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://127.0.0.1:9333');
const ctx = b.contexts()[0];
const page = ctx.pages().find(p => p.url().includes('atlassian')) || ctx.pages()[0];
const mod = await import(new URL(process.argv[2], 'file://' + process.cwd() + '/').href);
try { await mod.default(page, ctx, process.argv.slice(3)); } finally { await b.close(); }
