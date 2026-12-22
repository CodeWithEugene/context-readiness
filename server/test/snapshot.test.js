import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adfToText, resolveCloudId, mapJiraLinks, mergeLinks, mapPullRequest, mapDeployments, mapRemoteLinks, parseRecord, buildSnapshot, daysSince, issueAri } from '../src/services/snapshot.js';
import { computeBrief, summariseRelease, createTaskKey } from '../src/services/domainCore.js';

const NOW = Date.parse('2026-12-17T12:00:00Z');
const SITE = '11111111-2222-3333-4444-555555555555';
const jiraIssue = (key, status = 'In Progress', category = 'In Progress', assignee = null) => ({ id: key.replace(/\D/g, ''), key, fields: { summary: `Summary ${key}`, status: { name: status, statusCategory: { name: category } }, assignee: assignee && { displayName: assignee } } });
const emptyGraph = () => ({ goals: [], links: [], comments: [], pullRequests: [], deployments: [] });
const snapshotOf = (over = {}) => buildSnapshot({
  issueKey: 'PLAT-1',
  issue: { id: '10001', fields: { summary: 'Checkout v2 rollout', status: { name: 'In Progress', statusCategory: { name: 'In Progress' } }, assignee: { displayName: 'Ada', accountId: 'a1' }, labels: [] } },
  jiraComments: [], remoteLinks: [], graph: emptyGraph(), hidden: [], owner: { teams: [], openWork: null }, record: { waivers: [], decision: null }, graphUsed: true, requestId: 'r1', now: NOW, ...over,
});

