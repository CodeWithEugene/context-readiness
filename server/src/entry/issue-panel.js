import Resolver from '@forge/resolver';
import { ISSUE_GOALS_QUERY, ISSUE_HIERARCHY_QUERY, ISSUE_COMMENTS_QUERY, USER_TEAMS_QUERY, USER_WORK_QUERY, queryGraph } from '../services/teamworkGraph.js';

const resolver = new Resolver();

const projectAri = (key) => `ari:cloud:jira::site/${'unused'}`;

resolver.define('spikeGraph', async (req) => {
  console.log('SPIKE_ENTER ' + JSON.stringify({ hasContext: !!req.context, ext: req.context && req.context.extension ? Object.keys(req.context.extension) : null }));
  const issue = req.context?.extension?.issue;
  const key = issue?.key;
  const id = issue?.id;
  if (!key || !id) return { error: 'no issue context', context: req.context };
  const CLOUD_ID = 'e599020b-42ff-49d7-943b-cf58d4a16cdc';
  const issueAri = `ari:cloud:jira:${CLOUD_ID}:issue/${id}`;
  const out = { key, id, issueAri, queries: {} };
  const userAri = 'ari:cloud:identity::user/712020:ea4da620-dfa6-44ab-a28e-d64c2f9673b4';
  for (const [name, q, vars] of [
    ['userTeams', USER_TEAMS_QUERY, { userId: userAri }],
    ['userWork', USER_WORK_QUERY, { userId: userAri }],
    ['goals', ISSUE_GOALS_QUERY, { id: issueAri }],
    ['hierarchy', ISSUE_HIERARCHY_QUERY, { id: issueAri }],
    ['comments', ISSUE_COMMENTS_QUERY, { id: issueAri }],
  ]) {
    try {
      out.queries[name] = await queryGraph(q, vars);
    } catch (e) {
      out.queries[name] = { error: String(e && e.message ? e.message : e) };
    }
  }
  console.log('SPIKE_RESULT ' + JSON.stringify(out));
  return out;
});

resolver.define('getText', () => 'Context Compass');

export const handler = resolver.getDefinitions();
