pub mod rules;
pub mod score;
pub mod types;

use types::{ContextSnapshot, ReadinessBrief};

pub fn parse_snapshot(json: &str) -> Option<ContextSnapshot> {
    serde_json::from_str::<ContextSnapshot>(json).ok()
}

pub fn freshness(snapshot: &ContextSnapshot) -> String {
    if !snapshot.source.graph_scopes_missing.is_empty() || snapshot.source.fallback_used {
        "partial".to_string()
    } else {
        "fresh".to_string()
    }
}

pub fn compute_brief(snapshot: &ContextSnapshot) -> ReadinessBrief {
    let mut evidence = rules::build_evidence(snapshot);
    evidence.sort_by(|a, b| a.id.cmp(&b.id));

    let mut gaps = rules::collect_gaps(snapshot);
    gaps.sort_by(|a, b| {
        score::severity_rank(&a.severity)
            .cmp(&score::severity_rank(&b.severity))
            .then(a.code.cmp(&b.code))
            .then(a.title.cmp(&b.title))
    });

    let weights: Vec<i32> = evidence.iter().map(|e| e.weight).collect();
    let confidence = score::confidence_from(&weights, &gaps);

    ReadinessBrief {
        schema_version: 1,
        issue_key: snapshot.issue_key.clone(),
        computed_at: snapshot.computed_at.clone(),
        freshness: freshness(snapshot),
        confidence,
        confidence_label: score::label(confidence).to_string(),
        evidence,
        gaps,
        source: snapshot.source.clone(),
        request_id: snapshot.request_id.clone(),
    }
}

/// Deterministic FNV-1a 64 bit hash of the key material, returned as a short hex key.
/// The same installation, issue and gap always produce the same key.
pub fn create_task_key(input: &str) -> String {
    let mut hash: u64 = 0xcbf29ce484222325;
    for byte in input.as_bytes() {
        hash ^= *byte as u64;
        hash = hash.wrapping_mul(0x100000001b3);
    }
    format!("cc-{:016x}", hash)
}

#[cfg(test)]
mod tests {
    use super::*;
    use types::*;

    fn linked_snapshot() -> ContextSnapshot {
        ContextSnapshot {
            issue_key: "TD-12".into(),
            issue_id: "1".into(),
            summary: "Ship the thing".into(),
            issue_type: "Task".into(),
            status_name: "In Progress".into(),
            status_category: "In Progress".into(),
            assignee: Some("Eugene".into()),
            reporter: Some("Eugene".into()),
            labels: vec![],
            links: vec![IssueLink { key: "TD-13".into(), summary: "Dependency".into(), kind: "blocked_by".into(), status_name: "In Progress".into(), status_category: "In Progress".into(), assignee: Some("Ada".into()) }],
            comments: vec![],
            goals: vec![GoalEvidence { id: "goal-1".into(), name: "Ship v1".into(), url: "https://example/goal".into(), owner: Some("Eugene".into()) }],
            teams: vec![],
            reviews: vec![],
            source: SourceInfo { graph_used: true, graph_scopes_missing: vec![], fallback_used: false, objects_found: 3 },
            computed_at: "2026-12-16T00:00:00Z".into(),
            request_id: "req-1".into(),
        }
    }

    #[test]
    fn blocking_issue_is_critical_gap() {
        let brief = compute_brief(&linked_snapshot());
        let codes: Vec<&str> = brief.gaps.iter().map(|g| g.code.as_str()).collect();
        assert!(codes.contains(&"BLOCKED_BY_OPEN"));
        assert_eq!(brief.gaps[0].severity, "critical");
    }

    #[test]
    fn unowned_issue_is_a_gap() {
        let mut s = linked_snapshot();
        s.assignee = None;
        let brief = compute_brief(&s);
        assert!(brief.gaps.iter().any(|g| g.code == "NO_OWNER"));
    }

    #[test]
    fn goal_unlinked_fires_only_without_goals() {
        let mut s = linked_snapshot();
        s.goals.clear();
        let brief = compute_brief(&s);
        assert!(brief.gaps.iter().any(|g| g.code == "GOAL_UNLINKED"));
        let brief2 = compute_brief(&linked_snapshot());
        assert!(!brief2.gaps.iter().any(|g| g.code == "GOAL_UNLINKED"));
    }

    #[test]
    fn decision_missing_fires_on_decision_label() {
        let mut s = linked_snapshot();
        s.labels = vec!["needs-decision".into()];
        let brief = compute_brief(&s);
        assert!(brief.gaps.iter().any(|g| g.code == "DECISION_MISSING"));
    }

    #[test]
    fn stale_review_is_medium_gap() {
        let mut s = linked_snapshot();
        s.reviews = vec![ReviewEvidence { id: "pr-1".into(), title: "PR 1".into(), url: "https://example/pr".into(), state: "open".into(), days_since_update: 12 }];
        let brief = compute_brief(&s);
        assert!(brief.gaps.iter().any(|g| g.code == "REVIEW_STALE"));
    }

    #[test]
    fn dependency_unowned_fires_when_blocker_has_no_owner() {
        let mut s = linked_snapshot();
        s.links[0].assignee = None;
        let brief = compute_brief(&s);
        assert!(brief.gaps.iter().any(|g| g.code == "DEPENDENCY_UNOWNED"));
    }

