import * as jira from './jira.js';

export const SAMPLE_LABEL = 'context-readiness-sample';

/**
 * Create a small, realistic release in a project so a fresh site shows value in one click.
 * The main work item is blocked by a fix nobody owns, which is itself blocked by a task
 * that only shows up one hop away. The feature flag waits on the rollout, so that hidden task
 * holds up three of the five. Running it again returns the same work items.
 */
export async function seedSample({ projectKey }) {
  const existing = await jira.search(`project = "${projectKey}" AND labels = "${SAMPLE_LABEL}" ORDER BY created ASC`, { maxResults: 10 });
  if (existing.issues.length > 0) {
    return { projectKey, created: false, mainKey: existing.issues[0].key, keys: existing.issues.map((i) => i.key) };
  }
  const [me, issueType] = await Promise.all([jira.getMyself(), jira.pickIssueType(projectKey)]);
  const make = (summary, description, extra = {}) => jira.createIssue({ projectKey, summary, description, labels: [SAMPLE_LABEL], issueType, ...extra });

  const main = await make('Checkout v2 rollout', 'Roll the new checkout flow out to every customer. Sample work item created by Context Readiness.', { assigneeId: me?.accountId });
  const [blocker, hidden, notes, flag] = await Promise.all([
    make('Fix payment retry bug', 'Retries double charge a small share of cards. Must be fixed before the rollout.'),
    make('Rotate payment gateway credentials', 'The retry fix needs the new gateway credentials.', { assigneeId: me?.accountId }),
    make('Write release notes for checkout v2', 'Customer facing notes for the release.', { assigneeId: me?.accountId }),
    make('Enable the checkout v2 feature flag in production', 'Flip the flag once the rollout is approved.'),
  ]);
  await Promise.all([
    jira.linkIssues(blocker.key, main.key, true),
    jira.linkIssues(hidden.key, blocker.key, true),
    jira.linkIssues(main.key, flag.key, true),
    jira.linkIssues(main.key, notes.key),
    jira.addComment(main.key, 'Do we have a rollback plan if the payment gateway rejects the new flow?'),
  ]);
  await jira.markDone(notes.key);
  return { projectKey, created: true, mainKey: main.key, keys: [main.key, blocker.key, hidden.key, notes.key, flag.key] };
}
