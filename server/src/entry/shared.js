import { randomUUID } from 'node:crypto';
import { getReadinessBrief, getCachedBrief, createGapTaskOnce } from '../services/readiness.js';
import { createLinkedTask } from '../services/jira.js';

export const CLOUD_ID = process.env.CLOUD_ID || 'e599020b-42ff-49d7-943b-cf58d4a16cdc';

export async function readinessFor(req, issueKeyOverride) {
  const ctx = req.context || {};
  const issue = ctx.extension?.issue;
  const accountId = ctx.accountId || ctx.extension?.account?.accountId;
  const issueKey = issueKeyOverride || issue?.key;
  if (!issueKey) return { error: 'ISSUE_NOT_FOUND', requestId: randomUUID() };
  const requestId = randomUUID();
  const cached = await getCachedBrief(issueKey);
  const fresh = await getReadinessBrief({ issueKey, cloudId: CLOUD_ID, accountId, requestId });
  if (fresh.error && cached) return { ...cached, fromCache: true, requestId };
  return fresh;
}

export async function createTaskForGap({ issueKey, gapCode, summary, description }) {
  const projectKey = issueKey.split('-')[0];
  return createGapTaskOnce({
    installationId: CLOUD_ID,
    issueKey,
    projectKey,
    gapCode,
    summary,
    description,
    createLinkedTask,
  });
}
