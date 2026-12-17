use crate::types::{ContextSnapshot, Evidence, Gap, IssueLink};

fn gap(code: &str, severity: &str, title: &str, detail: String, action: &str, evidence_ids: Vec<String>) -> Gap {
    Gap {
        code: code.to_string(),
        severity: severity.to_string(),
        title: title.to_string(),
        detail,
        suggested_action: action.to_string(),
        resolved: false,
        evidence_ids,
    }
}

pub fn is_done(link: &IssueLink) -> bool {
    link.status_category.eq_ignore_ascii_case("done")
}

pub fn is_blocking_kind(kind: &str) -> bool {
    matches!(kind, "blocks" | "blocked_by")
}

fn normalised_labels(snapshot: &ContextSnapshot) -> Vec<String> {
    snapshot.labels.iter().map(|l| l.trim().to_lowercase()).collect()
}

pub fn rule_no_owner(snapshot: &ContextSnapshot) -> Option<Gap> {
    let has_owner = snapshot
        .assignee
        .as_deref()
        .map(|a| !a.trim().is_empty())
        .unwrap_or(false);
    if has_owner {
        return None;
    }
    Some(gap(
        "NO_OWNER",
        "high",
        "This issue has no owner",
        "Nobody is assigned to this work, so nobody is accountable for shipping it.".to_string(),
        "assign_owner",
        vec!["issue".to_string()],
    ))
}

pub fn rule_blocked_by_open(snapshot: &ContextSnapshot) -> Option<Vec<Gap>> {
    let mut gaps = Vec::new();
    for link in snapshot.links.iter().filter(|l| is_blocking_kind(&l.kind) && !is_done(l)) {
        gaps.push(gap(
            "BLOCKED_BY_OPEN",
            "critical",
            "A blocking work item is still open",
            format!("{} ({}) is {} and blocks this work.", link.key, link.summary, if link.status_name.is_empty() { "open" } else { &link.status_name }),
            "create_task",
            vec![format!("link:{}", link.key)],
        ));
    }
    if gaps.is_empty() { None } else { Some(gaps) }
}

pub fn rule_goal_unlinked(snapshot: &ContextSnapshot) -> Option<Gap> {
    if !snapshot.goals.is_empty() {
        return None;
    }
    Some(gap(
        "GOAL_UNLINKED",
        "medium",
        "No goal is linked to this work",
        "Without a linked goal nobody can tell whether this work moves a team goal forward.".to_string(),
        "link_goal",
        vec!["issue".to_string()],
    ))
}

pub fn rule_decision_missing(snapshot: &ContextSnapshot) -> Option<Gap> {
    let labels = normalised_labels(snapshot);
    let wants_decision = labels.iter().any(|l| l == "decision" || l == "adr" || l == "needs-decision");
    if !wants_decision {
        return None;
    }
    let has_decision_evidence = snapshot.goals.iter().any(|g| g.name.to_lowercase().contains("decision"));
    if has_decision_evidence {
        return None;
    }
    Some(gap(
        "DECISION_MISSING",
        "high",
        "A decision is flagged but not linked",
        "This issue is labelled as a decision but no decision record is linked as evidence.".to_string(),
        "link_decision",
        vec!["issue".to_string()],
    ))
}

pub fn rule_review_stale(snapshot: &ContextSnapshot) -> Option<Vec<Gap>> {
    let mut gaps = Vec::new();
    for review in snapshot.reviews.iter().filter(|r| r.days_since_update > 7) {
        gaps.push(gap(
            "REVIEW_STALE",
            "medium",
            "A linked review has gone stale",
            format!("{} has had no update for {} days.", review.title, review.days_since_update),
            "open_evidence",
            vec![format!("review:{}", review.id)],
        ));
    }
    if gaps.is_empty() { None } else { Some(gaps) }
}

pub fn rule_dependency_unowned(snapshot: &ContextSnapshot) -> Option<Vec<Gap>> {
    let mut gaps = Vec::new();
    for link in snapshot
        .links
        .iter()
        .filter(|l| is_blocking_kind(&l.kind) && !is_done(l) && l.assignee.as_deref().map(|a| a.trim().is_empty()).unwrap_or(true))
    {
        gaps.push(gap(
            "DEPENDENCY_UNOWNED",
            "high",
            "A blocking dependency has no owner",
            format!("{} blocks this work but has nobody assigned.", link.key),
            "assign_owner",
            vec![format!("link:{}", link.key)],
        ));
    }
    if gaps.is_empty() { None } else { Some(gaps) }
}

