import Resolver from '@forge/resolver';
import { readinessFor } from './shared.js';

const resolver = new Resolver();

resolver.define('getVersionReadiness', async (req) => {
  const keys = (req.payload?.issueKeys || []).filter((k) => /^[A-Z][A-Z0-9_]*-\d+$/.test(k)).slice(0, 10);
  const briefs = [];
  for (const key of keys) {
    briefs.push(await readinessFor(req, key));
  }
  const total = briefs.filter((b) => !b.error).length;
  const ready = briefs.filter((b) => !b.error && b.gaps.length === 0).length;
  const avg = total ? Math.round(briefs.filter((b) => !b.error).reduce((a, b) => a + b.confidence, 0) / total) : 0;
  return { briefs, summary: { total, ready, averageConfidence: avg } };
});

resolver.define('getText', () => 'Context Compass');

export const handler = resolver.getDefinitions();

resolver.define('getCapabilityStatus', async () => {
  return { graph: true, jira: true, confluence: true, agent: false, mcp: false };
});