test('adf bodies flatten to text, which is what crashed the first version', () => {
  const adf = { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Do we have a ' }, { type: 'mention', attrs: { text: '@Ada' } }, { type: 'text', text: ' rollback plan?' }] }] };
  assert.equal(adfToText(adf).trim(), 'Do we have a @Ada rollback plan?');
  assert.equal(adfToText('plain?'), 'plain?');
  assert.equal(adfToText(null), '');
  assert.equal(adfToText(42), '');
});

test('the site id comes from whichever context carries it, never from a constant', () => {
  assert.equal(resolveCloudId({ cloudId: SITE }), SITE);
  assert.equal(resolveCloudId(undefined, { installContext: `ari:cloud:jira::site/${SITE}` }), SITE);
  assert.equal(resolveCloudId({}, { installation: { contexts: [{ cloudId: SITE }] } }), SITE);
  assert.equal(resolveCloudId({ installation: { contexts: [{ toString: () => `ari:cloud:jira::site/${SITE}` }] } }), SITE);
  assert.equal(resolveCloudId({}, null, { installContext: 'ari:cloud:confluence::space/1' }), null);
  assert.equal(issueAri(SITE, '10001'), `ari:cloud:jira:${SITE}:issue/10001`);
});

test('jira links map blockers, blocked work, subtasks and the parent', () => {
  const links = mapJiraLinks({
    issuelinks: [
      { type: { name: 'Blocks', inward: 'is blocked by' }, inwardIssue: jiraIssue('PLAT-2') },
      { type: { name: 'Blocks', inward: 'is blocked by' }, outwardIssue: jiraIssue('PLAT-3') },
      { type: { name: 'Relates' }, outwardIssue: jiraIssue('PLAT-4', 'Done', 'Done', 'Bo') },
    ],
    subtasks: [jiraIssue('PLAT-5')],
    parent: jiraIssue('PLAT-9'),
  });
  assert.deepEqual(links.map((l) => [l.key, l.kind]), [['PLAT-2', 'blocked_by'], ['PLAT-3', 'blocks'], ['PLAT-4', 'linked'], ['PLAT-5', 'child'], ['PLAT-9', 'parent']]);
  assert.equal(links[2].assignee, 'Bo');
  assert.deepEqual(mapJiraLinks(undefined), []);
});

test('a link both sources report keeps the jira kind and is marked graph backed', () => {
  const jira = [{ key: 'PLAT-2', kind: 'blocked_by', source: 'jira' }, { key: 'PLAT-4', kind: 'linked', source: 'jira' }];
  const graph = [{ key: 'PLAT-2', kind: 'blocked_by', source: 'graph' }, { key: 'PLAT-2', kind: 'linked', source: 'graph' }, { key: 'PLAT-7', kind: 'child', source: 'graph' }];
  const merged = mergeLinks(jira, graph);
  assert.deepEqual(merged.map((l) => [l.key, l.kind, l.source]), [['PLAT-2', 'blocked_by', 'graph'], ['PLAT-4', 'linked', 'jira'], ['PLAT-7', 'child', 'graph']]);
});

test('pull requests take the harshest reviewer vote', () => {
  const pr = (reviewers, status = 'OPEN') => mapPullRequest({ id: 'pr1', title: 'Fix retries', status, lastUpdatedAt: '2026-12-07T12:00:00Z', reviewers }, NOW);
  assert.equal(pr([{ approvalStatus: 'APPROVED' }, { approvalStatus: 'NEEDSWORK' }]).approval, 'needs_work');
  assert.equal(pr([{ approvalStatus: 'UNAPPROVED' }, { approvalStatus: 'APPROVED' }]).approval, 'approved');
  assert.equal(pr([{ approvalStatus: 'UNAPPROVED' }]).approval, 'unapproved');
  assert.equal(pr([]).approval, 'none');
  assert.equal(pr([]).daysSinceUpdate, 10);
  assert.equal(pr([], 'MERGED').state, 'merged');
});

test('deployments sort newest first, remote links need a url, bad dates count as zero days', () => {
  const sorted = mapDeployments([{ id: 'd1', state: 'SUCCESSFUL', lastUpdatedAt: '2026-12-01T00:00:00Z' }, { id: 'd2', state: 'ROLLED_BACK', lastUpdatedAt: '2026-12-10T00:00:00Z', environment: { displayName: 'production' } }]);
  assert.deepEqual(sorted.map((d) => [d.id, d.state, d.environment]), [['d2', 'rolled_back', 'production'], ['d1', 'successful', '']]);
  assert.deepEqual(mapRemoteLinks([{ id: 1, object: { url: 'https://x/wiki/1', title: 'ADR 7' } }, { id: 2, object: {} }, null]), [{ id: '1', title: 'ADR 7', url: 'https://x/wiki/1' }]);
  assert.equal(daysSince('not a date', NOW), 0);
  assert.equal(daysSince('2027-01-01T00:00:00Z', NOW), 0);
});

test('the stored record drops malformed waivers instead of trusting them', () => {
  const record = parseRecord({ waivers: [{ gapId: 'NO_OWNER', reason: 'Team owned', by: 'Ada' }, { gapId: 'X', reason: '  ' }, { reason: 'no id' }, null, 'junk'], decision: { decision: 'ship', score: 90 } });
  assert.deepEqual(record.waivers.map((w) => w.gapId), ['NO_OWNER']);
  assert.equal(record.decision.decision, 'ship');
  assert.deepEqual(parseRecord(null), { waivers: [], decision: null });
  assert.deepEqual(parseRecord({ waivers: 'nope', decision: 'nope' }), { waivers: [], decision: null });
});

test('with an empty graph the snapshot falls back to jira comments and says so', () => {
  const s = snapshotOf({ jiraComments: [{ id: 7, author: 'Bo', body: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ready?' }] }] }, createdAt: '2026-12-16T00:00:00Z' }] });
  assert.deepEqual(s.comments, [{ id: '7', author: 'Bo', body: 'Ready?', createdAt: '2026-12-16T00:00:00Z' }]);
  assert.equal(s.source.fallbackUsed, true);
  assert.equal(s.source.commentsFromGraph, false);
  assert.equal(s.source.graphObjects, 0);
});

test('graph data wins for comments and counts as graph evidence', () => {
  const graph = { ...emptyGraph(), goals: [{ id: 'g1', name: 'Grow checkout conversion', url: '', owner: null, state: 'AT_RISK' }], comments: [{ id: 'c1', author: 'Bo', body: 'Shipped it.', createdAt: '2026-12-16T00:00:00Z' }] };
  const s = snapshotOf({ graph, owner: { teams: [{ id: 't1', displayName: 'Team Atlas' }], openWork: 14 }, jiraComments: [{ id: 7, author: 'Bo', body: 'old?', createdAt: '' }] });
  assert.equal(s.comments[0].body, 'Shipped it.');
  assert.equal(s.source.fallbackUsed, false);
  assert.equal(s.source.graphObjects, 3);
  assert.equal(s.ownerOpenWork, 14);
});

test('overdue counts whole days past the due date and never for done work', () => {
  const issue = (status) => ({ id: '1', fields: { duedate: '2026-12-10', status: { statusCategory: { name: status } } } });
  assert.equal(snapshotOf({ issue: issue('In Progress') }).daysOverdue, 7);
  assert.equal(snapshotOf({ issue: issue('Done') }).daysOverdue, null);
  assert.equal(snapshotOf({ issue: { id: '1', fields: { duedate: '2026-12-17' } } }).daysOverdue, null);
});

test('the rust core scores a real snapshot through the wasm boundary', async () => {
  const blocker = { key: 'PLAT-2', summary: 'Fix payment retry bug', kind: 'blocked_by', statusName: 'To Do', statusCategory: 'To Do', assignee: null, source: 'jira' };
  const hidden = { key: 'PLAT-3', summary: 'Rotate credentials', kind: 'blocked_by', statusName: 'To Do', statusCategory: 'To Do', assignee: 'Ada', source: 'graph', via: 'PLAT-2' };
  const s = snapshotOf({
    issue: { id: '10001', fields: { summary: 'Checkout v2 rollout', assignee: { displayName: 'Ada' }, issuelinks: [{ type: { name: 'Blocks' }, inwardIssue: jiraIssue('PLAT-2', 'To Do', 'To Do') }] } },
    hidden: [hidden],
    jiraComments: [{ id: 1, author: 'Bo', body: 'Do we have a rollback plan?', createdAt: '2026-12-16T00:00:00Z' }],
  });
  assert.equal(blocker.key, s.links[0].key);
  const brief = await computeBrief(s);
  assert.deepEqual(brief.gaps.map((g) => g.code), ['BLOCKED_BY_OPEN', 'HIDDEN_BLOCKER', 'COMMENT_UNRESOLVED', 'DEPENDENCY_UNOWNED', 'GOAL_UNLINKED']);
  assert.equal(brief.score, 25);
  assert.equal(brief.verdict, 'not_ready');
  assert.equal(brief.evidence.find((e) => e.id === 'link:PLAT-3').fromGraph, true);

  const waived = await computeBrief({ ...s, waivers: [{ gapId: 'GOAL_UNLINKED', by: 'Ada', at: '', reason: 'Maintenance release' }] });
  assert.equal(waived.score, 30);
  assert.equal(waived.waivedGaps, 1);

  const release = await summariseRelease([brief, await computeBrief(snapshotOf({ issueKey: 'PLAT-8' }))]);
  assert.equal(release.verdict, 'not_ready');
  assert.deepEqual(release.order, ['PLAT-1', 'PLAT-8']);
  const quiet = await computeBrief(snapshotOf({ issue: { id: '2', fields: { summary: 'Done', status: { statusCategory: { name: 'Done' } } } } }));
  assert.deepEqual([(await summariseRelease([quiet])).verdict, (await summariseRelease([quiet], true)).verdict], ['ready', 'almost']);
});

test('the wasm boundary rejects a malformed snapshot with an error code, and keys are stable', async () => {
  assert.deepEqual(await computeBrief({ issueKey: 5 }), { error: 'INVALID_SNAPSHOT' });
  assert.equal(await createTaskKey('PLAT-1|NO_OWNER'), await createTaskKey('PLAT-1|NO_OWNER'));
  assert.match(await createTaskKey('PLAT-1|NO_OWNER'), /^cc-[0-9a-f]{16}$/);
});

test('an unknown link owner is filled from the graph and never reaches the rules as undefined', () => {
  const noOwnerField = { id: '2', key: 'PLAT-2', fields: { summary: 'Fix', status: { name: 'To Do', statusCategory: { name: 'To Do' } } } };
  const [link] = mapJiraLinks({ issuelinks: [{ type: { name: 'Blocks' }, inwardIssue: noOwnerField }] });
  assert.equal(link.assignee, undefined);
  const [merged] = mergeLinks([link], [{ key: 'PLAT-2', kind: 'blocked_by', assignee: 'Ada', source: 'graph', ari: 'ari:x' }]);
  assert.equal(merged.assignee, 'Ada');
  const s = snapshotOf({ links: [link] });
  assert.equal(s.links[0].assignee, null);
  assert.equal('ari' in s.links[0], false);
});

test('a recorded decision comment never counts as the reply to an open question', () => {
  const s = snapshotOf({ jiraComments: [
    { id: 2, author: 'Ada', body: 'Context Readiness decision, HOLD. Decided by Ada at 65 of 100, almost ready.', createdAt: '2026-12-17T00:00:00Z' },
    { id: 3, author: 'Context Readiness', body: 'Context Readiness alert. The ship decision on this work item no longer holds.', createdAt: '2026-12-18T00:00:00Z' },
    { id: 1, author: 'Bo', body: 'Do we have a rollback plan?', createdAt: '2026-12-16T00:00:00Z' },
  ] });
  assert.deepEqual(s.comments.map((c) => c.id), ['1']);
});

test('a brief built for an event, with no user, no graph and no request id, still passes the wasm boundary', async () => {
  const issue = { id: '10001', fields: { summary: 'Rollout', assignee: { displayName: 'Ada' }, issuelinks: [{ type: { name: 'Blocks' }, inwardIssue: jiraIssue('PLAT-2', 'To Do', 'To Do') }] } };
  const brief = await computeBrief(snapshotOf({ issue, requestId: null, graphUsed: false, record: { waivers: [], decision: { decision: 'ship', baseline: ['GOAL_UNLINKED'] } } }));
  assert.equal(brief.error, undefined);
  assert.deepEqual([brief.decisionCheck.holds, brief.decisionCheck.brokenBy.map((b) => b.gapId)], [false, ['BLOCKED_BY_OPEN:PLAT-2']]);
});
