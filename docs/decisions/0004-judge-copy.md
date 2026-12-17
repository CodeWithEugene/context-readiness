# 0004 A separate judge copy of the app

**Date** 2026-12-17

**Status** Accepted

## Context

The app was submitted for Marketplace listing on December 17 under its original app id. From that moment the developer console installation link for that app stopped installing anything. It shows "Now listed on Atlassian Marketplace" and sends the visitor to the listing, and the listing is not public while it is in review. A judge following the link in the Devpost submission could not install the app at all. This was found by opening the submitted link as a judge would.

The Codegeist organizers describe the fix in the forum. A listed app needs a separate unlicensed copy, with its own app id and the same code, for the installation link.

## Decision

- Keep the original app, `61c3dd5a-b12b-4190-acfe-33417410d752`, as the Marketplace app. Its listing and review ticket back the Marketplace bonus prize field.
- Register a second app named Context Readiness as the judge copy. The Devpost installation link and app id point at it.
- `server/manifest.yml` keeps the Marketplace app id. `server/scripts/deploy-judge-copy.sh` deploys the same code to the judge copy by swapping the id for the length of one deploy.
- Nothing in the code may name an app id. The MCP endpoint shown in the app is built from the running app's own id.

## Consequences

- Every release is deployed twice, once per app, with the same commit.
- The two apps do not share Forge storage. That is safe, because idempotent task creation keys on a Jira label, and waivers and decisions live in a Jira issue property.
- A site with both apps installed shows two panels, so install only one per site.
