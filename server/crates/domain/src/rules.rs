//! The readiness rules. Each rule reads the snapshot and returns the gaps it finds.
//! Rules are pure, they never read a clock, the network or storage.

use crate::score::penalty;
use crate::types::{ContextSnapshot, Evidence, Gap, IssueLink, Severity, Signal};

/// An owner with more open work than this is flagged as stretched.
pub const OWNER_LOAD_LIMIT: u32 = 10;
/// An open pull request untouched for longer than this many days is stale.
pub const REVIEW_STALE_DAYS: u32 = 7;
/// Fewer context signals than this and the score rests on too little evidence.
pub const THIN_CONTEXT_SIGNALS: usize = 3;

fn gap(
    code: &str,
    subject: &str,
    severity: Severity,
    title: &str,
    detail: String,
    action: &str,
    evidence_ids: Vec<String>,
) -> Gap {
    Gap {
        id: if subject.is_empty() {
            code.to_string()
        } else {
            format!("{code}:{subject}")
        },
        code: code.to_string(),
        severity,
        title: title.to_string(),
        detail,
        suggested_action: action.to_string(),
        penalty: penalty(severity),
        waiver: None,
        evidence_ids,
    }
}

pub fn is_done(link: &IssueLink) -> bool {
    link.status_category.eq_ignore_ascii_case("done")
}

fn has_text(value: &Option<String>) -> bool {
    value.as_deref().is_some_and(|v| !v.trim().is_empty())
}

fn open_blockers(snapshot: &ContextSnapshot) -> impl Iterator<Item = &IssueLink> {
    snapshot
        .links
        .iter()
        .filter(|l| l.kind == "blocked_by" && !is_done(l))
}

fn status_or_open(link: &IssueLink) -> &str {
    if link.status_name.is_empty() {
        "open"
    } else {
        &link.status_name
    }
}

pub fn rule_no_owner(s: &ContextSnapshot) -> Vec<Gap> {
    if has_text(&s.assignee) {
        return vec![];
    }
    vec![gap(
        "NO_OWNER",
        "",
        Severity::High,
        "This work has no owner",
        "Nobody is assigned, so nobody is accountable for shipping it.".into(),
        "assign_owner",
        vec![],
    )]
}

/// A direct blocker that is still open.
pub fn rule_blocked_by_open(s: &ContextSnapshot) -> Vec<Gap> {
    open_blockers(s)
        .filter(|l| l.via.is_none() && l.key != s.issue_key)
        .map(|l| {
            gap(
                "BLOCKED_BY_OPEN",
                &l.key,
                Severity::Critical,
                "A blocking work item is still open",
                format!(
                    "{} ({}) is {} and blocks this work.",
                    l.key,
                    l.summary,
                    status_or_open(l)
                ),
                "create_task",
                vec![format!("link:{}", l.key)],
            )
        })
        .collect()
}

/// A blocker of a blocker, however far out. It is invisible on the issue page, the chain walk finds it.
pub fn rule_hidden_blocker(s: &ContextSnapshot) -> Vec<Gap> {
    open_blockers(s)
        .filter(|l| l.key != s.issue_key)
        .filter_map(|l| l.via.as_ref().map(|via| (l, via)))
        .map(|(l, via)| {
            let away = match l.depth {
                0..=2 => "two",
                3 => "three",
                4 => "four",
                _ => "many",
            };
            let route = if l.depth <= 2 {
                format!("blocks {via}, which blocks this work")
            } else {
                format!("blocks {via}, {away} steps from this work")
            };
            gap(
                "HIDDEN_BLOCKER",
                &l.key,
                Severity::High,
                &format!("A hidden blocker sits {away} steps away"),
                format!(
                    "{} ({}) is {} and {route}. It does not show on this issue.",
                    l.key,
                    l.summary,
                    status_or_open(l)
                ),
                "create_task",
                vec![format!("link:{}", l.key), format!("link:{via}")],
            )
        })
        .collect()
}

/// The chain of blockers leads back to this work item, so nothing in it can ever finish first.
pub fn rule_circular_wait(s: &ContextSnapshot) -> Vec<Gap> {
    open_blockers(s)
        .find(|l| l.key == s.issue_key)
        .map(|l| {
            let via = l.via.as_deref().unwrap_or(&l.key);
            gap(
                "CIRCULAR_WAIT",
                "",
                Severity::High,
                "This work waits on itself",
                format!(
                    "{} blocks {via}, and {via} is part of the chain that blocks {}. Remove one of those links.",
                    l.key, l.key
                ),
                "open_evidence",
                vec![format!("link:{via}")],
            )
        })
        .into_iter()
        .collect()
}

