//! The ship plan, the path to ready and the decision check.

use super::*;
use plan::{key_order, ship_plan};
use proptest::prelude::*;
use std::collections::BTreeSet;
use types::*;

fn node(key: &str) -> BlockerNode {
    BlockerNode {
        key: key.into(),
        summary: format!("Summary {key}"),
        status_name: "To Do".into(),
        status_category: "To Do".into(),
        assignee: None,
    }
}

fn map(targets: &[&str], edges: &[(&str, &str)]) -> BlockerMap {
    let keys: BTreeSet<&str> = targets
        .iter()
        .copied()
        .chain(edges.iter().flat_map(|(a, b)| [*a, *b]))
        .collect();
    BlockerMap {
        targets: targets.iter().map(|t| t.to_string()).collect(),
        nodes: keys.into_iter().map(node).collect(),
        edges: edges
            .iter()
            .map(|(a, b)| BlockerEdge {
                blocker: a.to_string(),
                blocked: b.to_string(),
                source: "graph".into(),
            })
            .collect(),
        truncated: false,
    }
}

fn layers(plan: &ShipPlan) -> Vec<Vec<&str>> {
    plan.steps
        .iter()
        .map(|s| s.items.iter().map(|i| i.key.as_str()).collect())
        .collect()
}

#[test]
fn the_first_move_is_the_item_that_holds_the_most_and_can_be_outside_the_release() {
    // P-9 is not in the release, yet three of its four items wait on it.
    let plan = ship_plan(&map(
        &["P-1", "P-2", "P-3", "P-4"],
        &[
            ("P-9", "P-2"),
            ("P-2", "P-1"),
            ("P-9", "P-3"),
            ("P-8", "P-1"),
        ],
    ));
    let first = plan.first_move.as_ref().expect("a first move");
    assert_eq!(first.key, "P-9");
    assert_eq!(first.holds, vec!["P-1", "P-2", "P-3"]);
    assert!(first.outside && first.from_graph);
    assert_eq!(first.chain_length, 3);
    assert_eq!(
        plan.headline,
        "Start with P-9. It holds up 3 of 4 work items."
    );
    assert_eq!(
        layers(&plan),
        vec![vec!["P-8", "P-9"], vec!["P-2", "P-3"], vec!["P-1"]]
    );
    assert_eq!(plan.steps[2].items[0].waits_on, vec!["P-2", "P-8"]);
}

#[test]
fn ties_go_to_the_longest_chain_then_the_lowest_key() {
    let longest = ship_plan(&map(
        &["P-1"],
        &[("P-2", "P-1"), ("P-3", "P-1"), ("P-4", "P-3")],
    ));
    assert_eq!(longest.first_move.expect("move").key, "P-4");
    let lowest = ship_plan(&map(&["P-1"], &[("P-10", "P-1"), ("P-9", "P-1")]));
    assert_eq!(lowest.first_move.expect("move").key, "P-9");
}

#[test]
fn done_work_blocks_nothing() {
    let mut m = map(&["P-1"], &[("P-2", "P-1")]);
    m.nodes[1].status_category = "Done".into();
    let plan = ship_plan(&m);
    assert_eq!((plan.first_move, plan.steps.len()), (None, 0));
    assert_eq!(plan.headline, "No open blockers. Nothing has to go first.");
}

#[test]
fn work_that_waits_on_itself_is_reported_and_never_a_first_move() {
    let plan = ship_plan(&map(
        &["P-1"],
        &[("P-2", "P-1"), ("P-3", "P-2"), ("P-2", "P-3")],
    ));
    assert_eq!(plan.cycles, vec![vec!["P-2", "P-3"]]);
    assert_eq!(plan.first_move, None);
    assert_eq!(
        plan.headline,
        "P-2, P-3 wait on each other. Break that circle first."
    );
}

fn blocker(key: &str, depth: u32, via: Option<&str>) -> IssueLink {
    IssueLink {
        key: key.into(),
        summary: "Work".into(),
        kind: "blocked_by".into(),
        status_name: "To Do".into(),
        status_category: "To Do".into(),
        assignee: Some("Ada".into()),
        via: via.map(Into::into),
        depth,
        source: "graph".into(),
    }
}

fn chained() -> ContextSnapshot {
    ContextSnapshot {
        issue_key: "P-1".into(),
        assignee: Some("Ada".into()),
        links: vec![
            blocker("P-2", 1, None),
            blocker("P-3", 2, Some("P-2")),
            blocker("P-4", 3, Some("P-3")),
        ],
        comments: vec![Comment {
            body: "Are we sure?".into(),
            ..Default::default()
        }],
        chain: map(&["P-1"], &[("P-2", "P-1"), ("P-3", "P-2"), ("P-4", "P-3")]),
        ..Default::default()
    }
}

#[test]
fn a_blocker_three_steps_out_says_so() {
    let brief = compute_brief(&chained());
    let gap = brief
        .gaps
        .iter()
        .find(|g| g.id == "HIDDEN_BLOCKER:P-4")
        .expect("deep blocker");
    assert_eq!(gap.title, "A hidden blocker sits three steps away");
    assert!(gap
        .detail
        .contains("blocks P-3, three steps from this work"));
}

#[test]
fn the_path_clears_the_deepest_blocker_first_and_stops_at_ready() {
    let brief = compute_brief(&chained());
    let actions: Vec<&str> = brief.path.iter().map(|m| m.action.as_str()).collect();
    assert_eq!(actions, vec!["Finish P-4", "Finish P-3", "Finish P-2"]);
    // The question and the missing goal are left, and neither stops a release.
    let last = brief.path.last().expect("a last move");
    assert_eq!((last.score_after, last.verdict_after), (85, Verdict::Ready));
}

