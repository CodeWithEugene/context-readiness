import { readinessFor, createTaskForGap } from './shared.js';

const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/;

// Rovo passes action inputs at the top level of the first argument,
// Forge UI invokes pass them under payload. Support both.
function readIssueKey(req) {
  const candidates = [req && req.issueKey, req && req.payload && req.payload.issueKey, req && req.inputs && req.inputs.issueKey];
  return String(candidates.find((c) => typeof c === 'string' && c.trim()) || '');
}

function readGapCode(req) {
  const candidates = [req && req.gapCode, req && req.payload && req.payload.gapCode, req && req.inputs && req.inputs.gapCode];
  return String(candidates.find((c) => typeof c === 'string' && c.trim()) || '');
}

function fakeReq(issueKey) {
  return { context: { extension: { issue: { key: issueKey } } }, payload: {} };
}

export async function getShipReadiness(req, context) {
  const issueKey = readIssueKey(req).toUpperCase().trim();
  if (!ISSUE_KEY.test(issueKey)) return { error: 'INVALID_ACTION', detail: 'issueKey must look like PROJ-123' };
  const brief = await readinessFor(fakeReq(issueKey), issueKey);
  if (brief.error) return { error: brief.error, issueKey };
  return {
    issueKey: brief.issueKey,
    summary: brief.summary || '',
    confidence: brief.confidence,
    confidenceLabel: brief.confidenceLabel,
    freshness: brief.freshness,
    readyToShip: brief.gaps.length === 0,
    topGaps: brief.gaps.slice(0, 5).map((g) => ({ code: g.code, severity: g.severity, title: g.title, detail: g.detail, suggestedAction: g.suggestedAction })),
    evidenceCount: brief.evidence.length,
  };
}

export async function listContextGaps(req) {
  const issueKey = readIssueKey(req).toUpperCase().trim();
  if (!ISSUE_KEY.test(issueKey)) return { error: 'INVALID_ACTION', detail: 'issueKey must look like PROJ-123' };
  const brief = await readinessFor(fakeReq(issueKey), issueKey);
  if (brief.error) return { error: brief.error, issueKey };
  return {
    issueKey,
    gapCount: brief.gaps.length,
    gaps: brief.gaps.map((g) => ({ code: g.code, severity: g.severity, title: g.title, detail: g.detail, suggestedAction: g.suggestedAction, evidenceIds: g.evidenceIds })),
  };
}

export async function explainEvidence(req) {
  const issueKey = readIssueKey(req).toUpperCase().trim();
  if (!ISSUE_KEY.test(issueKey)) return { error: 'INVALID_ACTION', detail: 'issueKey must look like PROJ-123' };
  const brief = await readinessFor(fakeReq(issueKey), issueKey);
  if (brief.error) return { error: brief.error, issueKey };
  return {
    issueKey,
    evidence: brief.evidence.map((e) => ({ id: e.id, kind: e.kind, title: e.title, summary: e.summary, sourceType: e.sourceType, sourceId: e.sourceId, url: e.url })),
  };
}

export async function createGapTaskAction(req) {
  const issueKey = readIssueKey(req).toUpperCase().trim();
  const gapCode = readGapCode(req).toUpperCase().trim();
  if (!ISSUE_KEY.test(issueKey) || !/^[A-Z_]+$/.test(gapCode)) return { error: 'INVALID_ACTION', detail: 'issueKey and gapCode are required' };
  try {
    const result = await createTaskForGap({
      issueKey,
      gapCode,
      summary: `Context Readiness follow up, ${gapCode}`,
      description: `Raised from the Context Readiness readiness brief for ${issueKey}, gap ${gapCode}.`,
    });
    return { issueKey, gapCode, created: result.created, linkedIssueKey: result.linkedIssueKey, linked: result.linked, idempotent: result.idempotent };
  } catch (e) {
    return { error: 'CREATE_FAILED', detail: String(e).slice(0, 200) };
  }
}
