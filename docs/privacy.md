# Privacy policy

Context Readiness is a Forge app for Jira. It runs on Atlassian's Forge platform and stores its data inside the customer's Atlassian tenant.

## What the app stores

- A short lived readiness brief cache per issue, keyed by issue key, in Forge hosted storage. Each cached brief is removed after 15 minutes.
- A record of follow up tasks the app created, holding an issue key, a gap code and the created task key, so a retry never creates a duplicate.

The app does not collect, transmit or sell personal data. It does not send data to any external service. All reads and writes go to Atlassian APIs through Forge, as the signed in user.

## Contact

For privacy questions, open an issue at https://github.com/CodeWithEugene/context-readiness/issues
