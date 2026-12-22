// Jira tells the app when work changes. This handler lets the decision guard look at what that change means.
import { guard } from '../services/readiness.js';
import { log } from './shared.js';

export async function onChange(event) {
  const started = Date.now();
  const outcomes = Object.values(await guard.onEvent(event));
  log('GUARD', { event: event?.eventType, decisions: outcomes.length, outcomes, ms: Date.now() - started });
}
