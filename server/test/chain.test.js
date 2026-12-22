import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWalker, walkChain, joinMaps, MAX_DEPTH } from '../src/services/chain.js';
import { fetchNeighbours, forgetRefusal } from '../src/services/teamworkGraph.js';
import { computeBrief, shipPlan } from '../src/services/domainCore.js';
import { buildSnapshot } from '../src/services/snapshot.js';

const REFUSED = { errors: [{ message: 'An operation is not implemented: In evaluation not implemented yet' }], data: null };
const status = (done) => ({ name: done ? 'Done' : 'To Do', statusCategory: { name: done ? 'Done' : 'To Do' } });

/** A small Jira. `blockers` maps a key to the keys that block it, `done` lists finished work. */
function site(blockers, { done = [], owners = {} } = {}) {
  const id = (key) => key.replace(/\D/g, '');
  const linked = (key) => ({ id: id(key), key, fields: { summary: `Summary ${key}`, status: status(done.includes(key)) } });
  const reads = [];
  const issue = (key) => ({ id: id(key), key, fields: { summary: `Summary ${key}`, status: status(done.includes(key)), assignee: owners[key] ? { displayName: owners[key] } : null, issuelinks: (blockers[key] || []).map((b) => ({ type: { name: 'Blocks', inward: 'is blocked by' }, inwardIssue: linked(b) })) } });
  return { issue, reads, readJira: async (keys) => { reads.push(...keys); return keys.map(issue); } };
}
const direct = (jira, key) => jira.issue(key).fields.issuelinks.map(({ inwardIssue: i }) => ({ id: i.id, key: i.key, summary: i.fields.summary, kind: 'blocked_by', statusName: i.fields.status.name, statusCategory: i.fields.status.statusCategory.name, assignee: undefined, source: 'jira' }));
const target = (key) => ({ id: key.replace(/\D/g, ''), key, summary: `Summary ${key}`, statusName: 'To Do', statusCategory: 'To Do', assignee: 'Ada' });
const walk = (jira, key, readGraph = null) => walkChain({ target: target(key), direct: direct(jira, key), walker: createWalker({ readJira: jira.readJira, readGraph }) });

test('a graph that refuses the kind filter still proves the hidden blocker', async () => {
  forgetRefusal();
  const asked = [];
  // The live API answered exactly like this on December 22, 2026. The filtered form fails, the plain form works.
  const send = async (query) => {
    asked.push(query.includes('kinds:'));
    if (query.includes('kinds:')) return { status: 200, json: REFUSED };
    return { status: 200, json: { data: { b0: { edges: [{ node: { id: 'ari:cloud:jira:s:issue/3', key: 'P-3', summary: 'Credentials' } }] } } } };
  };
  const jira = site({ 'P-1': ['P-2'], 'P-2': ['P-3'] });
  const graph = (items) => fetchNeighbours(items.map((i) => ({ key: i.key, ari: `ari:cloud:jira:s:issue/${i.id}` })), send);
  const { hidden } = await walk(jira, 'P-1', graph);
  assert.deepEqual(hidden.map((h) => [h.key, h.via, h.depth, h.source]), [['P-3', 'P-2', 2, 'graph']]);
  // One refusal, then the plain form is used without asking again.
  assert.deepEqual(asked, [true, false, false]);
});

test('the kind filter is used when the graph accepts it, and other failures are reported', async () => {
  forgetRefusal();
  const ok = await fetchNeighbours([{ key: 'P-2', ari: 'x' }], async () => ({ status: 200, json: { data: { b0: { edges: [{ node: { id: 'a/3', key: 'P-3' } }] } } } }));
  assert.deepEqual(ok.byKey['P-2'].map((l) => [l.key, l.kind]), [['P-3', 'blocked_by']]);
  const denied = await fetchNeighbours([{ key: 'P-2', ari: 'x' }], async () => ({ status: 200, json: { data: null, errors: [{ message: 'Forbidden' }] } }));
  assert.deepEqual([denied.byKey['P-2'], denied.errors], [[], ['b0: Forbidden']]);
});

