# Context Readiness

**Build with context. Ship with confidence.**

Context Readiness is a Forge app for Jira, and our entry for [Codegeist 2026](https://codegeist2026.devpost.com/). It answers one question about a work item or a whole release. Is it really ready to ship?

It reads the goals, people, dependencies, conversations, pull requests and deployments around the work from the Atlassian Teamwork Graph and Jira, and returns a verdict a release manager can act on and defend.

- Devpost, https://devpost.com/software/context-readiness-for-jira
- Demo video, https://youtu.be/iuEumHw5zd0
- Try it, follow [docs/testing-instructions.md](docs/testing-instructions.md). It takes about five minutes and one click creates a sample release.

## The problem

A release manager has to say ship or hold, and the answer is spread across linked work, comments, goals, reviews and people. Two things go wrong. The blocker of a blocker is not linked to the release work at all, so the work item page never shows it. And the decision is made once, in a meeting, then something reopens and nobody tells the person who said ship.

## What it does

| | |
| --- | --- |
| **The first move** | Follows the chain of blockers up to four steps and names the one work item that holds up the most, even when it is not in the release |
| **A path to ready** | The fixes in order, with the score after each one |
| **A decision that is watched** | After Record ship, the app rechecks when the work changes. If a new serious gap opens, it mentions the person who decided, on the work item, with the reason |
| **A verdict and a score** | Ready, almost ready or not ready, with a score out of 100. The score is one hundred minus a fixed penalty for every open gap, so it explains itself |
| **Seventeen rules** | Open blocker, hidden blocker two or more steps away, circular wait, blocker with no owner, open child work, no owner, no goal, goal off track, decision not recorded, pull request open, stale or with changes requested, failed deployment, open question, overdue, owner stretched, thin context |
| **Graph evidence you can see** | Every evidence item says whether the Teamwork Graph supplied it, and seven context signals show what was found and what was missing |
| **Every gap ends in a decision** | Turn it into a linked Jira task, created exactly once, or accept it as a known risk with a reason and a name |
| **A decision on the record** | Record ship or hold, and the score, open gaps and accepted risks are posted on the work item for the audit trail |
| **A whole release at once** | Pick a project and a fix version to see every work item, worst first. A release is as ready as its weakest work item |

The same brief is available in three places.

1. **In Jira.** A panel on every work item that shows the verdict before you open it, and a release page.
2. **In Rovo.** The Context Readiness agent answers for a work item or a release, creates the follow up tasks and records the decision.
3. **Over Atlassian MCP.** Seven tools that any agent a team already uses can call. A ready made skill file is in [docs/skill/context-readiness/SKILL.md](docs/skill/context-readiness/SKILL.md).

## How it is built

```text
Jira issue panel, release page      Rovo agent      Atlassian MCP clients
              \                         |                    /
               +------------ Forge functions (Node) --------+
                                   |
        Jira REST (floor)    Teamwork Graph API    Forge storage (cache)
                                   |
                  snapshot  ->  Rust rules compiled to WebAssembly  ->  brief
```

- **Forge only.** Modules `jira:issueContext` with a dynamic status, `jira:issuePanel`, `jira:globalPage`, `rovo:agent`, seven `action` modules, `rovo:mcp` and a Jira `trigger`. No external servers, no egress, no Forge LLM calls, and it is eligible for Runs on Atlassian.
- **Teamwork Graph.** One request with aliased root fields returns the linked goals, every hierarchy kind, comments, pull requests and deployments. Follow up requests return goal states, the owner's teams and open work, and each further step of the blocker chain. See [server/src/services/teamworkGraph.js](server/src/services/teamworkGraph.js).
- **Rust core.** The rules and the score are a pure Rust crate with no IO, compiled to WebAssembly and run inside the Forge function. See [server/crates/domain/src/rules.rs](server/crates/domain/src/rules.rs).
- **Acts as the user.** Every brief runs as the signed in user, so nobody sees work they could not already see. The one exception is the watch on a ship decision, which reads Jira as the app and never names work in another project.
- **Idempotent writes.** A follow up task carries a deterministic Jira label, so the panel, Rovo and MCP all find the same task. Accepted risks and decisions live in a Jira work item property, so every surface reads the same record.

## Run the checks

```bash
cd server && pnpm install && pnpm run check
```

That runs `cargo fmt`, `cargo clippy` with warnings as errors, 42 Rust tests including property tests, 32 JavaScript tests on the mapping layer, the chain walk, the decision watch and the WebAssembly boundary, and `forge lint`.

## Repository layout

| Path | Contents |
| --- | --- |
| `server/` | The Forge app, the Rust crates and the tests. See [server/README.md](server/README.md) |
| `client/` | Reserved for a standalone client. The app's UI Kit code ships with the Forge app, see [client/README.md](client/README.md) |
| `docs/` | The specification, decisions, research, judge instructions and the demo film pipeline. See [docs/README.md](docs/README.md) |

Contributors and agents follow `AGENTS.md`.

## Codegeist 2026

Category, Apps for Software Teams. Bonus prize entered, Best apps with Teamwork Graph integration. The app also carries a `rovo:agent`, a `rovo:mcp` module and a Marketplace listing in review. The challenge brief, rules, prizes and our strategy are in [docs/research/00-index.md](docs/research/00-index.md), and the submission status is in [docs/submission.md](docs/submission.md).
