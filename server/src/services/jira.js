import { AsyncLocalStorage } from 'node:async_hooks';
import api, { route } from '@forge/api';

const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };
export const RECORD_PROPERTY = 'context-readiness';
const ISSUE_FIELDS = 'summary,issuetype,status,assignee,reporter,labels,issuelinks,subtasks,parent,duedate,fixVersions,project';

const actor = new AsyncLocalStorage();
/** Run `fn` with every Jira call made by the app. An event has no user, so the decision guard needs this. Nothing else does. */
export const asApp = (fn) => actor.run('app', fn);
const jira = () => (actor.getStore() === 'app' ? api.asApp() : api.asUser());
const text = (value) => ({ type: 'doc', version: 1, content: String(value || '').split('\n\n').map((p) => ({ type: 'paragraph', content: p ? [{ type: 'text', text: p }] : [] })) });

async function fail(res, what) {
  const body = await res.text().catch(() => '');
  return new Error(`${what} failed ${res.status}: ${body.slice(0, 200)}`);
}

export async function getIssue(issueKey) {
  const res = await jira().requestJira(route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS}&properties=${RECORD_PROPERTY}`);
  if (!res.ok) return { status: res.status, issue: null };
  return { status: res.status, issue: await res.json() };
}

export async function getComments(issueKey) {
  const res = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/comment?maxResults=50&orderBy=-created`);
  if (!res.ok) return [];
  const json = await res.json();
  return (json.comments || []).map((c) => ({ id: String(c.id), author: c.author?.displayName || '', body: c.body, createdAt: c.created || '' }));
}

/** Pages and documents linked to the issue, the place a decision is usually written down. */
export async function getRemoteLinks(issueKey) {
  const res = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`);
  return res.ok ? res.json() : [];
}

export async function getRecord(issueKey) {
  const res = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${RECORD_PROPERTY}`);
  if (!res.ok) return null;
  return (await res.json()).value || null;
}

export async function setRecord(issueKey, value) {
  const res = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/properties/${RECORD_PROPERTY}`, { method: 'PUT', headers: JSON_HEADERS, body: JSON.stringify(value) });
  if (!res.ok) throw await fail(res, 'save record');
}

export async function getMyself() {
  const res = await jira().requestJira(route`/rest/api/3/myself`);
  if (!res.ok) return null;
  const me = await res.json();
  return { accountId: me.accountId, displayName: me.displayName || '' };
}

const inline = (part) => (typeof part === 'string' ? { type: 'text', text: part } : { type: 'mention', attrs: { id: part.mention, text: `@${part.name}` } });

/** `body` is plain text, or paragraphs made of text and mentions. */
export async function addComment(issueKey, body) {
  const doc = Array.isArray(body) ? { type: 'doc', version: 1, content: body.map((p) => ({ type: 'paragraph', content: p.map(inline) })) } : text(body);
  const res = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/comment`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ body: doc }) });
  if (!res.ok) throw await fail(res, 'add comment');
  return (await res.json()).id;
}

/** Task when the project has it, otherwise the first standard work type the project allows. */
export async function pickIssueType(projectKey) {
  const res = await jira().requestJira(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
  if (!res.ok) return { name: 'Task' };
  const types = ((await res.json()).issueTypes || []).filter((t) => !t.subtask && t.hierarchyLevel === 0);
  const chosen = types.find((t) => t.name === 'Task') || types.find((t) => !/epic/i.test(t.name)) || types[0];
  return chosen ? { id: chosen.id } : { name: 'Task' };
}

export async function createIssue({ projectKey, summary, description, labels = [], issueType, assigneeId }) {
  const fields = { project: { key: projectKey }, summary, description: text(description), issuetype: issueType || (await pickIssueType(projectKey)), labels };
  if (assigneeId) fields.assignee = { accountId: assigneeId };
  const res = await jira().requestJira(route`/rest/api/3/issue`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ fields }) });
  if (!res.ok) throw await fail(res, 'create issue');
  return res.json();
}

/** Link two issues. With `blocks`, the first blocks the second. Falls back to a plain relation. */
export async function linkIssues(fromKey, toKey, blocks = false) {
  for (const name of blocks ? ['Blocks', 'Relates'] : ['Relates']) {
    const res = await jira().requestJira(route`/rest/api/3/issueLink`, {
      method: 'POST',
      headers: JSON_HEADERS,
      body: JSON.stringify({ type: { name }, inwardIssue: { key: fromKey }, outwardIssue: { key: toKey } }),
    });
    if (res.ok) return true;
  }
  return false;
}

export async function createLinkedTask({ projectKey, issueKey, summary, description, descriptionLabel }) {
  const created = await createIssue({ projectKey, summary, description, labels: descriptionLabel ? [descriptionLabel] : [] });
  return { key: created.key, linked: await linkIssues(issueKey, created.key) };
}

export async function search(jql, { fields = 'summary,status', maxResults = 20 } = {}) {
  const res = await jira().requestJira(route`/rest/api/3/search/jql?jql=${jql}&maxResults=${maxResults}&fields=${fields}`);
  if (!res.ok) return { ok: false, status: res.status, issues: [] };
  return { ok: true, status: res.status, issues: (await res.json()).issues || [] };
}

/** Many work items at once, straight from Jira rather than the search index, which lags behind a change. */
export async function readIssues(keys) {
  const res = await jira().requestJira(route`/rest/api/3/issue/bulkfetch`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ issueIdsOrKeys: keys, fields: ['summary', 'status', 'assignee', 'issuelinks'] }) });
  if (!res.ok) throw await fail(res, 'read work items');
  return (await res.json()).issues || [];
}

/**
 * Find an existing task created for the same issue and gap by its idempotency label.
 * The label lives in Jira, so it holds across the panel, Rovo and MCP, which do not share app storage.
 */
export async function findTaskByLabel(projectKey, label) {
  const { issues } = await search(`project = "${projectKey}" AND labels = "${label}" ORDER BY created ASC`, { maxResults: 1 });
  return issues[0] ? { key: issues[0].key, summary: issues[0].fields?.summary || '' } : null;
}

export async function listProjects() {
  const res = await jira().requestJira(route`/rest/api/3/project/search?maxResults=50&orderBy=name`);
  if (!res.ok) return [];
  return ((await res.json()).values || []).map((p) => ({ key: p.key, name: p.name }));
}

export async function listVersions(projectKey) {
  const res = await jira().requestJira(route`/rest/api/3/project/${projectKey}/versions`);
  if (!res.ok) return [];
  return (await res.json()).filter((v) => !v.archived).map((v) => ({ id: String(v.id), name: v.name, released: !!v.released, releaseDate: v.releaseDate || null }));
}

/** Move an issue to the first status in the Done category. Returns false when the workflow has none in reach. */
export async function markDone(issueKey) {
  const res = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`);
  if (!res.ok) return false;
  const done = ((await res.json()).transitions || []).find((t) => t.to?.statusCategory?.key === 'done');
  if (!done) return false;
  // Some workflows ask for a resolution on the way to Done, so retry with one.
  for (const fields of [undefined, { resolution: { name: 'Done' } }]) {
    const moved = await jira().requestJira(route`/rest/api/3/issue/${issueKey}/transitions`, { method: 'POST', headers: JSON_HEADERS, body: JSON.stringify({ transition: { id: done.id }, fields }) });
    if (moved.ok) return true;
  }
  return false;
}