pub fn rule_dependency_unowned(s: &ContextSnapshot) -> Vec<Gap> {
    open_blockers(s)
        .filter(|l| !has_text(&l.assignee) && l.key != s.issue_key)
        .map(|l| {
            gap(
                "DEPENDENCY_UNOWNED",
                &l.key,
                Severity::Medium,
                "A blocker has no owner",
                format!("{} blocks this work and nobody is assigned to it.", l.key),
                "assign_owner",
                vec![format!("link:{}", l.key)],
            )
        })
        .collect()
}

pub fn rule_child_open(s: &ContextSnapshot) -> Vec<Gap> {
    let children: Vec<&IssueLink> = s.links.iter().filter(|l| l.kind == "child").collect();
    let open: Vec<&IssueLink> = children.iter().copied().filter(|l| !is_done(l)).collect();
    if open.is_empty() {
        return vec![];
    }
    let keys: Vec<&str> = open.iter().take(5).map(|l| l.key.as_str()).collect();
    vec![gap(
        "CHILD_OPEN",
        "",
        Severity::Medium,
        "Child work is still open",
        format!(
            "{} of {} child items are not done, {}.",
            open.len(),
            children.len(),
            keys.join(", ")
        ),
        "open_evidence",
        open.iter().map(|l| format!("link:{}", l.key)).collect(),
    )]
}

pub fn rule_goal_unlinked(s: &ContextSnapshot) -> Vec<Gap> {
    if !s.goals.is_empty() {
        return vec![];
    }
    vec![gap(
        "GOAL_UNLINKED",
        "",
        Severity::Low,
        "No goal is linked to this work",
        "Without a linked goal nobody can tell which outcome this release moves.".into(),
        "link_goal",
        vec![],
    )]
}

pub fn rule_goal_off_track(s: &ContextSnapshot) -> Vec<Gap> {
    s.goals
        .iter()
        .filter_map(|g| {
            let state = g.state.as_deref()?.to_ascii_uppercase();
            let words = match state.as_str() {
                "OFF_TRACK" => "off track",
                "AT_RISK" => "at risk",
                "CANCELLED" => "cancelled",
                "PAUSED" => "paused",
                _ => return None,
            };
            Some(gap(
                "GOAL_OFF_TRACK",
                &g.id,
                Severity::Medium,
                "The linked goal is in trouble",
                format!(
                    "The goal {} is {}, so check this release still serves it.",
                    g.name, words
                ),
                "open_evidence",
                vec![format!("goal:{}", g.id)],
            ))
        })
        .collect()
}

/// The team flagged that a decision is needed and no page records one.
pub fn rule_decision_missing(s: &ContextSnapshot) -> Vec<Gap> {
    let wants = s.labels.iter().any(|l| {
        matches!(
            l.trim().to_lowercase().as_str(),
            "decision" | "adr" | "needs-decision" | "needs-approval"
        )
    });
    if !wants || !s.documents.is_empty() {
        return vec![];
    }
    vec![gap(
        "DECISION_MISSING",
        "",
        Severity::High,
        "A decision is needed and none is recorded",
        "This work is labelled as needing a decision, and no page or document is linked as the record.".into(),
        "link_decision",
        vec![],
    )]
}

pub fn rule_reviews(s: &ContextSnapshot) -> Vec<Gap> {
    let mut gaps = Vec::new();
    for r in s
        .reviews
        .iter()
        .filter(|r| matches!(r.state.as_str(), "open" | "draft"))
    {
        let ids = vec![format!("review:{}", r.id)];
        if r.approval == "needs_work" {
            gaps.push(gap(
                "REVIEW_CHANGES_REQUESTED",
                &r.id,
                Severity::High,
                "A reviewer asked for changes",
                format!("{} has changes requested and is not merged.", r.title),
                "open_evidence",
                ids,
            ));
        } else if r.days_since_update > REVIEW_STALE_DAYS {
            gaps.push(gap(
                "REVIEW_STALE",
                &r.id,
                Severity::Medium,
                "A pull request has gone stale",
                format!(
                    "{} is open and has not moved for {} days.",
                    r.title, r.days_since_update
                ),
                "open_evidence",
                ids,
            ));
        } else {
            gaps.push(gap(
                "REVIEW_OPEN",
                &r.id,
                Severity::Medium,
                "A pull request is not merged",
                format!("{} is still {}.", r.title, r.state),
                "open_evidence",
                ids,
            ));
        }
    }
    gaps
}

/// Only the newest deployment counts, the snapshot lists them newest first.
pub fn rule_deploy_failed(s: &ContextSnapshot) -> Vec<Gap> {
    match s.deployments.first() {
        Some(d) if matches!(d.state.as_str(), "failed" | "rolled_back") => vec![gap(
            "DEPLOY_FAILED",
            &d.id,
            Severity::Critical,
            "The latest deployment did not succeed",
            format!(
                "{} to {} ended as {}.",
                d.name,
                if d.environment.is_empty() {
                    "its environment"
                } else {
                    &d.environment
                },
                d.state.replace('_', " ")
            ),
            "create_task",
            vec![format!("deploy:{}", d.id)],
        )],
        _ => vec![],
    }
}

