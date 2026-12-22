# Privacy policy

Context Readiness is a Forge app for Jira. It runs on Atlassian's Forge platform and stores its data inside the customer's Atlassian tenant.

## What the app stores

- A short lived readiness brief cache, one per person and issue, in Forge hosted storage. Each cached brief is removed after 15 minutes. It is never shown to another person.
- A record of follow up tasks the app created, holding an issue key, a gap code and the created task key, so a retry never creates a duplicate.
- The ship decisions being watched, holding the issue key, the time and score of the decision, the Atlassian account id and display name of the person who made it, and the identifiers of the gaps open at that moment. This is removed after 90 days, or when a hold is recorded.
- Accepted risks and decisions, on the Jira work item itself.

The app does not collect, transmit or sell personal data. It does not send data to any external service. Reads and writes go to Atlassian APIs through Forge as the signed in user. The watch on a ship decision is the one exception. It reads Jira as the app when a watched work item changes, and comments as the app, without naming work in another project.

## Contact

For privacy questions, open an issue at https://github.com/CodeWithEugene/context-readiness/issues
