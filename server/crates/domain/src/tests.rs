use super::*;
use proptest::prelude::*;
use types::*;

fn link(key: &str, kind: &str, done: bool, assignee: Option<&str>) -> IssueLink {
    IssueLink {
        key: key.into(),
        summary: "Dependency".into(),
        kind: kind.into(),
        status_name: if done {
            "Done".into()
        } else {
            "In Progress".into()
        },
        status_category: if done {
            "Done".into()
        } else {
            "In Progress".into()
        },
        assignee: assignee.map(Into::into),
        via: None,
        depth: 1,
        source: "jira".into(),
    }
}

/// A work item with every signal present and nothing wrong.
fn healthy() -> ContextSnapshot {
    ContextSnapshot {
        issue_key: "TD-12".into(),
        summary: "Ship the thing".into(),
        assignee: Some("Eugene".into()),
        reporter: Some("Eugene".into()),
        links: vec![link("TD-13", "blocked_by", true, Some("Ada"))],
        comments: vec![Comment {
            id: "c1".into(),
            author: "Ada".into(),
            body: "Signed off.".into(),
            created_at: "2026-12-15T00:00:00Z".into(),
        }],
        goals: vec![GoalEvidence {
            id: "g1".into(),
            name: "Ship v1".into(),
            url: "https://example/goal".into(),
            owner: None,
            state: Some("ON_TRACK".into()),
        }],
        teams: vec![TeamEvidence {
            id: "t1".into(),
            display_name: "Team Atlas".into(),
        }],
        source: SourceInfo {
            graph_used: true,
            objects_found: 4,
            graph_objects: 2,
            ..Default::default()
        },
        ..Default::default()
    }
}

fn codes(brief: &ReadinessBrief) -> Vec<&str> {
    brief.gaps.iter().map(|g| g.code.as_str()).collect()
}

#[test]
fn healthy_work_is_ready_at_one_hundred() {
    let brief = compute_brief(&healthy());
    assert_eq!(brief.gaps, vec![]);
    assert_eq!(brief.score, 100);
    assert_eq!(brief.verdict, Verdict::Ready);
    assert_eq!(brief.headline, "Ready to ship. No open gaps.");
    assert_eq!(brief.signals_found, 5);
}

#[test]
fn open_blocker_is_critical_and_never_ready() {
    let mut s = healthy();
    s.links = vec![link("TD-13", "blocked_by", false, Some("Ada"))];
    let brief = compute_brief(&s);
    assert_eq!(brief.gaps[0].id, "BLOCKED_BY_OPEN:TD-13");
    assert_eq!(brief.gaps[0].severity, Severity::Critical);
    assert_eq!(brief.score, 70);
    assert_eq!(brief.verdict, Verdict::NotReady);
}

#[test]
fn work_this_item_blocks_is_not_a_gap() {
    let mut s = healthy();
    s.links = vec![link("TD-14", "blocks", false, None)];
    assert_eq!(codes(&compute_brief(&s)), Vec::<&str>::new());
}

#[test]
fn hidden_blocker_names_the_item_it_sits_behind() {
    let mut s = healthy();
    let mut hidden = link("TD-99", "blocked_by", false, Some("Ada"));
    hidden.via = Some("TD-13".into());
    hidden.source = "graph".into();
    s.links = vec![link("TD-13", "blocked_by", false, Some("Ada")), hidden];
    let brief = compute_brief(&s);
    let gap = brief
        .gaps
        .iter()
        .find(|g| g.code == "HIDDEN_BLOCKER")
        .expect("hidden blocker gap");
    assert_eq!(gap.severity, Severity::High);
    assert!(gap.detail.contains("TD-99") && gap.detail.contains("blocks TD-13"));
    assert_eq!(gap.evidence_ids, vec!["link:TD-99", "link:TD-13"]);
    // The hidden one is not double counted as a direct blocker.
    assert_eq!(
        brief
            .gaps
            .iter()
            .filter(|g| g.code == "BLOCKED_BY_OPEN")
            .count(),
        1
    );
}

