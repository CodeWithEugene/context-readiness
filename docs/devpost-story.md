## Inspiration

A release manager has to say one word, ship or hold, and own it.

Picture the checkout rollout. The work item looks fine. Its one blocker is known. What nobody sees is that the blocker is waiting on a payments certificate, two steps away, in work that is not in the release at all. Jira does not show it on the page, so nobody raises it, and the release goes out or stalls on something that was knowable all week.

Then there is the second failure. The meeting ends, somebody says ship, and an hour later a blocker is reopened. The person who made the call is the last to know.

The Atlassian Teamwork Graph already connects the goals, people, work and conversations that would answer both. So we built the app that reads it before the decision, and keeps reading after.

## What it does

Context Readiness answers one question for a Jira work item or a whole release. **Is it really ready to ship?**

**It names the first thing to fix.** The app follows the chain of blockers up to four steps through the Teamwork Graph and names the one work item that holds up the most. In our demo release that is a certificate outside the release, holding up three of its four work items.

**It shows the path to ready.** The fixes in order, with the score after each one, so a team knows what every hour buys.

**It watches the decision.** Record ship, and the score and open gaps go on the work item under your name. From then on the app checks again whenever the work changes. If a new serious gap opens, it mentions you on the work item and says why the decision no longer holds. Once, not on every edit.

Around those three.

- **A score anybody can recompute.** One hundred minus a fixed penalty for every open gap, across seventeen rules. Open and hidden blockers, circular waits, unowned work, goals off track, unanswered questions, stale pull requests, failed deployments and more.
- **Evidence you can see.** Every item says whether the Teamwork Graph supplied it, marked in purple.
- **Every gap ends in a decision.** Turn it into a linked Jira task, created exactly once, or accept it as a known risk with a reason and a name.
- **One click sample release.** See all of it in minutes, on any project, without preparing data.

The same brief is in three places.

1. **In Jira.** The verdict on every work item before it is opened, and a page for a whole fix version.
2. **In Rovo.** Ask the Context Readiness agent "What should we fix first, and does the ship decision still hold?"
3. **Over Atlassian MCP.** Seven tools for any agent a team already uses, with a ready made `SKILL.md`.

## How it is different

Release gates for Jira are not new, and good ones are on the Marketplace. The ones we read score a release and report what is open. We did not find one that names the first move across a chain of blockers that reaches outside the release, or that keeps watching a ship decision after it is made and tells the person who made it. That is the part we built.

## How we built it

- **Forge only, eligible for Runs on Atlassian.** `jira:issueContext`, `jira:issuePanel`, `jira:globalPage`, `rovo:agent`, seven `action` modules, `rovo:mcp` and a Jira `trigger`. No external servers, no egress and no Forge LLM calls.
- **Teamwork Graph at the centre.** Goals and their newest state, hierarchy, comments, pull requests, deployments, the owner's teams and open work, and every further step of the blocker chain.
- **Rust compiled to WebAssembly.** The rules, the score, the ship plan, the path and the decision check are one pure Rust crate with no IO, running inside the Forge function. 42 Rust tests, including property tests, and 32 JavaScript tests that cover duplicate events, races and failed writes.
- **Acts as the user.** Each brief runs as the signed in user, so nobody sees work they could not already see. The watch on a decision runs as the app, so its comment never names work in another project.

On our demo site a brief takes one to three seconds, a four item release takes about two and a half, and the alert arrived about three seconds after the blocker was reopened. Atlassian documents that events can take up to three minutes.

## Challenges we ran into

- **The graph refused our filter.** The hierarchy field answers "An operation is not implemented" when it is filtered by kind. The hidden blocker quietly fell back to Jira, and our own evidence tag told us. The app now walks the graph unfiltered and lets Jira name the direction of each link.
- **The graph only answers for a signed in user.** An event has no user behind it, so the watch reads Jira as the app and the panel reads both.
- **Telling somebody once.** Forge can deliver an event twice, and two blockers can reopen together. Each alert claims a key made from the decision and its new gaps before it comments, and gives the claim back if the comment fails.
- **Not leaking what the app can see.** The app can read work that a reader of the comment cannot, so an alert names work only from the same project.

## Accomplishments that we're proud of

- Finding the work item that holds up a release when it is not in the release.
- A ship decision that defends itself after the meeting is over.
- One brief, the same answer in Jira, in Rovo and through an external MCP client, checked end to end on a live site.

## What we learned

A score does not help anyone decide. The next move does. And a decision is not finished when it is made, because the work underneath keeps moving.

## What's next for Context Readiness

- Writing ship decisions back into the Teamwork Graph, so the next release can learn from the last one.
- Confluence decision records as evidence, beside Jira links.
- A digest for release managers who watch several releases at once.
