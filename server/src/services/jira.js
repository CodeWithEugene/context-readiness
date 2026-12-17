import api, { route } from '@forge/api';

export async function getIssue(issueKey) {
  const res = await api.asUser().requestJira(
    route`/rest/api/3/issue/${issueKey}?fields=summary,issuetype,status,assignee,reporter,labels,issuelinks`
  );
  if (res.status === 404 || res.status === 403 || !res.ok) return { status: res.status, issue: null };
  const issue = await res.json();
  return { status: res.status, issue };
}

export async function getComments(issueKey) {
  const res = await api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/comment?maxResults=50`);
  if (!res.ok) return [];
  const json = await res.json();
  return (json.comments || []).map((c) => ({
    id: String(c.id),
    author: c.author?.displayName || '',
    body: c.body || '',
    createdAt: c.created || '',
  }));
}

export async function createLinkedTask({ projectKey, issueKey, summary, description, linkType = 'Relates', descriptionLabel }) {
  const createRes = await api.asUser().requestJira(route`/rest/api/3/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      fields: {
        project: { key: projectKey },
        summary,
        description: {
          type: 'doc',
          version: 1,
          content: [{ type: 'paragraph', content: [{ type: 'text', text: description || '' }] }],
        },
        issuetype: { name: 'Task' },
        labels: descriptionLabel ? [descriptionLabel] : [],
      },
    }),
  });
  if (!createRes.ok) {
    const body = await createRes.text();
    throw new Error(`create issue failed ${createRes.status}: ${body.slice(0, 200)}`);
  }
  const created = await createRes.json();
  const linkRes = await api.asUser().requestJira(route`/rest/api/3/issueLink`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: { name: linkType },
      inwardIssue: { key: issueKey },
      outwardIssue: { key: created.key },
    }),
  });
  if (!linkRes.ok) {
    const body = await linkRes.text();
    return { key: created.key, linked: false, error: `link failed ${linkRes.status}: ${body.slice(0, 120)}` };
  }
  return { key: created.key, linked: true };
}

/**
 * Find an existing task created for the same issue and gap by its idempotency label.
 * This makes creation idempotent across products and installations, not just within one KVS partition.
 */
export async function findTaskByLabel(projectKey, label) {
  const jql = `project = "${projectKey}" AND labels = "${label}" ORDER BY created ASC`;
  const res = await api.asUser().requestJira(
    route`/rest/api/3/search/jql?jql=${jql}&maxResults=1&fields=summary,labels,status`
  );
  if (!res.ok) return null;
  const json = await res.json();
  const issue = (json.issues || [])[0];
  return issue ? { key: issue.key, summary: issue.fields?.summary || '' } : null;
}
