//! The data shapes that cross the WebAssembly boundary.
//! The Forge glue builds a `ContextSnapshot`, the rules turn it into a `ReadinessBrief`.

use serde::{Deserialize, Serialize};

/// How much a gap matters. The order is the display order, worst first.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "lowercase")]
pub enum Severity {
    Critical,
    High,
    Medium,
    Low,
}

/// The verdict a release manager reads first.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum Verdict {
    Ready,
    Almost,
    NotReady,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct SourceInfo {
    pub graph_used: bool,
    pub graph_scopes_missing: Vec<String>,
    pub fallback_used: bool,
    pub objects_found: usize,
    /// How many of the objects came from the Teamwork Graph rather than Jira REST.
    pub graph_objects: usize,
    /// True when the comments came from the graph rather than Jira REST.
    pub comments_from_graph: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct IssueLink {
    pub key: String,
    pub summary: String,
    /// one of blocks, blocked_by, parent, child, linked
    pub kind: String,
    pub status_name: String,
    pub status_category: String,
    pub assignee: Option<String>,
    /// For a blocker found by walking the graph, the direct blocker it sits behind.
    pub via: Option<String>,
    /// graph or jira
    pub source: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Comment {
    pub id: String,
    pub author: String,
    pub body: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct GoalEvidence {
    pub id: String,
    pub name: String,
    pub url: String,
    pub owner: Option<String>,
    /// Latest goal update state from the graph, for example ON_TRACK or OFF_TRACK.
    pub state: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct TeamEvidence {
    pub id: String,
    pub display_name: String,
}

/// A pull request linked to the work.
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct ReviewEvidence {
    pub id: String,
    pub title: String,
    pub url: String,
    /// open, draft, merged or declined
    pub state: String,
    /// approved, needs_work, unapproved or none
    pub approval: String,
    pub days_since_update: u32,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct DeploymentEvidence {
    pub id: String,
    pub name: String,
    pub url: String,
    /// successful, failed, rolled_back, in_progress, pending, cancelled or unknown
    pub state: String,
    pub environment: String,
}

/// A page or document linked to the work, the place a decision is written down.
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct DocumentEvidence {
    pub id: String,
    pub title: String,
    pub url: String,
}

/// A gap somebody consciously accepted, with a reason, instead of closing it.
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Waiver {
    pub gap_id: String,
    pub by: String,
    pub at: String,
    pub reason: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct ContextSnapshot {
    pub issue_key: String,
    pub issue_id: String,
    pub summary: String,
    pub issue_type: String,
    pub status_name: String,
    pub status_category: String,
    pub assignee: Option<String>,
    pub reporter: Option<String>,
    pub labels: Vec<String>,
    pub links: Vec<IssueLink>,
    pub comments: Vec<Comment>,
    pub goals: Vec<GoalEvidence>,
    pub teams: Vec<TeamEvidence>,
    pub reviews: Vec<ReviewEvidence>,
    /// Newest first.
    pub deployments: Vec<DeploymentEvidence>,
    pub documents: Vec<DocumentEvidence>,
    /// Open work items assigned to the owner, across the site.
    pub owner_open_work: Option<u32>,
    /// Days past the due date, when the work is not done.
    pub days_overdue: Option<u32>,
    pub waivers: Vec<Waiver>,
    pub source: SourceInfo,
    pub computed_at: String,
    pub request_id: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Evidence {
    pub id: String,
    pub kind: String,
    pub title: String,
    pub summary: String,
    pub source_type: String,
    pub source_id: String,
    pub url: String,
    /// True when the Teamwork Graph supplied this item.
    pub from_graph: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Gap {
    /// Stable identity, the code plus its subject, used for waivers.
    pub id: String,
    pub code: String,
    pub severity: Severity,
    pub title: String,
    pub detail: String,
    pub suggested_action: String,
    /// Points this gap takes off the score. Zero once waived.
    pub penalty: u8,
    pub waiver: Option<Waiver>,
    pub evidence_ids: Vec<String>,
}

/// One of the context signals the brief looks for.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Signal {
    pub key: String,
    pub label: String,
    pub found: bool,
    pub detail: String,
    pub from_graph: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ReadinessBrief {
    pub schema_version: u32,
    pub issue_key: String,
    pub summary: String,
    pub computed_at: String,
    pub freshness: String,
    /// 0 to 100, one hundred minus the penalty of every open gap.
    pub score: u8,
    pub verdict: Verdict,
    /// One sentence a person can repeat.
    pub headline: String,
    pub open_gaps: usize,
    pub waived_gaps: usize,
    pub gaps: Vec<Gap>,
    pub evidence: Vec<Evidence>,
    pub signals: Vec<Signal>,
    pub signals_found: usize,
    pub source: SourceInfo,
    pub request_id: String,
}

/// The rollup a release manager reads for a whole fix version.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ReleaseSummary {
    pub total: usize,
    pub ready: usize,
    pub almost: usize,
    pub not_ready: usize,
    /// The lowest score in the release, a release is as ready as its weakest item.
    pub score: u8,
    pub verdict: Verdict,
    pub headline: String,
    pub open_gaps: usize,
    pub waived_gaps: usize,
    /// Issue keys, worst first.
    pub order: Vec<String>,
}
