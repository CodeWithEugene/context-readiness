# Judging criteria

## How judging works

**Stage one is pass or fail.** The submission must reasonably fit the theme and reasonably apply the required APIs and SDKs. A shallow demo with no real Forge integration fails here. So does a submission that misses an installation link or a public video.

**Stage two is a scored review.** All submissions that pass stage one are evaluated by a panel of judges on five criteria, each worth 20 percent. Judges may change during the judging period, and judging may take place in several rounds.

## The five criteria, quoted

| Criterion | What the official wording asks | What the judge is really looking for |
| --- | --- | --- |
| Technological Implementation | Does the app feel like a genuine, working, non trivial implementation when tested, not just a shallow wrapper or a single hardcoded demo path? | Depth of Forge use, real data, error handling, multiple working paths, no hardcoded fixtures, survives a judge clicking around |
| Design | Does the project deliver a complete, coherent product experience, not just a technical proof of concept? | Consistent UX, empty states, loading states, onboarding, naming, visual polish, the details a product manager would demand |
| Potential Impact | Does the project make a credible, specific case for solving a real problem for a real audience, and does the solution actually address that problem based on what is demonstrated? | A named user, a pain that costs time or money, and a demo where that pain visibly disappears |
| Innovation and Idea | How creative and novel is the concept, and does the project differ from existing concepts? | A fresh angle, a non obvious use of context, something that is not another generic chat wrapper |
| Presentation | Does the video clearly demonstrate the project working end to end? Does the pitch communicate what problem is solved, who it is for, and why it matters? Is the overall presentation easy to follow? | A tight under five minute story, live app, clear before and after, confident narration, no dead air |

## Tie breaking

When two submissions tie, the tie breaks on the first criterion in the list above, then the second, and so on. So **Technological Implementation is the highest value tie breaker**, followed by Design, then Potential Impact, then Innovation, then Presentation.

That ordering is a hint about what the judges most want to see verified, and it argues for a deep, working app ahead of a flashy concept.

## What this means for scoring our own work

Score each criterion from 1 to 5 internally, and only ship an idea that can reach 4 or 5 on at least three of them.

### Technological Implementation, 20 percent

- Show more than one working path. For example a Rovo agent answer, a UI panel, and an MCP tool call all using the same data.
- Use real data from the judge's site, never a demo fixture that hides missing integration.
- Handle the empty case gracefully, because a judge's fresh site starts with no data. Give a seeding button or a one click sample scenario.
- Show that permission boundaries are respected, because that is hard and judges notice.
- Prefer newer, well documented platform features that are on theme.

### Design, 20 percent

- A complete flow. Onboarding to first value in under two minutes.
- Every state designed, loading, empty, partial, error, permission denied.
- Consistent visual language. Use the Atlassian design system where a UI is needed, or make a deliberately great custom UI.
- One clear primary job. Do not make the judge guess where to click.
- A real name, a real logo, and copy that sounds like a product, not a project.

### Potential Impact, 20 percent

- One named persona and one quantified pain, for example "release managers spend three hours per release gathering context across five tools".
- A demo scenario that ends in a decision someone actually makes.
- Evidence that this is a real product direction, for example a Marketplace path or a follow on plan.
- Credible scope. Claiming to fix everything for everyone scores worse than fixing one thing completely.

### Innovation and Idea, 20 percent

- Combine two platform capabilities nobody else pairs, for example Teamwork Graph plus MCP plus an assignable agent.
- Pick a non obvious insight, for example "the context a team needs to ship is scattered across decisions, owners and goals, not documents".
- Avoid the obvious. A Rovo chat wrapper, a document summarizer, or another standup bot will look like every other entry.

### Presentation, 20 percent

- Script the video to the template in `06-timeline-and-logistics.md`.
- Open with the person and the problem, not the architecture.
- Show the app working in the real Atlassian product where possible.
- Name the Forge capabilities and every bonus prize claim out loud.
- Keep the video under five minutes, ideally three and a half.

## What the judges said in past years

The 2025 winners video had the Atlassian host summarise the judging lens as three things. Quality of the idea, implementation of the idea (does it actually work and is it well put together), and impact (could it realistically help real teams using Atlassian tools).

The same video named the patterns seen across entries that year.

- AI used in very practical ways.
- Strong focus on automation and integration between Jira, Confluence and other tools.
- A noticeable number of apps built to keep data fully on Atlassian, which mattered a lot to security sensitive teams.

And the 2025 winners' own advice, which reads like a rubric.

- Tempo, first place Software Teams with Secure Notes for Jira, spent years on the idea, built a zero trust architecture, added observability, kept over 80 percent unit test coverage, used Snyk and Sonar scans, built in public on the developer forum and LinkedIn, and got named in an Atlassian blog post before winning.
- ABC Apps, first place Business Teams with Frank, involved the whole team from day one, wrote a PRD, prototyped with AI, ran fast user research, focused on one app only, and attributed the win to focus and a good vibe.
- Deiser, first place Specialized Industries with FleetOps, started from a structured discovery process with Jira Product Discovery and an RICE review, chose the Specialized Industries category on purpose, made the app plug and play with default data and test scenarios, sized everything for a judge testing hundreds of apps, and used the logo to tell the story.

The through line is clear. Judges reward completeness, real use of the platform, and a story a busy judge can retell after one pass.
