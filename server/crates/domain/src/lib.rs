//! The pure core of Context Readiness.
//! It turns a snapshot of the context around a work item into a ship readiness brief.
//! No IO, no clock, no async, so it runs the same in a test, in WebAssembly and in a fuzzer.

pub mod path;
pub mod plan;
pub mod rules;
pub mod score;
pub mod types;

use types::{ContextSnapshot, Gap, ReadinessBrief, ReleaseSummary, Verdict};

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

/// Attach each waiver to the gap it names. A waived gap stays listed and costs nothing.
/// A waiver for a gap that no longer exists is ignored, so a closed gap cannot hide a new one.
fn apply_waivers(gaps: &mut [Gap], snapshot: &ContextSnapshot) {
    for gap in gaps.iter_mut() {
        if let Some(w) = snapshot
            .waivers
            .iter()
            .find(|w| w.gap_id == gap.id && !w.reason.trim().is_empty())
        {
            gap.waiver = Some(w.clone());
            gap.penalty = 0;
        }
    }
}

fn headline(verdict: Verdict, gaps: &[Gap], waived: usize) -> String {
    let open: Vec<&Gap> = gaps.iter().filter(|g| g.waiver.is_none()).collect();
    match (verdict, open.first()) {
        (Verdict::Ready, None) if waived > 0 => format!(
            "Ready to ship, with {waived} accepted risk{}.",
            if waived == 1 { "" } else { "s" }
        ),
        (Verdict::Ready, None) => "Ready to ship. No open gaps.".to_string(),
        (Verdict::Ready, Some(_)) => format!(
            "Ready to ship, with {} minor gap{} left.",
            open.len(),
            if open.len() == 1 { "" } else { "s" }
        ),
        (Verdict::Almost, Some(top)) => format!("Almost ready. {}.", top.title),
        (Verdict::NotReady, Some(top)) => format!("Not ready. {}.", top.title),
        (_, None) => "No open gaps.".to_string(),
    }
}

pub fn compute_brief(snapshot: &ContextSnapshot) -> ReadinessBrief {
    let mut evidence = rules::build_evidence(snapshot);
    evidence.sort_by(|a, b| a.id.cmp(&b.id));
    // The same work item can be linked twice, once as a blocker and once as a relation.
    evidence.dedup_by(|a, b| a.id == b.id);

    let signals = rules::build_signals(snapshot);
    let mut gaps = rules::collect_gaps(snapshot, &signals);
    apply_waivers(&mut gaps, snapshot);
    // Open gaps first, then worst first, then a stable order.
    gaps.sort_by(|a, b| {
        a.waiver
            .is_some()
            .cmp(&b.waiver.is_some())
            .then(a.severity.cmp(&b.severity))
            .then(a.id.cmp(&b.id))
    });

    let score = score::score(&gaps);
    let verdict = score::verdict(score, &gaps);
    let waived = gaps.iter().filter(|g| g.waiver.is_some()).count();
    let plan = plan::ship_plan(&snapshot.chain);
    let path = path::path_to_ready(&gaps, &plan);
    let decision_check = path::check_decision(snapshot, &gaps);

    ReadinessBrief {
        schema_version: 3,
        issue_key: snapshot.issue_key.clone(),
        summary: snapshot.summary.clone(),
        computed_at: snapshot.computed_at.clone(),
        freshness: freshness(snapshot),
        score,
        verdict,
        headline: headline(verdict, &gaps, waived),
        open_gaps: gaps.len() - waived,
        waived_gaps: waived,
        gaps,
        plan,
        path,
        decision_check,
        evidence,
        signals_found: signals.iter().filter(|s| s.found).count(),
        signals,
        source: snapshot.source.clone(),
        request_id: snapshot.request_id.clone(),
    }
}

/// Roll the briefs of a fix version into one release answer.
/// A release is as ready as its weakest work item, so the score is the lowest one.
/// When `truncated`, some work was never checked, so the release is never called ready.
pub fn summarise_release(briefs: &[ReadinessBrief], truncated: bool) -> ReleaseSummary {
    let count = |v: Verdict| briefs.iter().filter(|b| b.verdict == v).count();
    let (ready, almost, not_ready) = (
        count(Verdict::Ready),
        count(Verdict::Almost),
        count(Verdict::NotReady),
    );
    let verdict = if not_ready > 0 {
        Verdict::NotReady
    } else if almost > 0 || truncated {
        Verdict::Almost
    } else {
        Verdict::Ready
    };
    let mut order: Vec<&ReadinessBrief> = briefs.iter().collect();
    order.sort_by(|a, b| a.score.cmp(&b.score).then(a.issue_key.cmp(&b.issue_key)));
    let total = briefs.len();
    let headline = match (total, verdict) {
        (0, _) => "No work items in this release.".to_string(),
        (_, Verdict::Ready) => format!("Ready to ship. All {total} work items are ready."),
        (_, Verdict::Almost) if almost == 0 => format!(
            "The {total} work items checked are ready, but part of this release was not checked."
        ),
        (_, Verdict::Almost) => format!(
            "Almost ready. {ready} of {total} work items are ready, {almost} need attention."
        ),
        (_, Verdict::NotReady) => {
            format!("Not ready. {not_ready} of {total} work items block this release.")
        }
    };
    ReleaseSummary {
        total,
        ready,
        almost,
        not_ready,
        score: briefs.iter().map(|b| b.score).min().unwrap_or(100),
        verdict,
        headline,
        open_gaps: briefs.iter().map(|b| b.open_gaps).sum(),
        waived_gaps: briefs.iter().map(|b| b.waived_gaps).sum(),
        order: order.iter().map(|b| b.issue_key.clone()).collect(),
    }
}

/// Deterministic FNV-1a 64 bit hash of the key material, returned as a short hex key.
/// The same issue and gap always produce the same key.
pub fn create_task_key(input: &str) -> String {
    let mut hash: u64 = 0xcbf29ce484222325;
    for byte in input.as_bytes() {
        hash ^= u64::from(*byte);
        hash = hash.wrapping_mul(0x100000001b3);
    }
    format!("cc-{hash:016x}")
}

#[cfg(test)]
mod tests;
#[cfg(test)]
mod tests_plan;
