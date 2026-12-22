import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGuard, alertParagraphs, watchedIds } from '../src/services/guard.js';

const tick = () => new Promise((resolve) => setImmediate(resolve));
const gap = (id, title = 'A blocking work item is still open') => ({ id, title });
const decision = (over = {}) => ({ decision: 'ship', at: 't1', by: 'Ada', byId: 'acc-1', score: 95, baseline: ['GOAL_UNLINKED'], ...over });
const updated = (id, field = 'status') => ({ issue: { id }, changelog: { items: [{ field }] } });

/** One guard over a fake store and a fake Jira whose serious gaps the test can change. */
function setup({ gaps = [], watch = ['1', '2'], failComments = 0 } = {}) {
  const data = new Map();
  const comments = [];
  const jira = { gaps, watch, failComments, onBrief: null };
  const store = {
    get: async (k) => { await tick(); return data.get(k); },
    set: async (k, v) => { await tick(); data.set(k, v); },
    remove: async (k) => { await tick(); data.delete(k); },
    list: async (p) => { await tick(); return [...data.keys()].filter((k) => k.startsWith(p)); },
    claim: async (k) => { await tick(); if (data.has(k)) return false; data.set(k, 1); return true; },
  };
  const guard = createGuard({
    store,
    hash: async (s) => s,
    briefAsApp: async (issueKey, d) => {
      await tick();
      const brokenBy = d ? jira.gaps.filter((g) => !d.baseline.includes(g.id)).map((g) => ({ gapId: g.id, title: g.title })) : [];
      if (jira.onBrief) await jira.onBrief();
      return { brief: { gaps: jira.gaps, decisionCheck: d ? { holds: brokenBy.length === 0, brokenBy } : null }, watch: jira.watch };
    },
    comment: async (key, body) => { await tick(); if (jira.failComments > 0) { jira.failComments -= 1; throw new Error('500'); } comments.push([key, body]); },
  });
  return { guard, jira, data, comments };
}
const textOf = (paragraphs) => paragraphs.map((p) => p.map((x) => (typeof x === 'string' ? x : `@${x.name}`)).join('')).join('\n');

test('a reopened blocker alerts the person who decided, once, however often the event arrives', async () => {
  const { guard, jira, comments } = setup();
  assert.deepEqual(await guard.arm({ issueKey: 'P-1', decision: decision() }), { watched: 2 });
  assert.deepEqual(await guard.onEvent(updated('2')), { 'P-1': 'holds' });
  jira.gaps = [gap('BLOCKED_BY_OPEN:P-2')];
  const burst = await Promise.all(Array.from({ length: 6 }, () => guard.onEvent(updated('2'))));
  assert.deepEqual(burst.map((r) => r['P-1']).sort(), ['alerted', ...Array(5).fill('duplicate')]);
  assert.deepEqual(await guard.onEvent(updated('2')), { 'P-1': 'duplicate' });
  assert.equal(comments.length, 1);
  assert.match(textOf(comments[0][1]), /^Context Readiness alert\. The ship decision on this work item no longer holds, @Ada\.\nNew since the decision at 95 of 100\. A blocking work item is still open, P-2\./);
  assert.deepEqual(comments[0][1][0][2], { mention: 'acc-1', name: 'Ada' });
});

test('an event nobody watches does nothing', async () => {
  const { guard, comments } = setup({ gaps: [gap('BLOCKED_BY_OPEN:P-2')] });
  assert.deepEqual(await guard.onEvent(updated('77')), {});
  assert.equal(comments.length, 0);
});

test('a risk known at the decision never alerts, even when only the app could see it', async () => {
  const { guard, comments } = setup({ gaps: [gap('HIDDEN_BLOCKER:SEC-9')] });
  await guard.arm({ issueKey: 'P-1', decision: decision() });
  assert.deepEqual(await guard.onEvent(updated('1')), { 'P-1': 'holds' });
  assert.equal(comments.length, 0);
});

test('a new link deeper in the chain breaks the decision, and the new blocker is watched from then on', async () => {
  const { guard, jira } = setup();
  await guard.arm({ issueKey: 'P-1', decision: decision() });
  jira.gaps = [gap('HIDDEN_BLOCKER:P-3')];
  jira.watch = ['1', '2', '3'];
  assert.deepEqual(await guard.onEvent({ sourceIssueId: 3, destinationIssueId: 2 }), { 'P-1': 'alerted' });
  jira.gaps = [gap('HIDDEN_BLOCKER:P-3'), gap('HIDDEN_BLOCKER:P-4')];
  assert.deepEqual(await guard.onEvent(updated('3')), { 'P-1': 'alerted' });
});

test('recording hold stops the watch, and a new decision starts from its own baseline', async () => {
  const { guard, jira, comments } = setup();
  await guard.arm({ issueKey: 'P-1', decision: decision() });
  await guard.disarm('P-1');
  jira.gaps = [gap('BLOCKED_BY_OPEN:P-2')];
  assert.deepEqual(await guard.onEvent(updated('2')), { 'P-1': 'unwatched' });
  await guard.arm({ issueKey: 'P-1', decision: decision({ at: 't2' }) });
  assert.deepEqual(await guard.onEvent(updated('2')), { 'P-1': 'holds' });
  assert.equal(comments.length, 0);
});

test('a decision replaced while the event is being handled is not alerted on', async () => {
  const { guard, jira, comments } = setup();
  await guard.arm({ issueKey: 'P-1', decision: decision() });
  jira.gaps = [gap('BLOCKED_BY_OPEN:P-2')];
  jira.onBrief = async () => { jira.onBrief = null; await guard.arm({ issueKey: 'P-1', decision: decision({ at: 't2' }) }); };
  assert.deepEqual(await guard.onEvent(updated('2')), { 'P-1': 'superseded' });
  assert.equal(comments.length, 0);
});

test('a comment that fails gives its claim back, so the next event can still alert', async () => {
  const { guard, jira, comments } = setup({ failComments: 1 });
  await guard.arm({ issueKey: 'P-1', decision: decision() });
  jira.gaps = [gap('BLOCKED_BY_OPEN:P-2')];
  assert.deepEqual(await guard.onEvent(updated('2')), { 'P-1': 'error' });
  assert.deepEqual(await guard.onEvent(updated('2')), { 'P-1': 'alerted' });
  assert.equal(comments.length, 1);
});

test('the alert never names work in another project', () => {
  const body = textOf(alertParagraphs({ issueKey: 'P-1', guard: { by: 'Ada', byId: null, score: 90 }, brokenBy: [{ gapId: 'HIDDEN_BLOCKER:SECRET-7', title: 'A hidden blocker sits two steps away' }, { gapId: 'NO_OWNER', title: 'This work has no owner' }] }));
  assert.equal(body.includes('SECRET'), false);
  assert.match(body, /a work item in another project\. This work has no owner\./);
  assert.equal(body.includes('?'), false);
});

test('events that cannot matter, or carry a strange id, are dropped before any storage is read', () => {
  assert.deepEqual(watchedIds(updated('5', 'description')), []);
  assert.deepEqual(watchedIds(updated('5', 'Link')), ['5']);
  assert.deepEqual(watchedIds({ issue: { id: '5:guard' } }), []);
  assert.deepEqual(watchedIds({ sourceIssueId: 4, destinationIssueId: 9 }), ['4', '9']);
  assert.deepEqual(watchedIds(null), []);
});
