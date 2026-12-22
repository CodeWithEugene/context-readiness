//! The ship plan. It reads the map of open blockers around one work item or a whole release
//! and says what to do first, what follows, and where work waits on itself in a circle.

use crate::types::{BlockerMap, BlockerNode, FirstMove, PlanItem, PlanStep, ShipPlan};
use std::collections::{BTreeMap, BTreeSet};

/// Jira keys in the order a person expects, so PLAT-9 comes before PLAT-10.
pub fn key_order(key: &str) -> (&str, u64, &str) {
    let (project, number) = key.rsplit_once('-').unwrap_or((key, ""));
    (project, number.parse().unwrap_or(u64::MAX), key)
}

/// Everything downstream of `start`. It contains `start` only when the work waits on itself.
fn downstream(start: usize, blocks: &[BTreeSet<usize>]) -> BTreeSet<usize> {
    let mut seen = BTreeSet::new();
    let mut queue: Vec<usize> = blocks[start].iter().copied().collect();
    while let Some(i) = queue.pop() {
        if seen.insert(i) {
            queue.extend(blocks[i].iter().copied());
        }
    }
    seen
}

fn plural(n: usize, one: &str, many: &str) -> String {
    format!("{n} {}", if n == 1 { one } else { many })
}

fn headline(
    first: Option<&FirstMove>,
    cycles: &[Vec<String>],
    steps: usize,
    targets: usize,
) -> String {
    match (first, cycles.first()) {
        (Some(f), _) if targets > 1 => format!(
            "Start with {}. It holds up {} of {targets} work items.",
            f.key,
            f.holds.len()
        ),
        (Some(f), _) => format!(
            "Start with {}. {} before {} can ship.",
            f.key,
            plural(
                steps.saturating_sub(1),
                "step has to finish",
                "steps have to finish"
            ),
            f.holds.first().map_or("this work", String::as_str)
        ),
        (None, Some(circle)) => format!(
            "{} wait on each other. Break that circle first.",
            circle.join(", ")
        ),
        (None, None) => "No open blockers. Nothing has to go first.".to_string(),
    }
}

pub fn ship_plan(map: &BlockerMap) -> ShipPlan {
    let mut open: Vec<&BlockerNode> = map
        .nodes
        .iter()
        .filter(|n| !n.key.is_empty() && !n.status_category.eq_ignore_ascii_case("done"))
        .collect();
    open.sort_by(|a, b| key_order(&a.key).cmp(&key_order(&b.key)));
    open.dedup_by(|a, b| a.key == b.key);
    let index: BTreeMap<&str, usize> = open
        .iter()
        .enumerate()
        .map(|(i, n)| (n.key.as_str(), i))
        .collect();
    let targets: BTreeSet<&str> = map.targets.iter().map(String::as_str).collect();

    let mut blocks = vec![BTreeSet::new(); open.len()];
    let mut blocked_by = vec![BTreeSet::new(); open.len()];
    let mut from_graph = vec![false; open.len()];
    for edge in &map.edges {
        if let (Some(&a), Some(&b)) = (
            index.get(edge.blocker.as_str()),
            index.get(edge.blocked.as_str()),
        ) {
            blocks[a].insert(b);
            blocked_by[b].insert(a);
            from_graph[a] |= edge.source == "graph";
        }
    }
    let reach: Vec<BTreeSet<usize>> = (0..open.len()).map(|i| downstream(i, &blocks)).collect();
    let keys = |ids: &BTreeSet<usize>| -> Vec<String> {
        ids.iter().map(|&i| open[i].key.clone()).collect()
    };
    let holds = |i: usize| -> Vec<String> {
        reach[i]
            .iter()
            .filter(|&&j| j != i && targets.contains(open[j].key.as_str()))
            .map(|&j| open[j].key.clone())
            .collect()
    };

    let circles: BTreeSet<BTreeSet<usize>> = (0..open.len())
        .filter(|i| reach[*i].contains(i))
        .map(|i| {
            reach[i]
                .iter()
                .copied()
                .filter(|&j| reach[j].contains(&i))
                .collect()
        })
        .collect();
    let cycles: Vec<Vec<String>> = circles.iter().map(keys).collect();

    // Peel off whatever nothing open still blocks, one step at a time.
    // Work inside or behind a circle is never reached, and the circle is reported instead.
    let mut waiting: BTreeSet<usize> = (0..open.len())
        .filter(|&i| !blocks[i].is_empty() || !blocked_by[i].is_empty())
        .collect();
    let mut layers: Vec<Vec<usize>> = Vec::new();
    loop {
        let layer: Vec<usize> = waiting
            .iter()
            .copied()
            .filter(|&i| blocked_by[i].is_disjoint(&waiting))
            .collect();
        if layer.is_empty() {
            break;
        }
        for i in &layer {
            waiting.remove(i);
        }
        layers.push(layer);
    }

    let mut chain = vec![0usize; open.len()];
    for &i in layers.iter().rev().flatten() {
        chain[i] = 1 + blocks[i].iter().map(|&j| chain[j]).max().unwrap_or(0);
    }
    let first = layers
        .first()
        .into_iter()
        .flatten()
        .copied()
        .map(|i| (i, holds(i)))
        .filter(|(_, held)| !held.is_empty())
        // Later keys lose ties, so the comparison on the index is reversed.
        .max_by(|(a, ha), (b, hb)| {
            ha.len()
                .cmp(&hb.len())
                .then(chain[*a].cmp(&chain[*b]))
                .then(b.cmp(a))
        });
    let first_move = first.map(|(i, held)| FirstMove {
        key: open[i].key.clone(),
        summary: open[i].summary.clone(),
        status_name: open[i].status_name.clone(),
        assignee: open[i].assignee.clone(),
        holds: held,
        chain_length: chain[i],
        outside: !targets.contains(open[i].key.as_str()),
        from_graph: from_graph[i],
    });

    let steps: Vec<PlanStep> = layers
        .iter()
        .enumerate()
        .map(|(n, layer)| PlanStep {
            step: n + 1,
            items: layer
                .iter()
                .map(|&i| PlanItem {
                    key: open[i].key.clone(),
                    summary: open[i].summary.clone(),
                    status_name: open[i].status_name.clone(),
                    assignee: open[i].assignee.clone(),
                    waits_on: keys(&blocked_by[i]),
                    holds: holds(i).len(),
                    is_target: targets.contains(open[i].key.as_str()),
                    from_graph: from_graph[i],
                })
                .collect(),
        })
        .collect();

    ShipPlan {
        headline: headline(first_move.as_ref(), &cycles, steps.len(), targets.len()),
        first_move,
        steps,
        cycles,
        targets: targets.len(),
        truncated: map.truncated,
    }
}