#[test]
fn unowned_blocker_adds_a_gap_only_while_open() {
    let mut s = healthy();
    s.links = vec![link("TD-13", "blocked_by", false, None)];
    assert!(codes(&compute_brief(&s)).contains(&"DEPENDENCY_UNOWNED"));
    s.links = vec![link("TD-13", "blocked_by", true, None)];
    assert!(!codes(&compute_brief(&s)).contains(&"DEPENDENCY_UNOWNED"));
}

#[test]
fn missing_owner_and_blank_owner_are_the_same_gap() {
    for owner in [None, Some("  ".to_string())] {
        let mut s = healthy();
        s.assignee = owner;
        assert!(codes(&compute_brief(&s)).contains(&"NO_OWNER"));
    }
}

#[test]
fn open_children_are_one_gap_with_a_count() {
    let mut s = healthy();
    s.links.extend([
        link("TD-20", "child", false, None),
        link("TD-21", "child", true, None),
        link("TD-22", "child", false, None),
    ]);
    let brief = compute_brief(&s);
    let gap = brief
        .gaps
        .iter()
        .find(|g| g.code == "CHILD_OPEN")
        .expect("child gap");
    assert!(gap.detail.starts_with("2 of 3 child items"));
}

#[test]
fn goal_rules_follow_the_graph_state() {
    let mut s = healthy();
    s.goals.clear();
    assert!(codes(&compute_brief(&s)).contains(&"GOAL_UNLINKED"));
    let mut s = healthy();
    s.goals[0].state = Some("OFF_TRACK".into());
    let brief = compute_brief(&s);
    assert_eq!(codes(&brief), vec!["GOAL_OFF_TRACK"]);
    assert!(brief.gaps[0].detail.contains("off track"));
    s.goals[0].state = Some("DONE".into());
    assert_eq!(codes(&compute_brief(&s)), Vec::<&str>::new());
}

#[test]
fn decision_gap_closes_when_a_document_is_linked() {
    let mut s = healthy();
    s.labels = vec![" Needs-Decision ".into()];
    assert!(codes(&compute_brief(&s)).contains(&"DECISION_MISSING"));
    s.documents = vec![DocumentEvidence {
        id: "d1".into(),
        title: "ADR 7 rollback plan".into(),
        url: String::new(),
    }];
    assert!(!codes(&compute_brief(&s)).contains(&"DECISION_MISSING"));
}

#[test]
fn review_rules_pick_the_worst_reading_of_each_pull_request() {
    let pr = |approval: &str, state: &str, days: u32| ReviewEvidence {
        id: "pr1".into(),
        title: "PR 1".into(),
        url: String::new(),
        state: state.into(),
        approval: approval.into(),
        days_since_update: days,
    };
    let run = |r: ReviewEvidence| {
        let mut s = healthy();
        s.reviews = vec![r];
        codes(&compute_brief(&s))
            .into_iter()
            .map(String::from)
            .collect::<Vec<_>>()
    };
    assert_eq!(
        run(pr("needs_work", "open", 20)),
        vec!["REVIEW_CHANGES_REQUESTED"]
    );
    assert_eq!(run(pr("unapproved", "open", 8)), vec!["REVIEW_STALE"]);
    assert_eq!(run(pr("approved", "open", 7)), vec!["REVIEW_OPEN"]);
    assert_eq!(run(pr("approved", "merged", 30)), Vec::<String>::new());
    assert_eq!(run(pr("none", "declined", 30)), Vec::<String>::new());
}

#[test]
fn only_the_newest_deployment_counts() {
    let dep = |id: &str, state: &str| DeploymentEvidence {
        id: id.into(),
        name: "Deploy".into(),
        url: String::new(),
        state: state.into(),
        environment: "production".into(),
    };
    let mut s = healthy();
    s.deployments = vec![dep("d2", "rolled_back"), dep("d1", "successful")];
    let brief = compute_brief(&s);
    assert_eq!(brief.gaps[0].id, "DEPLOY_FAILED:d2");
    assert!(brief.gaps[0].detail.contains("rolled back"));
    s.deployments = vec![dep("d3", "successful"), dep("d2", "failed")];
    assert_eq!(codes(&compute_brief(&s)), Vec::<&str>::new());
}

