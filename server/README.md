# Server

This folder holds all backend and server side code for the Codegeist 2026 project.

Everything that must run off the client, hold credentials or talk to Atlassian services lives here, including the app logic, API endpoints, and the Forge app code when part of the backend is deployed on Atlassian's platform.

## What belongs here

- API endpoints and request handlers.
- Business logic and integration code for Jira, Confluence, Jira Service Management, Bitbucket, the Teamwork Graph and Rovo.
- The Forge app, including `manifest.yml`, the resolver functions and the modules we register.
- Secrets and configuration, read from environment variables and never committed.
- Database or persistence code, if the project needs storage.
- Server tests.

## Rust on the server

Rust is the primary language for the backend. The workspace lives in `server/crates/`, with `domain` kept pure so it is fast to test and easy to fuzz. Forge functions run on Node, so the Rust core is exposed over HTTP and called from the thin Forge glue, with the app system token and signature verification on every request. Every crate runs `cargo fmt`, `cargo clippy -- -D warnings`, `cargo nextest`, `cargo deny` and the coverage floor before it merges.

## Forge notes

Forge is the platform the app must run on, so this is where the Forge side lives.

- Install the CLI with `pnpm add -g @forge/cli` and check it with `forge --version`. Node.js 20 or later is required.
- Log in with `forge login`, using an Atlassian API token from https://id.atlassian.com/manage/api-tokens
- Provision the free development site with `forge site provision`. Only one site can be active at a time, and it lasts 90 days.
- Install a local app on that site with `forge install --demo-site` and keep it live with `forge tunnel`.
- Rovo, MCP and Teamwork Graph bonus prizes are declared as modules in `manifest.yml`, so keep that file tidy and document which bonus prizes each module targets.

## What does not belong here

- UI code, which goes in `client/`.
- Build output, dependencies and `.env` files with real secrets.

## Getting started

This folder is empty apart from this README. Once the stack is chosen, record it here with the exact install and run commands, the environment variables needed, and how to run the tests against a provisioned Forge site.

See the [root README](../README.md) for the challenge brief and submission requirements.
