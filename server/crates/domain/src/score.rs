use crate::types::Gap;

pub const CRITICAL_PENALTY: i32 = 30;
pub const HIGH_PENALTY: i32 = 20;
pub const MEDIUM_PENALTY: i32 = 10;
pub const LOW_PENALTY: i32 = 5;
pub const BASE_CONFIDENCE: i32 = 50;

pub fn penalty(severity: &str) -> i32 {
    match severity {
        "critical" => CRITICAL_PENALTY,
        "high" => HIGH_PENALTY,
        "medium" => MEDIUM_PENALTY,
        _ => LOW_PENALTY,
    }
}

pub fn confidence_from(evidence_weights: &[i32], gaps: &[Gap]) -> u8 {
    let mut c = BASE_CONFIDENCE;
    for w in evidence_weights {
        c += *w;
    }
    for g in gaps {
        c -= penalty(&g.severity);
    }
    c.clamp(0, 100) as u8
}

pub fn label(confidence: u8) -> &'static str {
    if confidence < 40 {
        "low"
    } else if confidence < 75 {
        "medium"
    } else {
        "high"
    }
}

pub fn severity_rank(severity: &str) -> u8 {
    match severity {
        "critical" => 0,
        "high" => 1,
        "medium" => 2,
        _ => 3,
    }
}