/// The newest comment is a question, so somebody is still waiting for an answer.
pub fn rule_comment_unresolved(s: &ContextSnapshot) -> Vec<Gap> {
    // Sources do not return comments in date order, so take the newest by its ISO timestamp.
    match s
        .comments
        .iter()
        .max_by(|a, b| a.created_at.cmp(&b.created_at))
    {
        Some(last) if last.body.contains('?') => vec![gap(
            "COMMENT_UNRESOLVED",
            "",
            Severity::Medium,
            "An open question has no reply",
            format!(
                "{} asked a question and nobody has answered it.",
                if last.author.is_empty() {
                    "Somebody"
                } else {
                    &last.author
                }
            ),
            "reply",
            vec![format!("comment:{}", last.id)],
        )],
        _ => vec![],
    }
}

pub fn rule_overdue(s: &ContextSnapshot) -> Vec<Gap> {
    match s.days_overdue {
        Some(days) if days > 0 => vec![gap(
            "OVERDUE",
            "",
            Severity::Low,
            "The due date has passed",
            format!("This work is {days} days past its due date."),
            "open_evidence",
            vec![],
        )],
        _ => vec![],
    }
}

pub fn rule_owner_overloaded(s: &ContextSnapshot) -> Vec<Gap> {
    match (s.owner_open_work, s.assignee.as_deref()) {
        (Some(n), Some(owner)) if n > OWNER_LOAD_LIMIT => vec![gap(
            "OWNER_OVERLOADED",
            "",
            Severity::Low,
            "The owner is stretched",
            format!("{owner} has {n} open work items across the site."),
            "assign_owner",
            vec!["owner".into()],
        )],
        _ => vec![],
    }
}

pub fn rule_thin_context(signals: &[Signal]) -> Vec<Gap> {
    let found = signals.iter().filter(|s| s.found).count();
    if found >= THIN_CONTEXT_SIGNALS {
        return vec![];
    }
    vec![gap(
        "THIN_CONTEXT",
        "",
        Severity::Medium,
        "There is little context to judge this on",
        format!(
            "Only {} of {} context signals were found, so the score rests on thin evidence.",
            found,
            signals.len()
        ),
        "open_evidence",
        vec![],
    )]
}

pub fn collect_gaps(s: &ContextSnapshot, signals: &[Signal]) -> Vec<Gap> {
    // Done work has shipped, so its process gaps can no longer hold a release back.
    // A failed deployment still can, because done work that did not deploy has not shipped.
    if s.status_category.eq_ignore_ascii_case("done") {
        return rule_deploy_failed(s);
    }
    let mut gaps = Vec::new();
    gaps.extend(rule_no_owner(s));
    gaps.extend(rule_blocked_by_open(s));
    gaps.extend(rule_hidden_blocker(s));
    gaps.extend(rule_circular_wait(s));
    gaps.extend(rule_dependency_unowned(s));
    gaps.extend(rule_child_open(s));
    gaps.extend(rule_goal_unlinked(s));
    gaps.extend(rule_goal_off_track(s));
    gaps.extend(rule_decision_missing(s));
    gaps.extend(rule_reviews(s));
    gaps.extend(rule_deploy_failed(s));
    gaps.extend(rule_comment_unresolved(s));
    gaps.extend(rule_overdue(s));
    gaps.extend(rule_owner_overloaded(s));
    gaps.extend(rule_thin_context(signals));
    gaps
}

/// The seven kinds of context a release decision rests on, and whether each was found.
pub fn build_signals(s: &ContextSnapshot) -> Vec<Signal> {
    let graph = s.source.graph_used;
    let any_graph_link = s.links.iter().any(|l| l.source == "graph");
    let signal = |key: &str, label: &str, found: bool, detail: String, from_graph: bool| Signal {
        key: key.into(),
        label: label.into(),
        found,
        detail,
        from_graph: found && from_graph,
    };
    vec![
        signal(
            "owner",
            "Owner",
            has_text(&s.assignee),
            s.assignee.clone().unwrap_or_default(),
            false,
        ),
        signal(
            "goal",
            "Goal",
            !s.goals.is_empty(),
            s.goals
                .iter()
                .map(|g| g.name.as_str())
                .collect::<Vec<_>>()
                .join(", "),
            graph,
        ),
        signal(
            "dependencies",
            "Dependencies",
            !s.links.is_empty(),
            format!("{} linked work items", s.links.len()),
            any_graph_link,
        ),
        signal(
            "discussion",
            "Discussion",
            !s.comments.is_empty(),
            format!("{} comments", s.comments.len()),
            s.source.comments_from_graph,
        ),
        signal(
            "decision",
            "Decision record",
            !s.documents.is_empty(),
            s.documents
                .iter()
                .map(|d| d.title.as_str())
                .collect::<Vec<_>>()
                .join(", "),
            false,
        ),
        signal(
            "delivery",
            "Code and deploys",
            !s.reviews.is_empty() || !s.deployments.is_empty(),
            format!(
                "{} pull requests, {} deployments",
                s.reviews.len(),
                s.deployments.len()
            ),
            graph,
        ),
        signal(
            "team",
            "Team",
            !s.teams.is_empty(),
            s.teams
                .iter()
                .map(|t| t.display_name.as_str())
                .collect::<Vec<_>>()
                .join(", "),
            graph,
        ),
    ]
}

