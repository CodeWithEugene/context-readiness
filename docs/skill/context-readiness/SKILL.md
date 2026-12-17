---
name: context-readiness
description: Check whether a Jira issue is ready to ship, list its context gaps, and create linked follow up tasks, using the Context Readiness tools on the Atlassian MCP server.
---

# Context Readiness

Use these tools when you need to answer whether a Jira issue or release is ready, what is missing before it ships, or to turn a readiness gap into a Jira task.

All three tools are exposed through the Atlassian MCP server by the Context Readiness Forge app. They read the Atlassian Teamwork Graph and Jira data, and act as the signed in user.

## Tools

### get_ship_readiness

Use when the user asks whether an issue is ready to ship, or wants a readiness summary.

Input.
- `issueKey`, string, required, for example `PLAT-33509`.

Returns the issue key, a confidence score from 0 to 100 with a label, a freshness value of fresh or partial, a `readyToShip` boolean, the top five gaps with code, severity, title, detail and suggested action, and the evidence count.

### list_context_gaps

Use when the user asks what is blocking an issue, or wants every gap listed.

Input.
- `issueKey`, string, required.

Returns every gap for the issue with code, severity, title, detail, suggested action and evidence ids. Gap codes include `NO_OWNER`, `BLOCKED_BY_OPEN`, `GOAL_UNLINKED`, `DECISION_MISSING`, `REVIEW_STALE`, `DEPENDENCY_UNOWNED` and `COMMENT_UNRESOLVED`.

### create_gap_task

Use when the user confirms they want a follow up task for a specific gap. Confirm with the user before calling it.

Input.
- `issueKey`, string, required.
- `gapCode`, string, required, one of the gap codes above.

Returns the linked Jira task key and whether it was created now or reused. Repeating the same call returns the same task, so it is safe to retry.

## Example flow

1. The user asks, is PLAT-33509 ready to ship?
2. Call `get_ship_readiness` with `{"issueKey": "PLAT-33509"}`.
3. Report the confidence and the top gap in one sentence.
4. If the user then says, create the tasks, call `create_gap_task` for each gap code they approve.
5. Report the created task keys and the links.

## Notes

- Never invent gaps or evidence. Quote only what the tools return.
- If a tool returns `ISSUE_NOT_FOUND` or `PERMISSION_DENIED`, tell the user plainly and ask for a different issue key.
- A partial freshness value means the Teamwork Graph returned no data for this issue, so the brief uses Jira data only. Say so when reporting.
