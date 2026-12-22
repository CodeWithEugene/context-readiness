import Resolver from '@forge/resolver';
import { readiness, createGapTaskOnce, waiveGap, unwaiveGap, recordDecision } from '../services/readiness.js';
import { invocation, log, ISSUE_KEY, GAP_CODE, GAP_ID } from './shared.js';

const resolver = new Resolver();
const issueKeyOf = (req) => req.context?.extension?.issue?.key || '';
const guard = (name, fn) => resolver.define(name, async (req) => {
  const issueKey = issueKeyOf(req);
  if (!ISSUE_KEY.test(issueKey)) return { error: 'ISSUE_NOT_FOUND' };
  const started = Date.now();
  try {
    const result = await fn(req, issueKey, await invocation(req.context));
    log('PANEL', { call: name, error: result?.error || null, score: result?.score ?? null, graphObjects: result?.source?.graphObjects ?? null, watching: result?.watching, ms: Date.now() - started });
    return result;
  } catch (e) {
    log('PANEL_ERROR', { call: name, detail: String(e).slice(0, 200) });
    return { error: 'ACTION_FAILED', detail: String(e).slice(0, 200) };
  }
});

guard('getReadiness', (req, issueKey, site) => readiness({ issueKey, ...site }));

guard('createGapTask', async (req, issueKey, site) => {
  const { gapCode } = req.payload || {};
  if (!GAP_CODE.test(String(gapCode))) return { error: 'INVALID_INPUT' };
  const brief = await readiness({ issueKey, ...site });
  if (brief.error) return brief;
  const gap = brief.gaps.find((g) => g.id === req.payload.gapId) || brief.gaps.find((g) => g.code === gapCode);
  return createGapTaskOnce({
    issueKey,
    projectKey: brief.projectKey,
    gapCode,
    summary: `Context Readiness follow up, ${gap ? gap.title : gapCode}`,
    description: `${gap ? gap.detail : `Gap ${gapCode}.`}\n\nRaised from the Context Readiness brief for ${issueKey}.`,
  });
});

guard('waiveGap', (req, issueKey) => {
  const { gapId, reason } = req.payload || {};
  if (!GAP_ID.test(String(gapId))) return { error: 'INVALID_INPUT' };
  return waiveGap({ issueKey, gapId, reason });
});

guard('unwaiveGap', (req, issueKey) => {
  const { gapId } = req.payload || {};
  if (!GAP_ID.test(String(gapId))) return { error: 'INVALID_INPUT' };
  return unwaiveGap({ issueKey, gapId });
});

guard('recordDecision', (req, issueKey, site) => recordDecision({ issueKey, decision: String(req.payload?.decision || ''), note: req.payload?.note, ...site }));

export const handler = resolver.getDefinitions();

const LOZENGE = { ready: 'success', almost: 'moved', not_ready: 'removed' };
const WORDS = { ready: 'Ready', almost: 'Almost', not_ready: 'Not ready' };

/** The status shown on the collapsed panel in the issue sidebar, so readiness is visible without a click. */
export async function status(payload) {
  const issueKey = payload?.extension?.issue?.key || '';
  if (!ISSUE_KEY.test(issueKey)) return {};
  try {
    const brief = await readiness({ issueKey, ...(await invocation(payload)) });
    if (brief.error) return {};
    return { status: { type: 'lozenge', value: { label: `${WORDS[brief.verdict]} ${brief.score}`, type: LOZENGE[brief.verdict] } } };
  } catch {
    return {};
  }
}
