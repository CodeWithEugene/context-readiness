import Resolver from '@forge/resolver';
import api, { route } from '@forge/api';
import { readinessFor } from './shared.js';
import { queryGraph, graphError } from '../services/teamworkGraph.js';

const userAri = (accountId) => (accountId ? `ari:cloud:identity::user/${accountId}` : null);

const resolver = new Resolver();

resolver.define('getVersionReadiness', async (req) => {
  console.log('VERSION_READINESS_REQ ' + JSON.stringify(req.payload || {}).slice(0, 200));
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

resolver.define('getCapabilityStatus', async () => {
  const status = { graph: false, jira: false, confluence: false, agent: true, mcp: true };
  try {
    const self = await api.asUser().requestJira(route`/rest/api/3/myself`);
    status.jira = self.ok;
    if (self.ok) {
      const me = await self.json();
      const graph = await queryGraph(
        'query contextreadiness_capability($userId: ID!) { atlassianUserInTeams(userId: $userId, first: 1) { edges { node { ... on AtlassianTeam { id } } } } }',
        { userId: userAri(me.accountId) }
      );
      const ok = graph.status === 200 && !graphError(graph.json);
      status.graph = ok;
      status.confluence = ok;
    }
  } catch (e) {
    status.jira = false;
  }
  return status;
});

resolver.define('getText', () => 'Context Readiness');

export const handler = resolver.getDefinitions();