pub fn rule_comment_unresolved(snapshot: &ContextSnapshot) -> Option<Gap> {
    let reporter = snapshot.reporter.clone().unwrap_or_default();
    // Sources do not return comments in date order, so take the newest by its ISO timestamp.
    if let Some(last) = snapshot.comments.iter().max_by(|a, b| a.created_at.cmp(&b.created_at)) {
        let from_other = !last.author.is_empty() && last.author != reporter;
        if from_other && last.body.contains('?') {
            return Some(gap(
                "COMMENT_UNRESOLVED",
                "low",
                "An open question is waiting for a reply",
                format!("{} asked a question that has no reply yet.", last.author),
                "create_task",
                vec![format!("comment:{}", last.id)],
            ));
        }
    }
    None
}

pub fn collect_gaps(snapshot: &ContextSnapshot) -> Vec<Gap> {
    let mut gaps: Vec<Gap> = Vec::new();
    if let Some(g) = rule_no_owner(snapshot) {
        gaps.push(g);
    }
    if let Some(gs) = rule_blocked_by_open(snapshot) {
        gaps.extend(gs);
    }
    if let Some(g) = rule_goal_unlinked(snapshot) {
        gaps.push(g);
    }
    if let Some(g) = rule_decision_missing(snapshot) {
        gaps.push(g);
    }
    if let Some(gs) = rule_review_stale(snapshot) {
        gaps.extend(gs);
    }
    if let Some(gs) = rule_dependency_unowned(snapshot) {
        gaps.extend(gs);
    }
    if let Some(g) = rule_comment_unresolved(snapshot) {
        gaps.push(g);
    }
    gaps
}

pub fn build_evidence(snapshot: &ContextSnapshot) -> Vec<Evidence> {
    let mut out: Vec<Evidence> = Vec::new();
    if let Some(assignee) = snapshot.assignee.as_ref().filter(|a| !a.trim().is_empty()) {
        out.push(Evidence {
            id: "issue".to_string(),
            kind: "person".to_string(),
            title: format!("Owned by {}", assignee),
            summary: format!("{} is assigned to {}", assignee, snapshot.issue_key),
            source_type: "jira-issue".to_string(),
            source_id: snapshot.issue_key.clone(),
            url: format!("/browse/{}", snapshot.issue_key),
            weight: 10,
        });
    }
    for goal in &snapshot.goals {
        out.push(Evidence {
            id: format!("goal:{}", goal.id),
            kind: "goal".to_string(),
            title: goal.name.clone(),
            summary: "Goal linked to this work through the Teamwork Graph.".to_string(),
            source_type: "atlassian-goal".to_string(),
            source_id: goal.id.clone(),
            url: goal.url.clone(),
            weight: 15,
        });
    }
    for link in &snapshot.links {
        let done = is_done(link);
        out.push(Evidence {
            id: format!("link:{}", link.key),
            kind: "dependency".to_string(),
            title: format!("{} {}", link.key, link.summary),
            summary: if done { "Linked work item is done.".to_string() } else { "Linked work item is still open.".to_string() },
            source_type: "jira-issue".to_string(),
            source_id: link.key.clone(),
            url: format!("/browse/{}", link.key),
            weight: if done { 5 } else { -10 },
        });
    }
    for review in &snapshot.reviews {
        out.push(Evidence {
            id: format!("review:{}", review.id),
            kind: "outcome".to_string(),
            title: review.title.clone(),
            summary: format!("Review state {}, last updated {} days ago.", review.state, review.days_since_update),
            source_type: "review".to_string(),
            source_id: review.id.clone(),
            url: review.url.clone(),
            weight: if review.days_since_update > 7 { -10 } else { 5 },
        });
    }
    for comment in &snapshot.comments {
        out.push(Evidence {
            id: format!("comment:{}", comment.id),
            kind: "decision".to_string(),
            title: format!("Comment by {}", comment.author),
            summary: comment.body.chars().take(140).collect(),
            source_type: "jira-comment".to_string(),
            source_id: comment.id.clone(),
            url: format!("/browse/{}?focusedCommentId={}", snapshot.issue_key, comment.id),
            weight: 0,
        });
    }
    out
}