#[test]
fn newest_comment_decides_the_open_question_whatever_the_input_order() {
    let reply = Comment {
        id: "c2".into(),
        author: "Eugene".into(),
        body: "Yes, signed off.".into(),
        created_at: "2026-12-16T00:00:00Z".into(),
    };
    let question = Comment {
        id: "c1".into(),
        author: "Ada".into(),
        body: "Should we ship?".into(),
        created_at: "2026-12-15T00:00:00Z".into(),
    };
    let mut s = healthy();
    s.comments = vec![reply.clone(), question.clone()];
    assert!(!codes(&compute_brief(&s)).contains(&"COMMENT_UNRESOLVED"));
    s.comments = vec![question];
    let brief = compute_brief(&s);
    assert_eq!(brief.gaps[0].code, "COMMENT_UNRESOLVED");
    assert_eq!(brief.gaps[0].evidence_ids, vec!["comment:c1"]);
}

#[test]
fn overdue_and_overloaded_are_low_and_bounded() {
    let mut s = healthy();
    s.days_overdue = Some(0);
    s.owner_open_work = Some(rules::OWNER_LOAD_LIMIT);
    assert_eq!(codes(&compute_brief(&s)), Vec::<&str>::new());
    s.days_overdue = Some(3);
    s.owner_open_work = Some(rules::OWNER_LOAD_LIMIT + 1);
    let brief = compute_brief(&s);
    assert_eq!(codes(&brief), vec!["OVERDUE", "OWNER_OVERLOADED"]);
    assert_eq!(brief.score, 90);
    assert_eq!(brief.verdict, Verdict::Ready);
}

#[test]
fn done_work_only_keeps_a_failed_deployment() {
    let mut s = ContextSnapshot {
        issue_key: "TD-1".into(),
        status_category: "Done".into(),
        ..Default::default()
    };
    let brief = compute_brief(&s);
    assert_eq!(brief.gaps, vec![]);
    assert_eq!(brief.verdict, Verdict::Ready);
    s.deployments = vec![DeploymentEvidence {
        id: "d1".into(),
        state: "failed".into(),
        ..Default::default()
    }];
    assert_eq!(codes(&compute_brief(&s)), vec!["DEPLOY_FAILED"]);
}

#[test]
fn a_bare_work_item_is_flagged_as_thin_context() {
    let s = ContextSnapshot {
        issue_key: "TD-1".into(),
        assignee: Some("Eugene".into()),
        ..Default::default()
    };
    let brief = compute_brief(&s);
    assert_eq!(codes(&brief), vec!["THIN_CONTEXT", "GOAL_UNLINKED"]);
    assert_eq!(brief.score, 85);
    assert_eq!(brief.signals_found, 1);
}

#[test]
fn a_waiver_with_a_reason_lifts_the_penalty_and_stays_visible() {
    let mut s = healthy();
    s.links = vec![link("TD-13", "blocked_by", false, Some("Ada"))];
    s.waivers = vec![Waiver {
        gap_id: "BLOCKED_BY_OPEN:TD-13".into(),
        by: "Eugene".into(),
        at: "2026-12-17T00:00:00Z".into(),
        reason: "Ships behind a flag".into(),
    }];
    let brief = compute_brief(&s);
    assert_eq!(brief.score, 100);
    assert_eq!(brief.verdict, Verdict::Ready);
    assert_eq!((brief.open_gaps, brief.waived_gaps), (0, 1));
    assert_eq!(brief.headline, "Ready to ship, with 1 accepted risk.");
    assert_eq!(
        brief.gaps[0].waiver.as_ref().map(|w| w.reason.as_str()),
        Some("Ships behind a flag")
    );
}

#[test]
fn a_waiver_without_a_reason_or_for_another_gap_does_nothing() {
    let mut s = healthy();
    s.links = vec![link("TD-13", "blocked_by", false, Some("Ada"))];
    s.waivers = vec![
        Waiver {
            gap_id: "BLOCKED_BY_OPEN:TD-13".into(),
            reason: "  ".into(),
            ..Default::default()
        },
        Waiver {
            gap_id: "BLOCKED_BY_OPEN:TD-77".into(),
            reason: "Other blocker".into(),
            ..Default::default()
        },
    ];
    let brief = compute_brief(&s);
    assert_eq!(brief.score, 70);
    assert_eq!(brief.waived_gaps, 0);
}

