import Resolver from '@forge/resolver';
import { readinessFor, createTaskForGap } from './shared.js';

const resolver = new Resolver();

resolver.define('getReadiness', async (req) => {
  const start = Date.now();
  const brief = await readinessFor(req);
  console.log('GET_READINESS ' + JSON.stringify({
    issueKey: brief.issueKey || null,
    error: brief.error || null,
    gaps: brief.gaps ? brief.gaps.length : 0,
    confidence: brief.confidence ?? null,
    freshness: brief.freshness || null,
    ms: Date.now() - start,
  }));
  return brief;
});

resolver.define('createGapTask', async (req) => {
  const { issueKey, gapCode, summary, description } = req.payload || {};
  if (!issueKey || !/^[A-Z][A-Z0-9_]*-\d+$/.test(issueKey)) return { error: 'INVALID_ACTION' };
  if (!gapCode || !/^[A-Z_]+$/.test(gapCode)) return { error: 'INVALID_ACTION' };
  try {
    const result = await createTaskForGap({ issueKey, gapCode, summary, description });
    console.log('CREATE_GAP_TASK ' + JSON.stringify({ issueKey, gapCode, created: result.created, linked: result.linked }));
    return result;
  } catch (e) {
    console.log('CREATE_GAP_TASK_ERROR ' + String(e).slice(0, 200));
    return { error: 'CREATE_FAILED', detail: String(e).slice(0, 200) };
  }
});

resolver.define('getText', () => 'Context Readiness');

export const handler = resolver.getDefinitions();

