//! The path to ready, and the check that a recorded decision still holds.

use crate::plan::key_order;
use crate::score::{score, verdict};
use crate::types::{
    BrokenBy, ContextSnapshot, DecisionCheck, Gap, PathMove, Severity, ShipPlan, Verdict,
};

/// The work item a gap is about, when finishing that work item closes the gap.
fn blocker_of(gap: &Gap) -> Option<&str> {
    match gap.code.as_str() {
        "BLOCKED_BY_OPEN" | "HIDDEN_BLOCKER" | "DEPENDENCY_UNOWNED" => {
            gap.id.split_once(':').map(|(_, key)| key)
        }
        _ => None,
    }
}

fn action(gap: &Gap) -> String {
    match gap.code.as_str() {
        "CIRCULAR_WAIT" => "Break the circle of blockers",
        "NO_OWNER" => "Assign an owner",
        "CHILD_OPEN" => "Finish the open child work",
        "GOAL_UNLINKED" => "Link the goal this work serves",
        "GOAL_OFF_TRACK" => "Confirm the release still serves its goal",
        "DECISION_MISSING" => "Link the page that records the decision",
        "REVIEW_CHANGES_REQUESTED" => "Address the requested changes",
        "REVIEW_STALE" | "REVIEW_OPEN" => "Merge the pull request",
        "DEPLOY_FAILED" => "Fix the failed deployment",
        "COMMENT_UNRESOLVED" => "Answer the open question",
        "OVERDUE" => "Agree a new due date",
        "OWNER_OVERLOADED" => "Share the owner's load",
        "THIN_CONTEXT" => "Link the missing context",
        _ => return gap.title.clone(),
    }
    .to_string()
}

/// The moves that take a work item from its score today to ready, and the score after each one.
/// Blockers come first in the order the plan clears them, then the gaps that cost the most.
pub fn path_to_ready(gaps: &[Gap], plan: &ShipPlan) -> Vec<PathMove> {
    let step_of = |key: &str| {
        plan.steps
            .iter()
            .find(|s| s.items.iter().any(|i| i.key == key))
            .map_or(usize::MAX, |s| s.step)
    };
    let mut open: Vec<Gap> = gaps
        .iter()
        .filter(|g| g.waiver.is_none())
        .cloned()
        .collect();
    open.sort_by(|a, b| {
        let rank = |g: &Gap| match blocker_of(g) {
            Some(key) => (0, step_of(key)),
            None => (1, 0),
        };
        let blocker = |g: &Gap| blocker_of(g).map(|k| key_order(k).1).unwrap_or_default();
        rank(a)
            .cmp(&rank(b))
            .then(blocker(a).cmp(&blocker(b)))
            .then(a.severity.cmp(&b.severity))
            .then(a.id.cmp(&b.id))
    });

    let mut moves = Vec::new();
    while verdict(score(&open), &open) != Verdict::Ready && !open.is_empty() {
        let next = open[0].clone();
        let subject = blocker_of(&next).map(str::to_string);
        let (closed, left): (Vec<Gap>, Vec<Gap>) = open.into_iter().partition(|g| {
            g.id == next.id || (subject.is_some() && blocker_of(g) == subject.as_deref())
        });
        open = left;
        let score_after = score(&open);
        moves.push(PathMove {
            gap_ids: closed.into_iter().map(|g| g.id).collect(),
            action: subject
                .as_ref()
                .map_or_else(|| action(&next), |key| format!("Finish {key}")),
            subject,
            score_after,
            verdict_after: verdict(score_after, &open),
        });
    }
    moves
}

/// A ship decision stands until a critical or high gap opens that nobody knew about when it was made.
/// A decision without a baseline was recorded before this check existed, so it is not judged.
pub fn check_decision(snapshot: &ContextSnapshot, gaps: &[Gap]) -> Option<DecisionCheck> {
    let record = snapshot
        .decision
        .as_ref()
        .filter(|d| d.decision == "ship")?;
    let baseline = record.baseline.as_ref()?;
    let broken_by: Vec<BrokenBy> = gaps
        .iter()
        .filter(|g| g.waiver.is_none() && g.severity <= Severity::High && !baseline.contains(&g.id))
        .map(|g| BrokenBy {
            gap_id: g.id.clone(),
            title: g.title.clone(),
            detail: g.detail.clone(),
        })
        .collect();
    let headline = match broken_by.len() {
        0 => "The ship decision still holds.".to_string(),
        1 => "The ship decision no longer holds. One serious gap opened since it was made."
            .to_string(),
        n => {
            format!("The ship decision no longer holds. {n} serious gaps opened since it was made.")
        }
    };
    Some(DecisionCheck {
        holds: broken_by.is_empty(),
        broken_by,
        headline,
    })
}