    #[test]
    fn unanswered_question_is_low_gap() {
        let mut s = linked_snapshot();
        s.comments = vec![Comment { id: "c1".into(), author: "Ada".into(), body: "Should we ship?".into(), created_at: "2026-12-15T00:00:00Z".into() }];
        let brief = compute_brief(&s);
        let g = brief.gaps.iter().find(|g| g.code == "COMMENT_UNRESOLVED").expect("gap");
        assert_eq!(g.severity, "low");
    }

    #[test]
    fn answered_question_has_no_gap_whatever_the_input_order() {
        let mut s = linked_snapshot();
        let reply = Comment { id: "c2".into(), author: "Eugene".into(), body: "Yes, signed off.".into(), created_at: "2026-12-16T00:00:00Z".into() };
        let question = Comment { id: "c1".into(), author: "Ada".into(), body: "Should we ship?".into(), created_at: "2026-12-15T00:00:00Z".into() };
        s.comments = vec![reply, question];
        let brief = compute_brief(&s);
        assert!(!brief.gaps.iter().any(|g| g.code == "COMMENT_UNRESOLVED"));
    }

    #[test]
    fn missing_scopes_mark_partial() {
        let mut s = linked_snapshot();
        s.source.graph_scopes_missing = vec!["read:graph:goal:atlassian".into()];
        let brief = compute_brief(&s);
        assert_eq!(brief.freshness, "partial");
    }

    #[test]
    fn task_key_is_deterministic() {
        assert_eq!(create_task_key("inst|TD-12|NO_OWNER"), create_task_key("inst|TD-12|NO_OWNER"));
        assert_ne!(create_task_key("inst|TD-12|NO_OWNER"), create_task_key("inst|TD-12|GOAL_UNLINKED"));
        assert!(create_task_key("x").starts_with("cc-"));
    }

    use proptest::prelude::*;

    fn gen_snapshot(key: &str, has_owner: bool, n_links: usize, has_goal: bool) -> ContextSnapshot {
        ContextSnapshot {
            issue_key: key.to_string(),
            assignee: if has_owner { Some("Eugene".into()) } else { None },
            reporter: Some("Eugene".into()),
            links: (0..n_links).map(|i| IssueLink { key: format!("L-{}", i), summary: "dep".into(), kind: if i % 2 == 0 { "blocks".into() } else { "linked".into() }, status_name: "Open".into(), status_category: if i % 3 == 0 { "Done".into() } else { "In Progress".into() }, assignee: if i % 2 == 0 { None } else { Some("Ada".into()) } }).collect(),
            goals: if has_goal { vec![GoalEvidence { id: "g1".into(), name: "Goal".into(), url: "".into(), owner: None }] } else { vec![] },
            source: SourceInfo::default(),
            ..Default::default()
        }
    }

    proptest! {
        #[test]
        fn confidence_always_in_range(weights in prop::collection::vec(-100i32..100, 0..20), sev in "[a-z]{0,10}") {
            let gaps: Vec<Gap> = (0..5).map(|i| Gap { code: format!("G{}", i), severity: sev.clone(), title: String::new(), detail: String::new(), suggested_action: String::new(), resolved: false, evidence_ids: vec![] }).collect();
            let c = score::confidence_from(&weights, &gaps);
            prop_assert!(c <= 100);
        }

        #[test]
        fn deterministic_brief(key in "[A-Z]{2,4}-[0-9]{1,4}", has_owner in any::<bool>(), n_links in 0usize..4, has_goal in any::<bool>()) {
            let s = gen_snapshot(&key, has_owner, n_links, has_goal);
            let a = compute_brief(&s);
            let b = compute_brief(&s);
            prop_assert_eq!(a.confidence, b.confidence);
            prop_assert_eq!(a.gaps, b.gaps);
            prop_assert_eq!(a.evidence, b.evidence);
        }

        #[test]
        fn adding_a_critical_gap_never_raises_confidence(key in "[A-Z]{2,4}-[0-9]{1,4}", has_owner in any::<bool>(), n_links in 0usize..4, has_goal in any::<bool>()) {
            let s = gen_snapshot(&key, has_owner, n_links, has_goal);
            let a = compute_brief(&s);
            let mut gaps = a.gaps.clone();
            gaps.push(Gap { code: "EXTRA".into(), severity: "critical".into(), title: String::new(), detail: String::new(), suggested_action: String::new(), resolved: false, evidence_ids: vec![] });
            let c = score::confidence_from(&a.evidence.iter().map(|e| e.weight).collect::<Vec<_>>(), &gaps);
            prop_assert!(c <= a.confidence);
        }

        #[test]
        fn gap_order_is_stable(key in "[A-Z]{2,4}-[0-9]{1,4}", has_owner in any::<bool>(), n_links in 0usize..4, has_goal in any::<bool>()) {
            let s = gen_snapshot(&key, has_owner, n_links, has_goal);
            let a = compute_brief(&s);
            let ranks: Vec<u8> = a.gaps.iter().map(|g| score::severity_rank(&g.severity)).collect();
            let sorted = ranks.windows(2).all(|w| w[0] <= w[1]);
            prop_assert!(sorted);
        }
    }
}
