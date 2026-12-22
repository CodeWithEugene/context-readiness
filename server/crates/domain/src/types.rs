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
    /// How many steps away a blocker is, one for a direct blocker.
    pub depth: u32,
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
    /// The open blockers around this work item, as far as they were walked.
    pub chain: BlockerMap,
    /// The last ship or hold decision, with what was known when it was made.
    pub decision: Option<DecisionRecord>,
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
    #[serde(default)]
    pub plan: ShipPlan,
    /// The moves from today's score to ready. Empty when the work is ready.
    #[serde(default)]
    pub path: Vec<PathMove>,
    #[serde(default)]
    pub decision_check: Option<DecisionCheck>,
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

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct BlockerNode {
    pub key: String,
    pub summary: String,
    pub status_name: String,
    pub status_category: String,
    pub assignee: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct BlockerEdge {
    pub blocker: String,
    pub blocked: String,
    /// graph or jira
    pub source: String,
}

/// Work items and who blocks whom. One target for a work item, many for a release.
#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct BlockerMap {
    pub targets: Vec<String>,
    pub nodes: Vec<BlockerNode>,
    pub edges: Vec<BlockerEdge>,
    /// True when the walk stopped before the chain ended.
    pub truncated: bool,
}

/// The one work item to finish first.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct FirstMove {
    pub key: String,
    pub summary: String,
    pub status_name: String,
    pub assignee: Option<String>,
    /// The targets that cannot ship while this is open.
    pub holds: Vec<String>,
    /// How many work items sit on the longest chain that starts here.
    pub chain_length: usize,
    /// True when it is not one of the targets, so nobody looking at the release would see it.
    pub outside: bool,
    pub from_graph: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PlanItem {
    pub key: String,
    pub summary: String,
    pub status_name: String,
    pub assignee: Option<String>,
    pub waits_on: Vec<String>,
    pub holds: usize,
    pub is_target: bool,
    pub from_graph: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PlanStep {
    pub step: usize,
    pub items: Vec<PlanItem>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ShipPlan {
    pub headline: String,
    pub first_move: Option<FirstMove>,
    /// Everything in a step can go in parallel once the step before it is done.
    pub steps: Vec<PlanStep>,
    /// Groups of work items that wait on each other.
    pub cycles: Vec<Vec<String>>,
    pub targets: usize,
    pub truncated: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PathMove {
    pub gap_ids: Vec<String>,
    pub action: String,
    /// The work item to finish, when the move is about one.
    pub subject: Option<String>,
    pub score_after: u8,
    pub verdict_after: Verdict,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct DecisionRecord {
    pub decision: String,
    /// Every gap that was listed at the decision. Absent on decisions from before version 4.
    pub baseline: Option<Vec<String>>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct BrokenBy {
    pub gap_id: String,
    pub title: String,
    pub detail: String,
}

/// Whether the recorded ship decision is still true.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct DecisionCheck {
    pub holds: bool,
    pub broken_by: Vec<BrokenBy>,
    pub headline: String,
}
