# Categories and prizes

## The money table

| Prize | Amount | Winners | Awarded per |
| --- | --- | --- | --- |
| First Place | $15,000 | 3 | one per category |
| Second Place | $8,000 | 3 | one per category |
| Third Place | $5,000 | 3 | one per category |
| Best Agents, Rovo and Assignable agents | $1,500 | 6 | bonus pool across all categories |
| Best app with Atlassian MCP | $1,500 | 6 | bonus pool across all categories |
| Best apps with Teamwork Graph integration | $1,500 | 6 | bonus pool across all categories |
| Best Marketplace published app | $1,500 | 6 | bonus pool across all categories |
| Participation Prize | Atlassian Developer Swag Pack | 300 | first come, first served, max 4 per submission |

Grand total, 3 x ($15,000 + $8,000 + $5,000) = $84,000, plus 4 x 6 x $1,500 = $36,000, equals $120,000 in cash, plus swag and the other extras. The overview page rounds this to $120K or more.

Extras attached to first place.

- Two tickets per winning team to Team 2027 (AMER) for first place winners, travel not included.
- Recognition on Atlassian's blog.
- Signed limited edition Atlassian Williams Racing swag.

Extras attached to second and third.

- Opportunity to be featured on the winner announcement on the Atlassian blog.

## Rules about multiple prizes

- One Submission can win at most one Grand Prize and at most one Bonus Prize.
- One Entrant can submit multiple unique Submissions.
- One Entrant can win only one Participation Prize in total.
- Participation Prizes go to the first 300 Entrants who submit an Eligible Submission, capped at 4 per Submission.
- Prizes are not transferable.
- The Sponsor may reassign a Submission to a different category or bonus prize.

What this means for us.

1. Stacking is allowed inside one submission. A single app can hold one grand prize and one bonus prize at the same time, a potential $16,500 for one submission.
2. Bonus eligibility is not exclusive. A submission can be eligible for several bonus pools, but it can only win one bonus prize. Eligibility in several pools still multiplies the chances of taking one of them.
3. Multiple submissions are allowed when they are genuinely different. A second, substantially different app opens a second set of chances. The same entrant can win multiple prizes across submissions, subject to the sponsor's discretion and the "unique and substantially different" test.
4. Submitting early is worth real money in the participation tier. Get one Eligible Submission in early to lock the swag, then keep improving until the deadline.

## Category analysis

| Category | Audience | What judges expect | Likely competition | Our advantage |
| --- | --- | --- | --- | --- |
| Apps for Software Teams | developers, tech leads, release managers | code review context, deployment awareness, triage that understands impact | very high, it is the most natural Forge app space, 2025 winners were strong | high, we can dogfood it on our own repo and Rust workflow |
| Apps for Business Teams | marketing, sales, HR, finance, support, legal | context across docs and work, permission aware answers | high, lots of Rovo chat wrappers | medium, needs domain empathy we must prove with a concrete persona |
| Apps for Specialized Industries | healthcare, finance, manufacturing, automotive and others | real industry insider knowledge, compliance, specific workflow | medium to low, narrow domain scares generalist teams | high if we pick a domain one of us can credibly speak to |

The Specialized Industries category has historically produced first place winners from domain focused teams, FleetOps in 2025 and Compliant Workflows for Jira in third place. A generic team will avoid it because it demands domain detail. A narrow, credible, deeply demoed app in that category can beat a crowded Software Teams field.

## Bonus prize analysis

| Bonus | Exact eligibility test | What judges will see | Cost to add to our app | Competition estimate |
| --- | --- | --- | --- | --- |
| Best Agents, Rovo and Assignable agents | manifest contains `rovo:agent`, or `rovo:agentConnector`, or reusable `rovo:skill` plus `rovo:action` | a working agent in Rovo Chat or Jira that does something genuinely useful | low to medium, `rovo:agent` plus `action` is a template away, agentConnector needs an A2A remote server | high, this is the headline AI bonus |
| Best app with Atlassian MCP | manifest contains `rovo:mcp`, exposing tools via the Atlassian MCP server | tools listed and callable from an MCP client, or in Rovo Studio custom agents | low once actions exist, the `rovo:mcp` module points at the same actions | medium, less understood, plus there is a known bug for Jira plus Confluence installs |
| Best apps with Teamwork Graph integration | connects data into the graph, or consumes the Teamwork Graph API | real use of the graph, a Cypher or GraphQL query that returns context that changed the answer | medium, needs scopes, an admin to enable it, and a rehearsal request as an admin | low to medium, the newest and least familiar capability |
| Best Marketplace published app | published to the Marketplace or submitted for listing, with a listing link or review ticket link | a real listing or a real review ticket, and an app that meets Marketplace standards | low to medium, mostly paperwork and a compliant app | medium, many teams will skip the listing paperwork |

The bonus prize most directly tied to the 2026 theme is Teamwork Graph. The bonus prize Atlassian most wants to see is probably Marketplace, because it extends their commercial platform. The bonus with the lowest effort to trigger is MCP, which is a manifest change once actions exist. The bonus with the highest competition is Agents.

## How we should treat the prize purse

Working back from the money, the realistic maximum from a single extraordinary submission is $16,500 plus swag and intangibles. A second substantially different submission could add another bonus prize and another grand prize shot. The rational portfolio is one flagship app, optimized for first place in a category and eligible for every bonus prize it can honestly carry, and a second smaller app only if it can be genuinely distinct and finished before the deadline.
