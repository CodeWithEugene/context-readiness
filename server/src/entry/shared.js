import { randomUUID } from 'node:crypto';
import { getAppContext } from '@forge/api';
import { resolveCloudId } from '../services/snapshot.js';

export const ISSUE_KEY = /^[A-Z][A-Z0-9_]{1,19}-\d{1,9}$/;
export const PROJECT_KEY = /^[A-Z][A-Z0-9_]{1,19}$/;
export const GAP_CODE = /^[A-Z_]{3,40}$/;
export const GAP_ID = /^[A-Z_]{3,40}(:[A-Za-z0-9:\/._-]{1,200})?$/;

/**
 * The site this invocation runs on. A UI resolver carries it on the request context,
 * a Rovo or MCP action carries it in the payload, and the app context knows it as a last resort.
 */
export function invocation(...contexts) {
  let appContext = null;
  try { appContext = getAppContext(); } catch { appContext = null; }
  return { cloudId: resolveCloudId(...contexts, appContext), requestId: randomUUID() };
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
