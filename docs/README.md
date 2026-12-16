# Docs

This folder holds all documentation for our Codegeist 2026 entry. It is the single source of truth for what we built, why we built it that way, and where we stand against the submission requirements.

## The rule for this folder

This folder must always be kept up to date. Any change, decision or lesson learned gets written here in the same pull request or commit that makes the change, not later, and not from memory.

Update this folder when any of the following happens.

- We choose, change or drop a technology, library or Atlassian module.
- We make a design or architecture decision, including the options we rejected and why.
- We pick or change the competition category or the bonus prizes we target.
- We discover a constraint, a limitation or a blocked path, such as an API gap, a Forge limit or a review requirement.
- We make a trade off to save time, and we accept the debt that comes with it.
- We change what the demo video shows, or how judges access the app.
- We finish a milestone or miss one.

If a document here disagrees with the code, the code is wrong or the document is stale. Fix whichever is out of date before moving on.

## Suggested layout

Create these files as the work needs them, and do not create empty placeholders.

| File or folder | Purpose |
| --- | --- |
| `decisions/` | One short record per significant decision, with context, the choice we made, the alternatives, and the consequences |
| `architecture.md` | System overview, the request path from the Forge UI through the backend to Atlassian APIs, and the data we read and write |
| `product.md` | The problem, the audience, the user flow, and the specific moment where context changes the outcome |
| `submission.md` | Living status of the submission checklist, with owners and dates |
| `demo.md` | Demo video script and storyboard, kept under the 5 minute limit |
| `research/` | The full Codegeist 2026 intelligence pack, rules, prizes, judges, bonus module requirements, past winners, competitor signals and strategy. Start at `research/00-index.md` |
| `meetings/` | Short dated notes from build sessions and calls, with the decisions pulled out |

## Linking

Link out to the code rather than copying it. Point at the file and function that implements a decision, so a reader can check the claim. Keep each document readable in one sitting.

See the [root README](../README.md) for the challenge brief, prizes, judging criteria and submission checklist.
