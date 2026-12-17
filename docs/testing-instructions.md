# Testing instructions for judges

Context Readiness is a Forge app for Jira. It builds a Ship Readiness Brief for any Jira issue from the Teamwork Graph and Jira data, exposes the same brief to a Rovo agent and to Atlassian MCP tools, and lets you turn gaps into linked follow up tasks.

## Requirements

- A Jira Cloud site with Rovo enabled. The free Codegeist development site meets this.
- An organization admin to grant the Teamwork Graph scopes when installing.

## Install

1. Open the installation link from the Devpost submission.
2. Install the app in Jira and approve the scopes listed on the install screen. The Teamwork Graph scopes are `read:graph:issue:jira`, `read:graph:user:atlassian`, `read:graph:team:atlassian`, `read:graph:goal:atlassian`, `read:graph:issue-comment:jira`. Also approve `storage:app` for the brief cache, and `read:jira-work` and `write:jira-work` for reading issues and creating linked tasks.
3. If your site asks an organization admin to grant graph scopes, open Atlassian Administration, Connected Apps, Context Readiness, Permissions, and enable the graph scopes. Allow about a minute for propagation.

## Test the issue panel

1. Open any Jira issue and create or link some context first, so the graph and Jira have evidence to read. A quick path, set an assignee, add a link to another issue, add a label `needs-decision`, and leave a comment that ends with a question mark.
2. On the issue page, click **View app actions** near the summary, then choose **Context Readiness**. The panel opens in the issue sidebar.
3. The panel shows a confidence score out of 100 with a label, a freshness chip, the list of gaps sorted by severity, and the evidence list. Each gap shows a severity, a title and a detail.
4. Click **Show evidence** on a gap to see the evidence behind it.
5. Click **Create follow up task** on a gap. A task is created in the same project and linked to the issue. A success message shows the new task key. Click the same button again and the existing task is reused, never a duplicate.
6. Click **Refresh brief** to recompute.

What to expect on a fresh issue with little data, the brief is marked partial, confidence is medium, and one gap `GOAL_UNLINKED` appears. That is correct, the issue has no linked goal and the graph has no context for it.

## Test the global page

1. Open the Context Readiness app from the Jira top navigation apps menu, or the app's global page URL.
2. The Getting started page lists the capability status and the steps for a fresh site.
3. Under Release readiness, paste up to ten issue keys, for example `PLAT-33509, TD-1`, and click Check readiness. The table shows each issue's confidence, gap count and freshness.

## Test the Rovo agent

1. Open **Rovo Chat** on the site.
2. Find the agent **Context Readiness** in the agent catalog. You can also mention it.
3. Ask, `Is PLAT-33509 ready to ship?`. The agent calls the readiness action and answers with the top gaps and the confidence score.
4. Ask, `Create the tasks for the top gaps`. The agent creates linked follow up tasks, one per gap, and repeated requests reuse the same task.

## Test the Atlassian MCP tools

Context Readiness exposes three tools through the Atlassian MCP server, `getShipReadiness`, `listContextGaps` and `createGapTask`. On a development install the names carry a `_development` suffix.

1. In Rovo Studio, create a custom agent and enable the Context Readiness tools, or connect an MCP compatible client such as Claude or Cursor to the Atlassian MCP server for your site.
2. List the tools and confirm the three above appear.
3. Call `getShipReadiness` with an issue key, for example `{"issueKey": "PLAT-33512"}`. It returns the confidence, the readiness flag and the top gaps.
4. Call `createGapTask` with the issue key and a gap code such as `GOAL_UNLINKED`. It returns the linked task key, and repeating it returns the same key.

## What the app does not do

- It does not call Forge LLMs and makes no external network calls. Every call goes to Atlassian APIs through Forge.
- It does not write to the Teamwork Graph in this version. It reads the graph and writes to Jira.
- Data stays on Forge hosted storage inside your tenant.