test('the chain is followed four steps, with owners, and says when it was cut', async () => {
  const jira = site({ 'P-1': ['P-2'], 'P-2': ['P-3'], 'P-3': ['P-4'], 'P-4': ['P-5'], 'P-5': ['P-6'] }, { owners: { 'P-2': 'Bo', 'P-5': 'Cy' } });
  const { hidden, map, watch } = await walk(jira, 'P-1');
  assert.deepEqual(hidden.map((h) => [h.key, h.depth, h.assignee]), [['P-3', 2, null], ['P-4', 3, null], ['P-5', MAX_DEPTH, 'Cy']]);
  assert.equal(map.truncated, true);
  assert.equal(map.nodes.find((n) => n.key === 'P-2').assignee, 'Bo');
  assert.deepEqual(watch, ['1', '2', '3', '4', '5']);
  assert.equal((await walk(site({ 'P-1': ['P-2'], 'P-2': ['P-3'] }), 'P-1')).map.truncated, false);
});

test('finished blockers are watched but not followed, because reopening one is what breaks a decision', async () => {
  const jira = site({ 'P-1': ['P-2'], 'P-2': ['P-3'] }, { done: ['P-2'] });
  const { hidden, watch } = await walk(jira, 'P-1');
  assert.deepEqual([hidden, watch, jira.reads], [[], ['1', '2'], []]);
});

test('a circle ends the walk and becomes one gap', async () => {
  const jira = site({ 'P-1': ['P-2'], 'P-2': ['P-3'], 'P-3': ['P-1', 'P-2'] });
  const { hidden, map } = await walk(jira, 'P-1');
  assert.deepEqual(hidden.map((h) => h.key), ['P-3', 'P-1']);
  assert.deepEqual((await shipPlan(map)).cycles, [['P-1', 'P-2', 'P-3']]);
  const snapshot = buildSnapshot({ issueKey: 'P-1', issue: jira.issue('P-1'), links: direct(jira, 'P-1'), jiraComments: [], remoteLinks: [], graph: { goals: [], links: [], comments: [], pullRequests: [], deployments: [] }, hidden, chain: map, owner: { teams: [], openWork: null }, record: { waivers: [], decision: null }, graphUsed: false, requestId: 'r', now: 0 });
  const brief = await computeBrief(snapshot);
  assert.equal(brief.gaps.filter((g) => g.code === 'CIRCULAR_WAIT').length, 1);
  assert.equal(brief.gaps.some((g) => g.id === 'HIDDEN_BLOCKER:P-1'), false);
});

test('a very wide chain is cut and says so', async () => {
  const many = Array.from({ length: 60 }, (_, i) => `P-${i + 2}`);
  const { map } = await walk(site({ 'P-1': many }), 'P-1');
  assert.equal(map.truncated, true);
  assert.ok(map.nodes.length <= 30);
});

test('jira or the graph failing leaves a shorter chain, never an error', async () => {
  const jira = site({ 'P-1': ['P-2'], 'P-2': ['P-3'] });
  const walker = createWalker({ readJira: async () => { throw new Error('503'); }, readGraph: async () => { throw new Error('down'); } });
  const { hidden, map } = await walkChain({ target: target('P-1'), direct: direct(jira, 'P-1'), walker });
  assert.deepEqual([hidden, map.edges.length], [[], 1]);
  assert.deepEqual(walker.errors.sort(), ['chain graph: down', 'chain jira: 503']);
});

test('briefs of one release share the walk, and the release plan names one first move', async () => {
  const jira = site({ 'P-1': ['P-3'], 'P-2': ['P-3'], 'P-3': ['P-9'] });
  const walker = createWalker({ readJira: jira.readJira, readGraph: null });
  const maps = (await Promise.all(['P-1', 'P-2', 'P-3'].map((key) => walkChain({ target: target(key), direct: direct(jira, key), walker })))).map((c) => c.map);
  assert.deepEqual(jira.reads.sort(), ['P-3', 'P-9']);
  const plan = await shipPlan(joinMaps(maps, ['P-1', 'P-2', 'P-3']));
  assert.equal(plan.headline, 'Start with P-9. It holds up 3 of 3 work items.');
  assert.equal(plan.firstMove.outside, true);
});