pub fn build_evidence(s: &ContextSnapshot) -> Vec<Evidence> {
    let graph = s.source.graph_used;
    let item = |id: String,
                kind: &str,
                title: String,
                summary: String,
                source_type: &str,
                source_id: &str,
                url: String,
                from_graph: bool| Evidence {
        id,
        kind: kind.into(),
        title,
        summary,
        source_type: source_type.into(),
        source_id: source_id.into(),
        url,
        from_graph,
    };
    let mut out = Vec::new();
    if let Some(owner) = s.assignee.as_ref().filter(|a| !a.trim().is_empty()) {
        let teams: Vec<&str> = s.teams.iter().map(|t| t.display_name.as_str()).collect();
        let load = s
            .owner_open_work
            .map(|n| format!(", {n} open work items"))
            .unwrap_or_default();
        let team = if teams.is_empty() {
            String::new()
        } else {
            let rest = teams.len().saturating_sub(3);
            let more = if rest > 0 {
                format!(" and {rest} more teams")
            } else {
                String::new()
            };
            let named: Vec<&str> = teams.iter().copied().take(3).collect();
            format!(", in {}{more}", named.join(", "))
        };
        out.push(item(
            "owner".into(),
            "person",
            format!("Owned by {owner}"),
            format!("{owner} is assigned{team}{load}."),
            "jira-issue",
            &s.issue_key,
            format!("/browse/{}", s.issue_key),
            graph && (!teams.is_empty() || s.owner_open_work.is_some()),
        ));
    }
    for g in &s.goals {
        let state = g
            .state
            .as_deref()
            .map(|v| format!(", {}", v.to_lowercase().replace('_', " ")))
            .unwrap_or_default();
        out.push(item(
            format!("goal:{}", g.id),
            "goal",
            g.name.clone(),
            format!("Goal linked to this work{state}."),
            "atlassian-goal",
            &g.id,
            g.url.clone(),
            true,
        ));
    }
    for l in s.links.iter().filter(|l| l.key != s.issue_key) {
        let state = if is_done(l) { "done" } else { "still open" };
        let summary = match &l.via {
            Some(via) => format!("Blocks {via}, {state}."),
            None => format!("{} work item, {state}.", l.kind.replace('_', " ")),
        };
        out.push(item(
            format!("link:{}", l.key),
            "dependency",
            format!("{} {}", l.key, l.summary),
            summary,
            "jira-issue",
            &l.key,
            format!("/browse/{}", l.key),
            l.source == "graph",
        ));
    }
    for r in &s.reviews {
        out.push(item(
            format!("review:{}", r.id),
            "review",
            r.title.clone(),
            format!(
                "Pull request {}, last updated {} days ago.",
                r.state, r.days_since_update
            ),
            "pull-request",
            &r.id,
            r.url.clone(),
            true,
        ));
    }
    for d in &s.deployments {
        out.push(item(
            format!("deploy:{}", d.id),
            "deployment",
            d.name.clone(),
            format!(
                "Deployment to {} {}.",
                d.environment,
                d.state.replace('_', " ")
            ),
            "deployment",
            &d.id,
            d.url.clone(),
            true,
        ));
    }
    for d in &s.documents {
        out.push(item(
            format!("doc:{}", d.id),
            "decision",
            d.title.clone(),
            "Linked page or document.".into(),
            "document",
            &d.id,
            d.url.clone(),
            false,
        ));
    }
    for c in &s.comments {
        out.push(item(
            format!("comment:{}", c.id),
            "comment",
            format!("Comment by {}", c.author),
            c.body.chars().take(140).collect(),
            "jira-comment",
            &c.id,
            format!("/browse/{}?focusedCommentId={}", s.issue_key, c.id),
            s.source.comments_from_graph,
        ));
    }
    out
}
