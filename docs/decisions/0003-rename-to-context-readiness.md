# 0003 Rename the app to Context Readiness

**Date** 2026-12-17

**Status** Accepted

## Context

The Atlassian Marketplace checks app names against its branding rules. Compass is an Atlassian product, so any name containing it must follow the App for Product format, and both Context Compass and Context Compass for Jira failed the check. The publish wizard showed the error only under the name field and never said it blocked the Next button, which is why the About app step looked stuck.

## Decision

- Rename the product to Context Readiness everywhere a person reads it, in the app UI, the Rovo agent, the MCP server name, the docs, the repository and the demo.
- List it on the Marketplace as Context Readiness for Jira.
- Keep every identifier that live installs depend on. The manifest module keys, the `cc-` Jira label used for idempotent task creation and the Marketplace app key stay as they are.

## Consequences

- Existing installs keep working and their created tasks are still found, because no key changed.
- The repository moved to `CodeWithEugene/context-readiness`. GitHub redirects the old URL.
- The first demo video and its thumbnail still say Context Compass, so the video is being redone.
