// Watches ship decisions. When a serious gap opens that nobody knew about at the decision,
// the person who made it is told once, on the work item. Storage, briefs and comments are passed in,
// so races and failures can be tested without Forge.

const ID = /^\d{1,19}$/;
/** Changes that can open a serious gap. Everything else is ignored before any storage is read. */
const RELEVANT = new Set(['status', 'assignee', 'labels', 'link', 'issuelinks', 'resolution']);

const guardKey = (issueKey) => `guard:${issueKey}`;
const watchPrefix = (id) => `watch:${id}:`;
const projectOf = (key) => key.slice(0, key.lastIndexOf('-'));

/** The work items an event is about, or none when the change cannot matter. */
export function watchedIds(event) {
  const items = event?.changelog?.items;
  if (event?.issue && Array.isArray(items) && !items.some((i) => RELEVANT.has(String(i?.field || '').toLowerCase()))) return [];
  return [event?.issue?.id, event?.sourceIssueId, event?.destinationIssueId].map(String).filter((id) => ID.test(id));
}

/**
 * What the alert says. The app can see work the readers of this comment cannot,
 * so a work item in another project is never named and no summary is ever quoted.
 */
export function alertParagraphs({ issueKey, guard, brokenBy }) {
  const lines = brokenBy.slice(0, 5).map(({ gapId, title }) => {
    const subject = /^(?:BLOCKED_BY_OPEN|HIDDEN_BLOCKER):(.+)$/.exec(gapId)?.[1];
    if (!subject) return `${title}.`;
    return `${title}, ${projectOf(subject) === projectOf(issueKey) ? subject : 'a work item in another project'}.`;
  });
  return [
    ['Context Readiness alert. The ship decision on this work item no longer holds', ...(guard.byId ? [', ', { mention: guard.byId, name: guard.by }] : []), '.'],
    [`New since the decision at ${guard.score} of 100. ${lines.join(' ')}`],
    ['Open Context Readiness on this work item for the path back to ready, or record a new decision.'],
  ];
}

export function createGuard({ store, briefAsApp, comment, hash }) {
  const watchAll = (issueKey, ids) => Promise.all(ids.filter((id) => ID.test(id)).map((id) => store.set(`${watchPrefix(id)}${issueKey}`, { issueKey })));

  /** Start to watch a ship decision. The app may see more than the decider did, so both views count as known. */
  async function arm({ issueKey, decision }) {
    const { brief, watch } = await briefAsApp(issueKey, null);
    if (brief.error) throw new Error(`the app could not read ${issueKey}, ${brief.error}`);
    const baseline = [...new Set([...decision.baseline, ...brief.gaps.map((g) => g.id)])];
    await store.set(guardKey(issueKey), { at: decision.at, by: decision.by, byId: decision.byId, score: decision.score, baseline });
    await watchAll(issueKey, watch);
    return { watched: watch.length };
  }

  const disarm = (issueKey) => store.remove(guardKey(issueKey));

  async function check(issueKey) {
    const guard = await store.get(guardKey(issueKey));
    if (!guard) return 'unwatched';
    const { brief, watch } = await briefAsApp(issueKey, { decision: 'ship', baseline: guard.baseline });
    if (brief.error) return 'unreadable';
    // The chain may have grown, so whatever is in it now is watched from here on.
    await watchAll(issueKey, watch);
    const broken = brief.decisionCheck;
    if (!broken || broken.holds) return 'holds';

    const claim = `alert:${issueKey}:${await hash([guard.at, ...broken.brokenBy.map((b) => b.gapId).sort()].join('|'))}`;
    if (!(await store.claim(claim))) return 'duplicate';
    try {
      // Somebody may have recorded a new decision while the brief was being built.
      if ((await store.get(guardKey(issueKey)))?.at !== guard.at) {
        await store.remove(claim);
        return 'superseded';
      }
      await comment(issueKey, alertParagraphs({ issueKey, guard, brokenBy: broken.brokenBy }));
      return 'alerted';
    } catch (e) {
      await store.remove(claim);
      throw e;
    }
  }

  /** The event only says where to look. What is true is read from Jira again, so late and repeated events are harmless. */
  async function onEvent(event) {
    const keys = new Set();
    for (const id of new Set(watchedIds(event))) {
      for (const entry of await store.list(watchPrefix(id))) keys.add(entry.slice(watchPrefix(id).length));
    }
    const outcomes = {};
    for (const key of keys) outcomes[key] = await check(key).catch(() => 'error');
    return outcomes;
  }
  return { arm, disarm, check, onEvent };
}
