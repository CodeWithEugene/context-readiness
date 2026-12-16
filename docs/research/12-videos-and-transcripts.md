# Video notes and transcripts

Transcripts were pulled with yt-dlp on December 16, 2026. Auto generated captions include small errors in names, for example "Jurro" for Jira, "Robo" for Rovo, "Lass" for Lars, "Atlashian". The facts are still usable.

## Building a Rovo agent with Forge, https://www.youtube.com/watch?v=nmGTbxCnzvw

A short walkthrough of the `rovo:agent` module and an action, by Lars from Atlassian.

1. Activate Rovo on the Atlassian site and install the Forge CLI. The video says `npm install -g @forge/cli@latest`. Upgrade to CLI 10.8 or later to get the agent and action templates.
2. Create the app with `forge create`. Choose the Rovo context, then the Rovo agent and action category, then the `rovo:agent` template. The files are `manifest.yml`, `package.json` and `src/index.js`.
3. Edit `manifest.yml` under `modules`, `rovo:agent`, with a `key` as the unique identifier, a `name`, a `description` shown in the Rovo catalog, a `prompt` that defines personality, and conversation starters. Under `actions`, declare each function the agent can call, with a key, a function handler, an `actionVerb`, and `inputs`.
4. In `src/index.js`, the exported function is the action handler.
5. Deploy with `forge deploy`, install with `forge install`, pick the product and paste the site URL.
6. Open the Rovo chat sidebar, browse agents, select the agent and chat. The action runs and shows in `forge logs`.

Takeaway. The minimal winning Rovo agent path is genuinely a template plus a prompt plus one action. That means an agent layer is cheap to add, which is exactly why generic agent entries will be crowded. The differentiation must come from the data and the decision, not the agent plumbing.

## Codegeist 2026 Build Session, https://youtu.be/6h-utBbScWE

Danny Thompson and Adam Moore, roughly 47,000 characters of transcript. The session covers building AI workflows with Forge and Rovo, with live Q and A. Key themes that recur through the transcript.

- Forge is the platform, hosting, API auth and multiple environments built in.
- Rovo is the AI layer teams are nudged toward, rather than paying for Forge LLMs.
- The session walks through building an AI workflow end to end and answers audience questions about getting started.

Full transcript is available locally at `/tmp/yt/6h-utBbScWE.txt` on the research machine. Re-fetch with `yt-dlp --skip-download --write-auto-subs --sub-langs "en.*" --sub-format vtt`.

## Codegeist 2026, Getting Started, https://youtu.be/uac46B7aXmA

The official setup video, environment, Forge CLI, dev site. YouTube rate limited the subtitle fetch at the time of research. Re-fetch later if details are needed. The Resources page covers the same setup in text.

## Inside Codegeist 2025, how the winners built on Forge, https://www.youtube.com/watch?v=ZLCA6codo8E

The most valuable video for strategy. Around 34,000 characters. Host, Karina White, product marketing on the Forge team, then the three 2025 first place teams.

Host's framing.

- 3,500 plus sign ups, 300 projects submitted, 8 week build window, $120,000 in prizes.
- Judging lens, quality of the idea, implementation, and impact, could it realistically help real teams.
- Patterns across entries, practical AI, automation and integration between Jira and Confluence, and a noticeable number of apps that keep data fully on Atlassian for security sensitive teams.

Tempo, Secure Notes for Jira, first place Software Teams.

- Problem, let teams store secrets inside Jira issues without Atlassian or the vendor reading them, without another password manager, with audit logs.
- First prototype in 2023 used Custom UI, legacy Forge runtime, standard Forge storage. Hit a wall on audit logs and storage limits.
- Forge SQL in 2025 unlocked a real relational database with per customer isolation. They built an open source Forge SQL ORM with type safe migrations.
- Lost a previous hackathon by not reading the screenshot rules carefully. Lesson, read the rules.
- Zero trust design, a vault with two keyholes, Atlassian auth plus a separate encryption key. Browser side encryption in Custom UI with React.
- Over 80 percent unit test coverage, Snyk and Sonar security scans, shared schema validation between frontend and backend, Forge Realtime for live UI, Atlassian design system with dark mode.
- Built in public on the developer forum and LinkedIn, was named in an Atlassian blog post before winning.
- Now live on the Marketplace. Next steps, JSM, encrypted file attachments with Forge object storage, hardware keys.

ABC Apps, Frank, first place Business Teams.

- HR and people context across Jira and Confluence. Employees as Jira work items so native permissions, workflows and automations apply.
- Confluence is the source of truth for HR policy, with a dedicated onboarding space and a personalized onboarding doc per employee.
- A Rovo agent that knows the employee's role, manager and company context, answering with permission aware info.
- Whole team involved from day one, a PRD, AI prototyping, fast user research, and total focus on one app for four weeks.
- Their advice, focus, a PRD, user research can be fast, trust your team, work async, and start a little earlier than they did.

Deiser, FleetOps, first place Specialized Industries.

- A driver emails a photo of an incident. AI reads the vehicle plate and the problem, matches the vehicle in Jira Assets, and opens a ticket with the right priority, classification and description.
- A Rovo agent gives fleet managers visual and actionable insights.
- They picked the transportation and logistics sector deliberately after a structured discovery process in Jira Product Discovery and a RICE review.
- They tried Forge LLM first and found it did not support image recognition at the time, so they switched to an external model. Advice, if you hit a blocker with little time, change path fast and stay flexible.
- They moved fleet inventory into Jira Assets rather than a custom database, because Assets is built for inventory and ties to Jira work items.
- They made it plug and play, default asset architecture and test scenarios so a judge testing hundreds of apps sees value immediately.
- The logo itself tells the story, a pink truck and a yellow incident connected because FleetOps resolves it.
- Advice, solve a real problem, focus on the value proposition, spend time on the idea before coding, and use Codegeist as the window to explore ideas you lacked time for.

## What the videos add beyond the docs

1. The winning apps were not wrappers, they were deep, opinionated products with a point of view.
2. The winners all had a repeatable process, PRD, discovery, research, focus, and they treated the hackathon like a product launch.
3. The judges reward platform compliance and security, tests and scanning were mentioned explicitly by a winner.
4. The most repeated advice from winners is read the rules carefully and make the app plug and play for a hurried judge.
