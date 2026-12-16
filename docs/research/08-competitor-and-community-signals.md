# Competitor and community signals

## Scale on December 16, 2026

- Participants shown on the Devpost page, 10,936 and rising, up from 7,374 in the Wayback snapshot of December 4 and around 10,900 in the last week.
- Project gallery, not published yet. Devpost shows every submission after the submission period closes, so we cannot see competitor projects yet to copy or avoid them.
- There is no leaderboard or public idea list. The only early signals are the Devpost discussions, the Atlassian developer community threads tagged `codegeist-2026`, and social posts.

## What participants are asking, from the Devpost discussions

| Thread | Signal |
| --- | --- |
| Public repo, Forge LLM costs, several bonus prizes, fixes after the deadline | Teams are unsure whether code must be public. Asking about LLM cost budgeting for judges. Asking if fixes after the deadline are allowed. Asking if one submission can enter several bonus prizes. This thread had no organizer answer yet as of December 16 |
| Known Atlassian bug, `rovo:mcp` tools blocked for apps installed in Jira plus Confluence | The MCP bonus has a live platform bug. Apps installed in both products cannot list tools externally. Jira only installs work. Atlassian staff confirmed a fix is rolling out |
| Marketplace bonus and the installation link | Organizer answer, judges install via the installation link, so provide an unlicensed copy under a separate app ID, and put the listing or review ticket link in the bonus URL field. The listed app can differ in app ID but must contain the judged features |
| Use of AI coding assistants in Codegeist 2026 | Organizer answer, AI assisted development is permitted if it stays original work, and there is a required form question asking which AI tools were used |
| Will judges' test environments have Rovo enabled | Organizer answer, judges reviewing Rovo entries get test sites with Rovo enabled, and Atlassian confirmed judges' sites have Rovo, the Teamwork Graph API and Forge LLMs available. Testing instructions should still list requirements |
| Installation link for apps already on the Marketplace | Organizer answer, provide the unlicensed copy and include all setup steps |
| Swap a 10 minute install test, I install yours on my site the same day | 13 replies. Participants are trading peer testing, a sign that install reliability and setup time are a shared fear |
| Prize payout to Nigeria | Payout and eligibility questions. Check the rules' excluded countries list before assuming any team member can receive a prize |
| Discord or coordination for teams | Teams are looking for collaborators. Some entrants will be larger ad hoc teams |

## What these signals tell us about the field

1. **A large share of entrants are unsure about the mechanics.** Installation links, Marketplace copies, AI tool disclosure, Rovo availability. Teams that read the rules carefully and execute the mechanics cleanly gain an edge nobody scores directly.
2. **Many teams will attempt MCP and hit the bug.** Keeping our app Jira only for the MCP bonus avoids the failure mode, and documenting a working Jira only path beats teams that show a broken external endpoint.
3. **Forge LLM cost worries teams.** An app that does not depend on paid LLM calls, or caps them cleanly, has a testing safety advantage and less risk if the judge's site has a budget.
4. **Peer install swaps imply many apps install badly.** Our testing instructions and installation link have to work first time on a fresh site, with zero manual prep beyond what we write down.
5. **The Specialized Industries and Teamwork Graph areas are likely under contested.** Most forum chatter is about agents and MCP, not the graph.

## Community channels to monitor

- Devpost discussions, https://codegeist2026.devpost.com/forum_topics
- Atlassian Developer Community, https://community.developer.atlassian.com/, tag `codegeist-2026`
- Build Session recordings, linked in `01-challenge-brief.md`
- The official updates feed, which has carried the most actionable rule clarifications, including the submission checklist, the demo tips, the bonus eligibility explainer, and the Assignable Agents resources

## Official organizer answers, verbatim points

Collected from the forum, because they are not all in the rules doc.

1. AI assisted development is allowed, under our direction, with disclosure in the required form question.
2. Judges reviewing Rovo entries have sites with Rovo enabled, and judges' sites have Rovo, Teamwork Graph API and Forge LLMs available.
3. Marketplace entries need an unlicensed copy for the installation link, separate app ID, same code and features, plus the listing or review ticket link in the bonus URL field.
4. Modern participants should use the free Codegeist dev site, not a personal trial, because Rovo may be missing there.
5. The bonus prizes reward the manifest modules literally. `rovo:agent`, `rovo:agentConnector`, `rovo:skill` plus `rovo:action`, `rovo:mcp`, the Teamwork Graph connector or API, and Marketplace listing status.

## What competitors are likely building

Reading the forum, the theme, the prize structure and the past winners, the predictable 2026 field is probably made of these clusters.

- **Rovo chat and agent wrappers.** A large share will wrap Rovo in a business persona. Most will be shallow, a panel plus a prompt. The ones that win will tie the agent to real data and real writes.
- **Jira triage and backlog agents.** Likely crowded in Software Teams.
- **Confluence summarisers and knowledge bots.** Likely crowded, many weak entries.
- **Teamwork Graph visualisers.** Few, because the API is new and admin consent is a hurdle. A working graph consumer will stand out.
- **MCP demo servers.** Some, many tripped by the Jira plus Confluence bug.
- **Rovo agent wrappers as a thin business persona.** Likely crowded, many shallow.
- **Domain specific apps in specialized industries.** Fewer, but the good ones will be formidable, as FleetOps showed.

## Where the gap is

The crowd is in generic agents and summaries. The crowded areas are the safest to avoid for a grand prize, and the least contested area is the one the theme points at. That is the Teamwork Graph, connected to a concrete decision a concrete person makes, exposed through several Forge surfaces so it is also eligible for the agent, MCP and Marketplace bonuses.