#[test]
fn open_gaps_sort_before_waived_ones_then_worst_first() {
    let mut s = healthy();
    s.assignee = None;
    s.goals.clear();
    s.links = vec![link("TD-13", "blocked_by", false, Some("Ada"))];
    s.waivers = vec![Waiver {
        gap_id: "BLOCKED_BY_OPEN:TD-13".into(),
        reason: "Accepted".into(),
        ..Default::default()
    }];
    let brief = compute_brief(&s);
    assert_eq!(
        codes(&brief),
        vec!["NO_OWNER", "GOAL_UNLINKED", "BLOCKED_BY_OPEN"]
    );
    assert_eq!(brief.verdict, Verdict::Almost);
}

#[test]
fn evidence_is_tagged_with_where_it_came_from() {
    let mut s = healthy();
    s.links[0].source = "graph".into();
    let brief = compute_brief(&s);
    let by_id = |id: &str| {
        brief
            .evidence
            .iter()
            .find(|e| e.id == id)
            .expect("evidence")
    };
    assert!(by_id("goal:g1").from_graph);
    assert!(by_id("link:TD-13").from_graph);
    assert!(
        by_id("owner").from_graph,
        "team context comes from the graph"
    );
    assert!(!by_id("comment:c1").from_graph);
    assert!(by_id("owner").summary.contains("Team Atlas"));
}

#[test]
fn fallback_marks_the_brief_partial() {
    let mut s = healthy();
    assert_eq!(compute_brief(&s).freshness, "fresh");
    s.source.fallback_used = true;
    assert_eq!(compute_brief(&s).freshness, "partial");
}

