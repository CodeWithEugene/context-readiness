use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SourceInfo {
    #[serde(default)]
    pub graph_used: bool,
    #[serde(default)]
    pub graph_scopes_missing: Vec<String>,
    #[serde(default)]
    pub fallback_used: bool,
    #[serde(default)]
    pub objects_found: usize,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct IssueLink {
    pub key: String,
    #[serde(default)]
    pub summary: String,
    /// one of blocks, blocked_by, parent, child, linked
    #[serde(default)]
    pub kind: String,
    #[serde(default)]
    pub status_name: String,
    #[serde(default)]
    pub status_category: String,
    #[serde(default)]
    pub assignee: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Comment {
    pub id: String,
    #[serde(default)]
    pub author: String,
    #[serde(default)]
    pub body: String,
    #[serde(default)]
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct GoalEvidence {
    pub id: String,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub url: String,
    #[serde(default)]
    pub owner: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TeamEvidence {
    pub id: String,
    #[serde(default)]
    pub display_name: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ReviewEvidence {
    pub id: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub url: String,
    #[serde(default)]
    pub state: String,
    #[serde(default)]
    pub days_since_update: u32,
}

#[derive(Serialize, Deserialize, Clone, Debug, Default, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ContextSnapshot {
    pub issue_key: String,
    #[serde(default)]
    pub issue_id: String,
    #[serde(default)]
    pub summary: String,
    #[serde(default)]
    pub issue_type: String,
    #[serde(default)]
    pub status_name: String,
    #[serde(default)]
    pub status_category: String,
    #[serde(default)]
    pub assignee: Option<String>,
    #[serde(default)]
    pub reporter: Option<String>,
    #[serde(default)]
    pub labels: Vec<String>,
    #[serde(default)]
    pub links: Vec<IssueLink>,
    #[serde(default)]
    pub comments: Vec<Comment>,
    #[serde(default)]
    pub goals: Vec<GoalEvidence>,
    #[serde(default)]
    pub teams: Vec<TeamEvidence>,
    #[serde(default)]
    pub reviews: Vec<ReviewEvidence>,
    #[serde(default)]
    pub source: SourceInfo,
    #[serde(default)]
    pub computed_at: String,
    #[serde(default)]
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
    pub weight: i32,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Gap {
    pub code: String,
    pub severity: String,
    pub title: String,
    pub detail: String,
    pub suggested_action: String,
    pub resolved: bool,
    pub evidence_ids: Vec<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct ReadinessBrief {
    pub schema_version: u32,
    pub issue_key: String,
    pub computed_at: String,
    pub freshness: String,
    pub confidence: u8,
    pub confidence_label: String,
    pub evidence: Vec<Evidence>,
    pub gaps: Vec<Gap>,
    pub source: SourceInfo,
    pub request_id: String,
}
