//! The score. One hundred, minus a fixed penalty for every open gap. Nothing else.

use crate::types::{Gap, Severity, Verdict};

/// Points a gap of each severity takes off the score.
pub fn penalty(severity: Severity) -> u8 {
    match severity {
        Severity::Critical => 30,
        Severity::High => 20,
        Severity::Medium => 10,
        Severity::Low => 5,
    }
}

/// One hundred minus the penalties of the gaps that are still open.
pub fn score(gaps: &[Gap]) -> u8 {
    let lost: u32 = gaps.iter().map(|g| u32::from(g.penalty)).sum();
    100u32.saturating_sub(lost) as u8
}

/// Ready needs a score of 80 or more with no open critical or high gap.
/// An open critical gap is never better than not ready.
pub fn verdict(score: u8, gaps: &[Gap]) -> Verdict {
    let open = |s: Severity| gaps.iter().any(|g| g.waiver.is_none() && g.severity == s);
    if open(Severity::Critical) || score < 50 {
        Verdict::NotReady
    } else if open(Severity::High) || score < 80 {
        Verdict::Almost
    } else {
        Verdict::Ready
    }
}
