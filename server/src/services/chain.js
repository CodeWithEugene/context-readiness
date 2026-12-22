// Walks the chain of blockers behind a work item. Jira names every link, the Teamwork Graph proves it.
// The readers are passed in, so the walk runs in the tests without Forge.
import { mapJiraLinks, mergeLinks } from './snapshot.js';

/** Steps from the work item to the furthest blocker that is still followed. */
export const MAX_DEPTH = 4;
const MAX_NODES = 30;

const isOpen = (link) => String(link.statusCategory).toLowerCase() !== 'done';
/** The numeric work item id, from the link itself or from the end of its graph ARI. */
const idOf = (link) => link.id || /\/(\d+)$/.exec(link.ari || '')?.[1] || '';

/**
 * Reads the direct blockers of many work items at once, and each work item only once,
 * however many briefs of a release share it.
 * `readJira(keys)` returns issues, `readGraph(items)` returns `{ byKey, errors }`, or null to use Jira alone.
 */
export function createWalker({ readJira, readGraph }) {
  const cache = new Map();
  const errors = [];
  const attempt = (label, promise, fallback) => promise.catch((e) => { errors.push(`${label}: ${String(e?.message || e).slice(0, 200)}`); return fallback; });

  async function load(items) {
    const [issues, graph] = await Promise.all([
      attempt('chain jira', readJira(items.map((i) => i.key)), []),
      readGraph ? attempt('chain graph', readGraph(items), { byKey: {}, errors: [] }) : { byKey: {}, errors: [] },
    ]);
    errors.push(...graph.errors);
    const fields = new Map(issues.map((i) => [i.key, i.fields]));
    return new Map(items.map(({ key }) => [key, {
      owner: fields.has(key) ? fields.get(key)?.assignee?.displayName || null : undefined,
      blockers: mergeLinks(mapJiraLinks(fields.get(key)), graph.byKey[key] || []).filter((l) => l.kind === 'blocked_by'),
    }]));
  }

  async function blockersOf(items) {
    const missing = items.filter((i) => !cache.has(i.key));
    if (missing.length > 0) {
      const batch = load(missing);
      for (const { key } of missing) cache.set(key, batch.then((found) => found.get(key)));
    }
    return Promise.all(items.map((i) => cache.get(i.key)));
  }
  return { blockersOf, errors };
}

/**
 * Follow the blockers of one work item, nearest first, up to MAX_DEPTH steps.
 * `target` is the work item in the shape of a link, `direct` its links. Owners are filled in on `direct` as they are read.
 * Returns the map the ship plan reads, the blockers that do not show on the issue, and every work item id worth watching.
 */
export async function walkChain({ target, direct, walker }) {
  const nodes = new Map([[target.key, target]]);
  const edges = [];
  const hidden = [];
  const watch = new Set([target.id].filter(Boolean));
  let truncated = false;
  // Finished work waits on nothing, so there is no chain to follow.
  let level = isOpen(target) ? direct.filter((l) => l.kind === 'blocked_by').map((link) => ({ link, via: null })) : [];

  for (let depth = 1; level.length > 0; depth += 1) {
    const fresh = [];
    for (const { link, via } of level) {
      if (idOf(link)) watch.add(idOf(link));
      edges.push({ blocker: link.key, blocked: via || target.key, source: link.source });
      if (link.key === target.key) {
        if (!hidden.some((h) => h.key === target.key)) hidden.push({ ...target, kind: 'blocked_by', source: link.source, via, depth });
        continue;
      }
      if (nodes.has(link.key)) continue;
      if (nodes.size >= MAX_NODES) { truncated = true; continue; }
      const seen = via ? { ...link, via, depth } : link;
      nodes.set(link.key, seen);
      if (!isOpen(link)) continue;
      if (via) hidden.push(seen);
      fresh.push(seen);
    }
    if (fresh.length === 0) break;
    const found = await walker.blockersOf(fresh.map((l) => ({ key: l.key, id: idOf(l), ari: l.ari })));
    level = [];
    fresh.forEach((l, i) => {
      if (l.assignee === undefined && found[i]?.owner !== undefined) l.assignee = found[i].owner;
      for (const next of found[i]?.blockers || []) level.push({ link: next, via: l.key });
    });
    if (depth === MAX_DEPTH) {
      truncated ||= level.some(({ link }) => isOpen(link) && !nodes.has(link.key));
      break;
    }
  }
  const map = {
    targets: [target.key],
    nodes: [...nodes.values()].map((n) => ({ key: n.key, summary: n.summary || '', statusName: n.statusName || '', statusCategory: n.statusCategory || '', assignee: n.assignee ?? null })),
    edges,
    truncated,
  };
  return { map, hidden, watch: [...watch] };
}

/** One map for a whole release. The plan reads shared work items and links once. */
export function joinMaps(maps, targets) {
  return { targets, nodes: maps.flatMap((m) => m.nodes), edges: maps.flatMap((m) => m.edges), truncated: maps.some((m) => m.truncated) };
}
