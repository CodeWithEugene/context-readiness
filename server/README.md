# Server

The Forge app, the Rust core and the tests.

## Layout

| Path | What lives there |
| --- | --- |
| `manifest.yml` | Forge modules, actions and scopes |
| `crates/domain/` | Pure Rust. Types, the fourteen readiness rules, the score, the release rollup and their tests. No IO, no clock, no async |
| `crates/wasm/` | The WebAssembly boundary around the domain crate |
| `src/entry/` | Forge entry points. `issue-panel.js` and `global-page.js` are UI resolvers, `actions.js` holds the Rovo actions and MCP tools |
| `src/services/` | `teamworkGraph.js` and `jira.js` talk to Atlassian. `snapshot.js` is the pure mapping layer. `readiness.js` orchestrates a brief. `sample.js` seeds the sample release. `wasmBundle.js` is generated |
| `src/ui/` | UI Kit code for the work item panel and the release page |
| `test/` | JavaScript tests, run with plain node |
| `scripts/` | `build-wasm.mjs` rebuilds the WebAssembly bundle. `deploy-judge-copy.sh` deploys the same code to the judge copy of the app |

## How a brief is built

1. An entry point resolves the site id from the invocation context. Nothing in the code names a site or an app.
2. `readiness.js` asks Jira REST for the work item, its comments, remote links and stored record, and asks the Teamwork Graph for goals, hierarchy, comments, pull requests, deployments and the owner's context, all in parallel.
3. It walks one hop past each open blocker to find hidden blockers, and fills in blocker owners that Jira leaves out of link payloads.
4. `snapshot.js` merges both sources into one snapshot and marks what the graph supplied.
5. The Rust core turns the snapshot into a brief. Gaps, score, verdict, evidence and context signals.

Jira REST is the floor that always works. The graph adds what Jira cannot show, and the brief says plainly when it had nothing.

## Commands

```bash
pnpm install
pnpm run check        # format, clippy, Rust tests, JavaScript tests, forge lint
pnpm run build:wasm   # after any change under crates/
forge deploy -e development
JUDGE_APP_ID=b589c992-70f1-4b2c-889e-9d072a8dfa14 scripts/deploy-judge-copy.sh production
```

Run `pnpm run build:wasm` before deploying whenever the Rust changes, because the Forge function loads the committed bundle.

## Two apps, one codebase

`manifest.yml` carries the id of the Marketplace app. Judges install a separate copy, because an app submitted for listing cannot be installed from a console link. The reasoning is in [docs/decisions/0004-judge-copy.md](../docs/decisions/0004-judge-copy.md).

## Secrets

There are none in the app. `server/.env` holds a local Atlassian API token for the Forge CLI only, and is ignored by git.
