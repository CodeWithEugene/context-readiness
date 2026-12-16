# 0002 Forge CLI needs Node 24 and TypeScript 5.9.2

**Date** 2026-12-16

**Status** Accepted

## Context

The machine default runs Node 26.13.1. The global Forge CLI 16.2.0 installs through pnpm with a hoisted linker. Two failures showed up.

- `forge lint` and `forge deploy` crashed with `readConfigFile is not a function`. The CLI imports `typescript` dynamically and the global install had hoisted TypeScript 7.0.2, which no longer exports `readConfigFile`.
- Homebrew's Node 22 binary is broken on this machine, missing `libsimdjson.34.dylib`. Official Node 22.22.0 was below the CLI floor of 22.23.4.

## Decision

- Run Forge CLI commands with the official Node 24.24.0 unpacked at `/tmp/node22/node-v24.24.0-darwin-arm64/bin`, prepended to `PATH`.
- Pin TypeScript 5.9.2 in the CLI's global install folder, `/Users/eugenius/Library/pnpm/global/v11/5cd10e8c8d4a798dccacddee21c6dc790678f12b44c7e694491193373a9b6811`, with `pnpm add typescript@5.9.2`.

The working command shape is:

```bash
export PATH="/tmp/node22/node-v24.24.0-darwin-arm64/bin:$PATH"
cd server
forge lint
forge deploy -e development --non-interactive
forge install -e development -s one-atlas-dqzk.atlassian.net -p Jira --confirm-scopes --non-interactive
```

## Consequences

- Any fresh shell must set the PATH before calling `forge`.
- `/tmp/node22` is temporary. If it disappears, re-download Node 24.24.0 from nodejs.org and repeat the TypeScript pin.
- The app targets the `nodejs26.x` runtime in `manifest.yml` and deployed without trouble. Only the CLI tooling needed Node 24.