#[test]
fn a_chain_that_returns_to_the_work_item_is_one_circular_gap() {
    let mut s = chained();
    s.links.push(blocker("P-1", 4, Some("P-4")));
    let brief = compute_brief(&s);
    let ids: Vec<&str> = brief.gaps.iter().map(|g| g.id.as_str()).collect();
    assert!(ids.contains(&"CIRCULAR_WAIT"));
    assert!(!ids.contains(&"HIDDEN_BLOCKER:P-1"));
    assert!(!brief.evidence.iter().any(|e| e.id == "link:P-1"));
}

#[test]
fn a_ship_decision_breaks_only_on_a_serious_gap_nobody_knew_about() {
    let mut s = chained();
    let decided = |baseline: Option<Vec<&str>>, decision: &str| {
        Some(DecisionRecord {
            decision: decision.into(),
            baseline: baseline.map(|b| b.into_iter().map(Into::into).collect()),
        })
    };
    let known = vec![
        "BLOCKED_BY_OPEN:P-2",
        "HIDDEN_BLOCKER:P-3",
        "HIDDEN_BLOCKER:P-4",
    ];
    s.decision = decided(Some(known.clone()), "ship");
    assert!(compute_brief(&s).decision_check.expect("check").holds);

    s.decision = decided(Some(known[..2].to_vec()), "ship");
    let check = compute_brief(&s).decision_check.expect("check");
    assert!(!check.holds);
    assert_eq!(check.broken_by.len(), 1);
    assert_eq!(check.broken_by[0].gap_id, "HIDDEN_BLOCKER:P-4");

    s.decision = decided(None, "ship");
    assert_eq!(compute_brief(&s).decision_check, None);
    s.decision = decided(Some(vec![]), "hold");
    assert_eq!(compute_brief(&s).decision_check, None);

    // Accepting the new gap as a risk makes the decision hold again.
    s.decision = decided(Some(known[..2].to_vec()), "ship");
    s.waivers = vec![Waiver {
        gap_id: "HIDDEN_BLOCKER:P-4".into(),
        reason: "Not needed".into(),
        ..Default::default()
    }];
    assert!(compute_brief(&s).decision_check.expect("check").holds);
}

#[test]
fn keys_sort_the_way_people_count() {
    let mut keys = vec!["P-10", "P-9", "A-11", "odd"];
    keys.sort_by(|a, b| key_order(a).cmp(&key_order(b)));
    assert_eq!(keys, vec!["A-11", "P-9", "P-10", "odd"]);
}

fn arb_map() -> impl Strategy<Value = BlockerMap> {
    (
        prop::collection::vec((0u8..12, 0u8..12), 0..30),
        prop::collection::vec(0u8..12, 0..6),
        prop::collection::vec(any::<bool>(), 12),
    )
        .prop_map(|(edges, targets, done)| BlockerMap {
            targets: targets.iter().map(|t| format!("P-{t}")).collect(),
            nodes: (0..12)
                .map(|i| {
                    let mut n = node(&format!("P-{i}"));
                    if done[i] && i % 3 == 0 {
                        n.status_category = "Done".into();
                    }
                    n
                })
                .collect(),
            edges: edges
                .iter()
                .map(|(a, b)| BlockerEdge {
                    blocker: format!("P-{a}"),
                    blocked: format!("P-{b}"),
                    source: "jira".into(),
                })
                .collect(),
            truncated: false,
        })
}

proptest! {
    #[test]
    fn the_plan_orders_every_blocker_before_what_it_blocks(m in arb_map()) {
        let plan = ship_plan(&m);
        let step = |key: &str| plan.steps.iter().find(|s| s.items.iter().any(|i| i.key == key)).map(|s| s.step);
        for s in &plan.steps {
            for item in &s.items {
                for w in &item.waits_on {
                    prop_assert!(step(w).expect("a placed item waits only on placed items") < s.step);
                }
            }
        }
        let in_circle: BTreeSet<&String> = plan.cycles.iter().flatten().collect();
        prop_assert!(in_circle.iter().all(|k| step(k).is_none()));
    }

    #[test]
    fn the_first_move_is_unblocked_and_nothing_unblocked_holds_more(m in arb_map()) {
        let plan = ship_plan(&m);
        let best = plan.steps.first().map_or(0, |s| s.items.iter().map(|i| i.holds).max().unwrap_or(0));
        match &plan.first_move {
            Some(f) => {
                prop_assert!(plan.steps[0].items.iter().any(|i| i.key == f.key && i.waits_on.is_empty()));
                prop_assert_eq!(f.holds.len(), best);
                prop_assert!(!f.holds.contains(&f.key));
            }
            None => prop_assert_eq!(best, 0),
        }
    }

    #[test]
    fn the_path_ends_at_ready_and_never_loses_points(s in super::tests::arb_snapshot()) {
        let brief = compute_brief(&s);
        prop_assert_eq!(brief.path.is_empty(), brief.verdict == Verdict::Ready);
        let mut last = brief.score;
        for m in &brief.path {
            prop_assert!(m.score_after >= last);
            prop_assert!(!m.gap_ids.is_empty());
            last = m.score_after;
        }
        if let Some(end) = brief.path.last() {
            prop_assert_eq!(end.verdict_after, Verdict::Ready);
        }
    }
}
