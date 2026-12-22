import { randomUUID } from 'node:crypto';
import { getAppContext } from '@forge/api';
import { kvs } from '@forge/kvs';
import { resolveCloudId } from '../services/snapshot.js';

export const ISSUE_KEY = /^[A-Z][A-Z0-9_]{1,19}-\d{1,9}$/;
export const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,19}$/;
export const GAP_CODE = /^[A-Z_]{3,40}$/;
export const GAP_ID = /^[A-Z_]{3,40}(:[A-Za-z0-9:\/._-]{1,200})?$/;

const SITE_KEY = 'site:cloudId';

/**
 * The site this invocation runs on. A UI resolver carries it on the request context,
 * a Rovo action carries it in the payload, and the app context may know it.
 * An Atlassian MCP call can carry none of these, so the last site id seen is kept in app storage,
 * which is private to this installation and therefore to this one site.
 */
export async function invocation(...contexts) {
  let appContext = null;
  try { appContext = getAppContext(); } catch { appContext = null; }
  let cloudId = resolveCloudId(...contexts, appContext);
  if (cloudId) await kvs.set(SITE_KEY, cloudId).catch(() => null);
  else cloudId = await kvs.get(SITE_KEY).catch(() => null);
  const accountId = contexts.map((c) => c?.accountId || c?.principal?.accountId).find((id) => typeof id === 'string' && id) || null;
  return { cloudId: cloudId || null, accountId, requestId: randomUUID() };
}

/** This app's id, which is also the last part of its Atlassian MCP endpoint. */
export function appId() {
  try { return getAppContext().appAri.appId; } catch { return null; }
}

export const cleanKey = (value) => String(value || '').trim().toUpperCase();

/** One line per invocation, with counts and timings only. Never a summary, a comment or a name. */
export function log(event, fields) {
  console.log(`${event} ${JSON.stringify(fields)}`);
}
