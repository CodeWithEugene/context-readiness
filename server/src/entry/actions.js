// Rovo agent actions and Atlassian MCP tools. One function per tool, all over the same brief.
import { readiness, getReleaseReadiness, createGapTaskOnce, recordDecision } from '../services/readiness.js';
import { invocation, cleanKey, log, ISSUE_KEY, PROJECT_KEY, GAP_CODE } from './shared.js';

// Rovo passes action inputs at the top level of the first argument, with the site in payload.context.
const given = (payload, name) => String([payload?.[name], payload?.payload?.[name], payload?.inputs?.[name]].find((c) => typeof c === 'string' && c.trim()) || '').trim();
const input = (payload, name) => {
  const value = given(payload, name);
  if (value) return value;
  // Asked from a work item in Rovo, the context names it even when the agent did not.
  const jira = payload?.context?.jira;
  if (name === 'issueKey' && typeof jira?.issueKey === 'string') return jira.issueKey;
  if (name === 'projectKey' && typeof jira?.projectKey === 'string') return jira.projectKey;
  return '';
};
const site = (payload, context) => invocation(payload?.context, context, payload);
const invalid = (detail) => ({ error: 'INVALID_INPUT', detail });

const gapOut = (g) => ({ id: g.id, code: g.code, severity: g.severity, title: g.title, detail: g.detail, suggestedAction: g.suggestedAction, penalty: g.penalty, acceptedRisk: g.waiver ? { by: g.waiver.by, reason: g.waiver.reason } : null, evidenceIds: g.evidenceIds });

const personOut = (name) => name || 'nobody';
const planOut = (plan) => ({
  headline: plan.headline,
  firstMove: plan.firstMove && {
    issueKey: plan.firstMove.key,
    summary: plan.firstMove.summary,
    status: plan.firstMove.statusName,
    owner: personOut(plan.firstMove.assignee),
    holdsUp: plan.firstMove.holds,
    outsideTheRelease: plan.targets > 1 && plan.firstMove.outside,
    provenByTeamworkGraph: plan.firstMove.fromGraph,
  },
  steps: plan.steps.map((s) => ({ step: s.step, workItems: s.items.map((i) => ({ issueKey: i.key, summary: i.summary, owner: personOut(i.assignee), waitsOn: i.waitsOn })) })),
  circularWaits: plan.cycles,
  chainCutShort: plan.truncated,
});
const pathOut = (path) => path.map((m, i) => ({ move: i + 1, action: m.action, issueKey: m.subject, readinessAfter: m.scoreAfter, verdictAfter: m.verdictAfter }));

async function briefFor(payload, context, tool) {
  const issueKey = cleanKey(input(payload, 'issueKey'));
  if (!ISSUE_KEY.test(issueKey)) return { error: invalid('issueKey must look like PROJ-123') };
  const started = Date.now();
  const brief = await readiness({ issueKey, ...(await site(payload, context)) });
  log('ACTION', { tool, error: brief.error || null, score: brief.score ?? null, gaps: brief.gaps?.length ?? null, graphObjects: brief.source?.graphObjects ?? null, ms: Date.now() - started });
  return brief.error ? { error: { error: brief.error, issueKey } } : { brief, issueKey };
}

/** The record as an agent may see it, without the account id and the guard's own bookkeeping. */
function publicDecision(decision) {
  if (!decision) return decision;
  const { byId, baseline, ...rest } = decision;
  return rest;
}

export async function getShipReadiness(payload, context) {
  const { brief, error } = await briefFor(payload, context, 'getShipReadiness');
  if (error) return error;
  return {
    issueKey: brief.issueKey,
    summary: brief.summary,
    readiness: brief.score,
    verdict: brief.verdict,
    headline: brief.headline,
    readyToShip: brief.verdict === 'ready',
    // Kept for agents written against the first version of this tool.
    confidence: brief.score,
    confidenceLabel: brief.verdict === 'ready' ? 'high' : brief.verdict === 'almost' ? 'medium' : 'low',
    freshness: brief.freshness,
    openGaps: brief.openGaps,
    acceptedRisks: brief.waivedGaps,
    topGaps: brief.gaps.filter((g) => !g.waiver).slice(0, 5).map(gapOut),
    contextSignals: `${brief.signalsFound} of ${brief.signals.length}`,
    evidenceCount: brief.evidence.length,
    evidenceFromTeamworkGraph: brief.evidence.filter((e) => e.fromGraph).length,
    lastDecision: publicDecision(brief.decision),
    // Null when nothing was decided, the decision was to hold, or it predates this check.
    decisionHolds: brief.decisionCheck ? brief.decisionCheck.holds : null,
    decisionBrokenBy: (brief.decisionCheck?.brokenBy || []).map((b) => b.detail),
    firstMove: brief.plan.firstMove?.key || null,
  };
}

export async function listContextGaps(payload, context) {
  const { brief, issueKey, error } = await briefFor(payload, context, 'listContextGaps');
  if (error) return error;
  return { issueKey, readiness: brief.score, verdict: brief.verdict, gapCount: brief.gaps.length, gaps: brief.gaps.map(gapOut) };
}

