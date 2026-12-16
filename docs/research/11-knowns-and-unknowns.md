# Knowns and unknowns

A map of what we know, what we know we do not know, what we know without realising, and what could blindside us. Each row carries a resolution so the list is a to do list, not a worry list.

## Known knowns, verified facts

| Fact | Source |
| --- | --- |
| Deadline is December 22, 2026 at 12:00 pm Pacific | Official rules |
| Judging runs January 5 to February 3, 2027, winners around February 15, 2027 | Official rules |
| Three categories, each with 1st, 2nd, 3rd at $15,000, $8,000, $5,000 | Official rules and overview |
| Four bonus prizes at $1,500 with 6 winners each, 24 in total | Official rules and update |
| One submission can win one grand prize and one bonus prize | Official rules |
| Bonus prizes are triggered by manifest modules, Marketplace status, or Teamwork Graph use | Official rules and module docs |
| Category for 2026, Software Teams, Business Teams, Specialized Industries | Overview |
| Judges' sites have Rovo, Teamwork Graph API, and Forge LLMs enabled | Organizer forum answer |
| AI coding assistants are allowed with disclosure in a required form question | Organizer forum answer |
| Installation link is mandatory, and Marketplace apps need a separate unlicensed copy | Organizer forum answers |
| Teamwork Graph API is Cypher plus GraphQL with per object scopes and admin consent | Atlassian docs |
| `rovo:mcp` has a Jira plus Confluence external endpoint bug, Jira only works | Forum and community thread |
| From January 5, 2027, `rovo:skill` and `rovo:mcp` apps need `app.rovo` metadata | Module docs |
| 10,900 plus participants registered, gallery hidden until after the deadline | Devpost page |
| Codegeist 2025 had 300 submissions from 3,500 sign ups, 2026 will likely be larger | 2025 winners video |
| `forge` CLI and an Atlassian login are not set up on this machine yet | Environment check |

## Known unknowns, open questions with a test

| Question | Why it matters | How to resolve |
| --- | --- | --- |
| How many submissions will there be in 2026 | Sets the true odds | Watch the participant count and the gallery once it opens. Plan for several hundred |
| How many in each category | Which category is least crowded | Not knowable before the deadline. Choose by fit and differentiation, not by guessing the count |
| How many judges and how long they spend per app | Sets the demo and instructions bar | Organizer threads suggest hundreds of apps, so assume minutes. Optimize for minimal time to value |
| Exact scoring rubric beyond the five criteria | Maybe there are hidden notes | Not published. Use the five criteria only |
| Whether bonus eligibility across several pools is checked strictly | A claim without real use could be rejected | Make every claimed bonus genuinely functional and visible in the demo |
| Whether Teamwork Graph admin consent can be granted on the judge's site | The app fails without it | Write the consent step first in instructions. Provide a fallback that still shows value without consent |
| What an org admin has to do to enable graph scopes for a judge | Setup friction | Read the consent page and test it on a fresh site with a non admin account |
| Forge LLM budget on judge sites | Cost or caps | Avoid LLM dependency entirely. Rovo supplies the language |
| Review time for a Marketplace listing in December | The bonus ticket may not exist in time | Submit the listing the first day. Ask in the forum if the ticket is created on submission or on approval |
| Whether a Marketplace listing can be submitted by a brand new team with a fresh app | Eligibility | Read the listing docs and partner requirements. Test the listing flow early |
| Whether the "unique and substantially different" rule lets one person enter two apps | The second submission plan | The rules allow multiple unique submissions. Keep any second app in a different category and problem space |
| Payout feasibility and eligibility for the team's country | A win could be forfeited | Read the excluded list and the tax forms now, before investing days |

## Unknown knowns, things we already assume without stating them

- Atlassian judges will favour apps that use the newest platform capabilities, because the hackathon exists to grow the platform. We should assume this even though it is never written.
- The gallery opens only after the deadline, so competitor intelligence is closed until then. We should assume many similar agent wrapper entries will appear.
- Reviewers and judges are technical. They will click the wrong button first to see what happens.
- A judge's site is fresh, has Rovo and graph access, and probably no seeded data relevant to our app. Our app must seed itself.
- The video is scored on Presentation and is often the first thing a judge experiences.
- Announcements and clarifications arrive through the updates feed and the forum, both of which changed the rules in practice, so they must be checked daily until the deadline.
- The participant count includes many who never submit. 3,500 sign ups produced 300 submissions in 2025, a roughly 9 percent conversion. 10,900 sign ups would suggest roughly 900 submissions if the ratio held, though it will likely be lower.

## Unknown unknowns, blindside risks and how to watch for them

| Possible blindside | Early warning sign | Response |
| --- | --- | --- |
| An Atlassian platform change or outage during judging | The changelog and the developer community status page | Build with graceful degradation, watch https://developer.atlassian.com/changelog/ |
| A new rule update that changes bonus eligibility | The updates feed and forum | Check daily, assign a person to read the feed every morning |
| A rival team announces the same concept publicly | Forum and social posts | Differentiate on execution and the demo story, we ship faster and better documented |
| A judge's test site does not have a piece of setup we depend on, for example Assets | The `forge install` path and testing instructions | Avoid optional Atlassian features we cannot assume. Prefer Jira issues, users, Confluence pages, graph |
| Org admin consent for graph is hard to grant in a test site | The graph docs consent page and a test run | Test consent with a fresh account and document exactly. Have a fallback mode |
| Forge platform limits or cold starts hurt the demo | Forge platform limits docs and real runs on the dev site | Warm the function, keep payloads small, cache in Forge storage |
| Marketplace listing blocked by a missing privacy tab or legal requirement | The listing checklist in the developer console | Complete the privacy and security tab, include a privacy policy link, submit early |
| A team member's country makes the prize unpayable | The rules exclusions list | Resolve before investing. See the prize payout to Nigeria thread for precedent of the question |
| The git history or repo is inspected and shows a rushed or messy process | Our own commits and docs | Keep `docs/` current as the standards require. A clean repo also helps if anyone reviews the source |
| An AI tool is used but not disclosed | The required form question | Keep a running list of AI tools used and disclose truthfully |

## The one page action list from this file

1. Check the updates feed and forum every morning until December 22.
2. Get the Atlassian login and dev site provisioned today.
3. Read the Teamwork Graph consent page and test it on a fresh site.
4. Confirm team eligibility and payout country before building.
5. Submit the Marketplace listing on day one and capture the ticket link.
6. Answer the AI tools form question honestly and explain the usage.
7. Never depend on Forge LLMs or on optional features a fresh site may lack.
