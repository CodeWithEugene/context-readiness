# Client

This folder holds all frontend and client side code for the Codegeist 2026 project.

Everything that runs in the browser or in the Forge UI layer lives here, including pages, components, styles, client side state, and the code that calls our backend API.

## What belongs here

- Pages, layouts and reusable components.
- Styling, design tokens and assets.
- Client side state and data fetching.
- Forge UI code, such as `@forge/react` components, Custom UI resources and static resources, when the app surfaces a UI inside Jira or Confluence.
- Frontend tests.

## What does not belong here

- Server logic, secrets, database access or privileged Atlassian API calls. Those go in `server/`.
- Build output, which stays out of version control.

## Rust on the client

Rust is the primary language for heavy client logic. Crates compiled to WebAssembly live in `client/wasm/`, with a small typed boundary and a measured bundle size. Shared validation and parsing belongs there rather than in a second TypeScript copy.

## Relationship to the server

The client talks to `server/` over a typed API. Keep request and response shapes in one shared place once the API exists, ideally generated from the Rust types in `server/crates/`, and never call Atlassian APIs that need credentials directly from the client.

## Getting started

This folder is empty apart from this README. Once the stack is chosen, record it here with the exact install and run commands, for example `pnpm install` and `pnpm dev`, and keep the dev server pointed at the local backend.

See the [root README](../README.md) for the challenge brief and submission requirements.