export async function explainEvidence(payload, context) {
  const { brief, issueKey, error } = await briefFor(payload, context, 'explainEvidence');
  if (error) return error;
  return {
    issueKey,
    signals: brief.signals.map((s) => ({ signal: s.label, found: s.found, detail: s.detail, fromTeamworkGraph: s.fromGraph })),
    evidence: brief.evidence.map((e) => ({ id: e.id, kind: e.kind, title: e.title, summary: e.summary, source: e.fromGraph ? 'teamwork-graph' : 'jira', url: e.url })),
  };
}

async function releaseFor(payload, context, tool) {
  const projectKey = cleanKey(input(payload, 'projectKey'));
  const versionName = input(payload, 'versionName').slice(0, 255);
  if (!PROJECT_KEY.test(projectKey)) return { error: invalid('projectKey must look like PROJ') };
  const started = Date.now();
  const release = await getReleaseReadiness({ projectKey, versionName: versionName || null, ...(await site(payload, context)) });
  log('ACTION', { tool, error: release.error || null, issues: release.briefs?.length ?? null, ms: Date.now() - started });
  if (release.error) return { error: { error: release.error, projectKey, versionName } };
  if (release.summary.total === 0) {
    return { error: { projectKey, versionName: versionName || null, empty: true, message: versionName ? `No work items carry the fix version ${versionName} in ${projectKey}.` : `No work items in ${projectKey} carry an unreleased fix version. Name a fix version, or check single work items instead.` } };
  }
  return { release, projectKey, versionName: release.versionName || 'all unreleased versions' };
}

export async function getReleaseReadinessAction(payload, context) {
  const { release, projectKey, versionName, error } = await releaseFor(payload, context, 'getReleaseReadiness');
  if (error) return error;
  return {
    projectKey,
    versionName,
    ...release.summary,
    startWith: release.plan.headline,
    truncated: release.truncated,
    workItems: release.briefs.map((b) => ({ issueKey: b.issueKey, summary: b.summary, readiness: b.score, verdict: b.verdict, topGap: b.gaps.find((g) => !g.waiver)?.title || null, openGaps: b.openGaps, decisionHolds: b.decisionCheck ? b.decisionCheck.holds : null })),
  };
}

/** What to do first, for one work item or, when a project is named, for a whole release. */
export async function getShipPlan(payload, context) {
  if (given(payload, 'projectKey') && !given(payload, 'issueKey')) {
    const { release, projectKey, versionName, error } = await releaseFor(payload, context, 'getShipPlan');
    if (error) return error;
    return { projectKey, versionName, readiness: release.summary.score, verdict: release.summary.verdict, ...planOut(release.plan) };
  }
  const { brief, issueKey, error } = await briefFor(payload, context, 'getShipPlan');
  if (error) return error;
  return { issueKey, readiness: brief.score, verdict: brief.verdict, ...planOut(brief.plan), pathToReady: pathOut(brief.path) };
}

export async function createGapTaskAction(payload, context) {
  const issueKey = cleanKey(input(payload, 'issueKey'));
  const gapCode = cleanKey(input(payload, 'gapCode'));
  if (!ISSUE_KEY.test(issueKey) || !GAP_CODE.test(gapCode)) return invalid('issueKey and gapCode are required');
  try {
    const brief = await readiness({ issueKey, ...(await site(payload, context)) });
    if (brief.error) return { error: brief.error, issueKey };
    const gap = brief.gaps.find((g) => g.code === gapCode);
    const result = await createGapTaskOnce({
      issueKey,
      projectKey: brief.projectKey,
      gapCode,
      summary: `Context Readiness follow up, ${gap ? gap.title : gapCode}`,
      description: `${gap ? gap.detail : `Gap ${gapCode}.`}\n\nRaised from the Context Readiness brief for ${issueKey}.`,
    });
    log('ACTION', { tool: 'createGapTask', created: result.created, idempotent: result.idempotent });
    return { issueKey, gapCode, created: result.created, linkedIssueKey: result.linkedIssueKey, linked: result.linked, idempotent: result.idempotent };
  } catch (e) {
    return { error: 'CREATE_FAILED', detail: String(e).slice(0, 200) };
  }
}

export async function recordShipDecisionAction(payload, context) {
  const issueKey = cleanKey(input(payload, 'issueKey'));
  const decision = input(payload, 'decision').toLowerCase();
  if (!ISSUE_KEY.test(issueKey) || !['ship', 'hold'].includes(decision)) return invalid('issueKey is required and decision must be ship or hold');
  try {
    const result = await recordDecision({ issueKey, decision, note: input(payload, 'note'), ...(await site(payload, context)) });
    log('ACTION', { tool: 'recordShipDecision', error: result.error || null, recorded: result.recorded ?? null });
    return result.error ? { error: result.error, issueKey } : { ...result, decision: publicDecision(result.decision) };
  } catch (e) {
    return { error: 'RECORD_FAILED', detail: String(e).slice(0, 200) };
  }
}
