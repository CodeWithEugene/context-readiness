import Resolver from '@forge/resolver';
import * as jira from '../services/jira.js';
import { getReleaseReadiness, readiness } from '../services/readiness.js';
import { seedSample } from '../services/sample.js';
import { invocation, appId, cleanKey, log, ISSUE_KEY, PROJECT_KEY } from './shared.js';

const resolver = new Resolver();
const define = (name, fn) => resolver.define(name, async (req) => {
  const started = Date.now();
  try {
    const result = await fn(req.payload || {}, await invocation(req.context));
    log('GLOBAL', { call: name, error: result?.error || null, ms: Date.now() - started });
    return result;
  } catch (e) {
    log('GLOBAL_ERROR', { call: name, detail: String(e).slice(0, 200) });
    return { error: 'ACTION_FAILED', detail: String(e).slice(0, 200) };
  }
});

define('getProjects', async () => ({ projects: await jira.listProjects(), mcpEndpoint: appId() ? `https://mcp.atlassian.com/forge/${appId()}` : null }));

define('getVersions', async ({ projectKey }) => {
  if (!PROJECT_KEY.test(cleanKey(projectKey))) return { error: 'INVALID_INPUT' };
  return { versions: (await jira.listVersions(cleanKey(projectKey))).filter((v) => !v.released) };
});

define('getReleaseReadiness', async ({ projectKey, versionName, issueKeys }, site) => {
  if (!PROJECT_KEY.test(cleanKey(projectKey))) return { error: 'INVALID_INPUT' };
  // The sample release has no fix version, so it is checked by its work item keys.
  const keys = Array.isArray(issueKeys) ? issueKeys.map(cleanKey).filter((k) => ISSUE_KEY.test(k)).slice(0, 20) : null;
  return getReleaseReadiness({ projectKey: cleanKey(projectKey), versionName: versionName ? String(versionName).slice(0, 255) : null, issueKeys: keys, ...site });
});

define('seedSample', async ({ projectKey }) => {
  if (!PROJECT_KEY.test(cleanKey(projectKey))) return { error: 'INVALID_INPUT' };
  return seedSample({ projectKey: cleanKey(projectKey) });
});

/** What each context source returned for one work item, so an admin can see the graph is really wired. */
define('checkSources', async ({ issueKey }, site) => {
  const key = cleanKey(issueKey);
  if (!ISSUE_KEY.test(key)) return { error: 'INVALID_INPUT' };
  const brief = await readiness({ issueKey: key, ...site });
  if (brief.error) return brief;
  return {
    issueKey: key,
    siteResolved: !!site.cloudId,
    score: brief.score,
    verdict: brief.verdict,
    signals: brief.signals,
    graphObjects: brief.source.graphObjects,
    objectsFound: brief.source.objectsFound,
    notes: brief.graphErrors,
    durationMs: brief.durationMs,
  };
});

export const handler = resolver.getDefinitions();