#[test]
fn snapshot_parsing_tolerates_missing_fields_and_rejects_garbage() {
    let s = parse_snapshot(r#"{"issueKey":"TD-1","links":[{"key":"TD-2","kind":"blocked_by"}]}"#)
        .expect("parses");
    assert_eq!(s.links[0].key, "TD-2");
    assert_eq!(parse_snapshot("not json"), None);
    assert_eq!(parse_snapshot(r#"{"issueKey":5}"#), None);
}

#[test]
fn release_is_as_ready_as_its_weakest_item() {
    let ready = compute_brief(&healthy());
    let mut blocked = healthy();
    blocked.issue_key = "TD-50".into();
    blocked.links = vec![link("TD-13", "blocked_by", false, None)];
    let blocked = compute_brief(&blocked);
    let all = summarise_release(&[ready.clone(), blocked], false);
    assert_eq!((all.total, all.ready, all.not_ready), (2, 1, 1));
    assert_eq!(all.verdict, Verdict::NotReady);
    assert_eq!(all.score, 60);
    assert_eq!(all.order, vec!["TD-50", "TD-12"]);
    assert_eq!(
        summarise_release(std::slice::from_ref(&ready), false).headline,
        "Ready to ship. All 1 work items are ready."
    );
    assert_eq!(
        summarise_release(&[], false).headline,
        "No work items in this release."
    );
}

#[test]
fn a_release_that_was_only_partly_checked_is_never_ready() {
    let partial = summarise_release(&[compute_brief(&healthy())], true);
    assert_eq!(partial.verdict, Verdict::Almost);
    assert!(partial.headline.contains("not checked"));
}

#[test]
fn task_key_is_deterministic() {
    assert_eq!(
        create_task_key("TD-12|NO_OWNER"),
        create_task_key("TD-12|NO_OWNER")
    );
    assert_ne!(
        create_task_key("TD-12|NO_OWNER"),
        create_task_key("TD-12|GOAL_UNLINKED")
    );
    assert_eq!(create_task_key("x"), "cc-af63f54c86021707");
}

fn arb_link() -> impl Strategy<Value = IssueLink> {
    (
        "[A-Z]{2}-[0-9]{1,2}",
        prop::sample::select(vec!["blocks", "blocked_by", "child", "parent", "linked"]),
        any::<bool>(),
        any::<bool>(),
        any::<bool>(),
    )
        .prop_map(|(key, kind, done, owned, hidden)| {
            let mut l = link(&key, kind, done, owned.then_some("Ada"));
            l.via = hidden.then(|| "ZZ-1".to_string());
            l
        })
}

pub(super) fn arb_snapshot() -> impl Strategy<Value = ContextSnapshot> {
    (
        prop::option::of("[ a-z]{0,6}"),
        prop::collection::vec(arb_link(), 0..6),
        prop::collection::vec(("[a-z?]{0,8}", "2026-12-[0-2][0-9]"), 0..4),
        prop::option::of(prop::sample::select(vec![
            "ON_TRACK",
            "OFF_TRACK",
            "AT_RISK",
            "DONE",
        ])),
        prop::option::of(0u32..40),
        prop::option::of(0u32..40),
        prop::collection::vec("[A-Z_]{3,12}(:[A-Z]{2}-[0-9]{1,2})?", 0..4),
    )
        .prop_map(
            |(assignee, links, comments, goal, overdue, load, waived)| ContextSnapshot {
                issue_key: "TD-1".into(),
                assignee,
                links,
                comments: comments
                    .into_iter()
                    .enumerate()
                    .map(|(i, (body, at))| Comment {
                        id: i.to_string(),
                        author: "Ada".into(),
                        body,
                        created_at: at,
                    })
                    .collect(),
                goals: goal
                    .into_iter()
                    .map(|state| GoalEvidence {
                        id: "g".into(),
                        name: "Goal".into(),
                        state: Some(state.into()),
                        ..Default::default()
                    })
                    .collect(),
                days_overdue: overdue,
                owner_open_work: load,
                waivers: waived
                    .into_iter()
                    .map(|gap_id| Waiver {
                        gap_id,
                        reason: "ok".into(),
                        ..Default::default()
                    })
                    .collect(),
                ..Default::default()
            },
        )
}

proptest! {
    #[test]
    fn score_is_one_hundred_minus_open_penalties(s in arb_snapshot()) {
        let brief = compute_brief(&s);
        let lost: u32 = brief.gaps.iter().filter(|g| g.waiver.is_none()).map(|g| u32::from(score::penalty(g.severity))).sum();
        prop_assert_eq!(u32::from(brief.score), 100u32.saturating_sub(lost));
        prop_assert!(brief.score <= 100);
        prop_assert_eq!(brief.open_gaps + brief.waived_gaps, brief.gaps.len());
    }

    #[test]
    fn brief_is_deterministic(s in arb_snapshot()) {
        prop_assert_eq!(compute_brief(&s), compute_brief(&s));
    }

    #[test]
    fn an_open_critical_gap_is_never_ready(s in arb_snapshot()) {
        let brief = compute_brief(&s);
        let critical_open = brief.gaps.iter().any(|g| g.waiver.is_none() && g.severity == Severity::Critical);
        if critical_open {
            prop_assert_eq!(brief.verdict, Verdict::NotReady);
        }
        if brief.verdict == Verdict::Ready {
            prop_assert!(brief.score >= 80);
            prop_assert!(!brief.gaps.iter().any(|g| g.waiver.is_none() && g.severity <= Severity::High));
        }
    }

    #[test]
    fn waiving_a_gap_never_lowers_the_score(s in arb_snapshot()) {
        let before = compute_brief(&s);
        if let Some(first) = before.gaps.iter().find(|g| g.waiver.is_none()) {
            let mut waived = s.clone();
            waived.waivers.push(Waiver { gap_id: first.id.clone(), reason: "accepted".into(), ..Default::default() });
            prop_assert!(compute_brief(&waived).score >= before.score);
        }
    }

    #[test]
    fn gaps_are_sorted_and_ids_are_unique_per_subject(s in arb_snapshot()) {
        let brief = compute_brief(&s);
        let keys: Vec<(bool, Severity)> = brief.gaps.iter().map(|g| (g.waiver.is_some(), g.severity)).collect();
        prop_assert!(keys.windows(2).all(|w| w[0] <= w[1]));
        for gap in &brief.gaps {
            prop_assert!(gap.id.starts_with(&gap.code));
        }
    }

    #[test]
    fn parser_never_panics(text in ".{0,200}") {
        let _ = parse_snapshot(&text);
    }
}
