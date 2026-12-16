# Timeline, logistics and submission mechanics

## Today

Research date is December 16, 2026. Submission closes December 22, 2026 at 12:00 pm Pacific. That leaves six days including the deadline day. Judging starts January 5, 2027.

## What the six days have to produce

| Day | Must exist by end of day |
| --- | --- |
| December 16 | Concept locked, spec written, Forge app scaffolded, dev site provisioned, first working path deployed |
| December 17 | Core feature working end to end in the dev site, second bonus capability in the manifest |
| December 18 | All bonus modules in place, test scenario and seed data ready, basic UI polish |
| December 19 | Demo recorded, video edited and uploaded as public on YouTube |
| December 20 | Installation link live on a second app, testing instructions written, submission form drafted |
| December 21 | Submit the entry early, then keep improving on a copy if there is time |
| December 22 | Deadline buffer, only fix critical issues, do not touch the locked submission |

## Getting the Forge environment ready

The Resources page gives the official setup path.

1. Install Node 20 or later.
2. Install the Forge CLI, `pnpm add -g @forge/cli` for us, the docs say `npm install -g @forge/cli` for others.
3. Create an Atlassian API token at https://id.atlassian.com/manage/api-tokens and run `forge login`.
4. Provision the free Codegeist development site with `forge site provision`. It lasts 90 days, includes Jira, Confluence, Jira Service Management, Rovo Enterprise, Studio and seeded demo data, and only one active site is allowed per account.
5. Install the app with `forge install --demo-site`.
6. Verify that Jira loads, Confluence loads at `/wiki`, and Rovo Chat is available.

An official update stressed, use the free Rovo enabled Codegeist development site, not a regular Atlassian Cloud trial, because Rovo may not be available on standard trials and the agents could not be tested.

Judges' sites will have Rovo, the Teamwork Graph API and Forge LLMs enabled, per the organizer answer in `08-competitor-and-community-signals.md`.

## Installing our own tooling

The planning assumption in `AGENTS.md` is that we use Forge for the thin glue, Rust for the core, and pnpm for JS. What we actually need installed to execute.

- `forge` CLI, installed on December 16, 2026 with `pnpm add -g @forge/cli --config.node-linker=hoisted`, version 16.1.0. The hoisted linker was needed because pnpm's default layout left a transitive `tslib` unresolvable. It warns that Node 22 or 24 is supported and the machine runs Node 26.13.1.
- An Atlassian developer account and API token to run `forge login`. Done on December 16, 2026, logged in as Eugene Mutembei, token read from `server/.env` which is gitignored.
- The Codegeist development site is provisioned. Site name `one-atlas-dqzk`, URL https://one-atlas-dqzk.atlassian.net, status active, expires 2027-03-16. It includes Jira, Confluence, Jira Service Management, Rovo Enterprise and Studio.
- `cargo`, `rustc`, `rustup`, already installed.
- `pnpm`, already installed.
- Optional, `cargo nextest`, `cargo llvm-cov`, `cargo mutants`, `cargo deny`, `cargo audit`, `gitleaks`, not confirmed installed. Install with `cargo install` or `brew` when the Rust workspace is created.

If we host a Rust service for an A2A remote agent or a Forge Remote endpoint, it needs a public HTTPS address. Options are Cloudflare Tunnel with `cloudflared`, already installed, or a hosted box. This is a real cost in time, and it is the main argument for keeping the core inside Forge unless the assignable agent bonus is the target.

## Forge platform limits and costs, from the docs

- Forge moved to consumption based pricing from January 1, 2026, with a free usage allowance. Quotas are retired, platform limits remain.
- Separate limits exist for invocations, resources, environment variables, key value storage, Forge SQL, object store, Forge LLMs, container service REST calls, web triggers, async events, app and developer accounts, scheduled triggers, and Realtime. Each is documented on the Forge platform limits page, https://developer.atlassian.com/platform/forge/platform-quotas-and-limits/
- Forge LLMs are optional and not enabled by default. The hackathon does not provide credits. The overview says many AI use cases can be built with Rovo instead.
- A forum poster asked how many sites judges install on so they could budget LLM costs. There is no published answer yet. Treat LLM usage as a cost we should cap in the app, with a per site daily limit that the testing instructions explain.

## The submission form, field by field

From the official checklist update and the rules.

1. **Project name and tagline.**
2. **Description**, the features and functionality.
3. **How the project meets the main technology requirement.** Explicitly name Forge and the Atlassian product or platform capability integrated.
4. **Category**, selected with a short explanation.
5. **Bonus prizes**, each selected, with any write up, plus the Marketplace bonus prize URL if that bonus is claimed.
6. **Installation link**, from Start sharing your app in the developer console.
7. **App ID** from the Developer Console.
8. **Testing instructions**, every configuration step and integration in full.
9. **Demo video link**, public YouTube, under five minutes.
10. **Project start date.**
11. **Which AI tools were leveraged while working on this project**, a required question. Answer honestly and explain how they were used.
12. **Forge feedback question** and survey questions.
13. **Eligibility checkboxes.**
14. **Teammates**, invite them and have them accept.
15. If we are building on an existing app, explain what was built or changed during the submission period.

## Distribution and the installation link

From the Atlassian distribution docs and forum answers.

- Apps set to Not sharing can only be installed by contributors. Non contributors need the distribution status set to Sharing within organization or Sharing.
- Sharing generates an installation link that a site admin uses to install the app.
- An app that is listed or submitted for listing on the Marketplace cannot use this installation link flow. The answer is a second, unlicensed copy under a separate app ID for judges, while the listing link goes in the bonus field.
- The installation link is visible to judges and organizers. Lock it down in testing instructions so nobody else installs it and burns our LLM costs.

## Demo video mechanics

Rules and official tips combined.

- Under five minutes, ideally three and a half.
- Public on YouTube and uploaded early.
- Shows the real app working inside the Atlassian product integrated with.
- Calls out how Forge is used and every bonus prize feature.
- No third party trademarks or copyrighted music unless permitted. The official 2026 artwork and Atlassian names used descriptively are fine, a random song is not.
- Structure that scores well on Presentation.
  1. 0:00 to 0:20, the person and the pain, named in one sentence.
  2. 0:20 to 0:50, the promise, what changes with our app.
  3. 0:50 to 3:00, live demo, end to end, on a seeded judge site, including the bonus features and the context source.
  4. 3:00 to 3:40, under the hood, Forge modules, Rust core, Teamwork Graph, MCP, agents.
  5. 3:40 to 4:10, impact, the number, who benefits, what is next, Marketplace.
- Record the live app, not slides. Show at least one real error or edge state if time allows, judges like proof the thing is real.

## What is in the judge's hands for minutes

Assume the judge reads the Devpost page for two minutes, runs the app for three to five minutes from our instructions, and watches the first two minutes of the video unless it grabs them. Optimize all three surfaces for that.

- The Devpost page needs a scannable top. One sentence, one screenshot, one bullet list of what it does and which bonuses it claims.
- Testing instructions need a zero to value path in five steps or fewer, with the seed data loaded by default.
- The video opens with the hook, not an introduction.
