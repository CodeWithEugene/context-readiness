# Bonus prize technical requirements

Each bonus prize is triggered by something concrete in `manifest.yml` or in the distribution status. This file records the exact module fields and the constraints that came up while reading the Atlassian docs.

## 1. Best Agents, Rovo and Assignable agents

Eligible if the Forge manifest includes any of these.

- the `rovo:agent` module, a Rovo agent that lives in Jira or Confluence chat
- the `rovo:agentConnector` module, a remote agent exposed to Jira over the A2A protocol
- reusable `rovo:skill` and `rovo:action` modules that other agents can invoke as tools

### `rovo:agent` module

Manifest shape from the reference.

```
modules:
  rovo:agent:
    - key: my-agent
      name: My Agent
      description: Shows up in the Rovo catalog
      prompt: Defines the agent's personality and instructions
      conversationStarters:
        - Ask me something
      actions:
        - my-action
      skills:
        - my-skill
      followUpPrompt: Optional
```

Key properties are `key`, `name`, `prompt` mandatory, and `description`, `icon`, `conversationStarters`, `actions`, `skills`, `followUpPrompt` optional.

Constraints to remember.

- An app based agent only sees data in the workspace where the app is installed. A Confluence page is not automatically visible to an agent installed only in Jira. Multi app support must be configured if the agent needs to read across products.
- Atlassian safety screens agents at its discretion.
- The agent's actions are declared in the same manifest with the `action` module.

### `action` module

| Field | Required | Notes |
| --- | --- | --- |
| `key` | yes | unique in the manifest, matches `^[a-zA-Z0-9_-]+$` |
| `name` | yes | human readable, the agent uses it to decide when to call |
| `function` or `endpoint` | yes | a Forge function, or an endpoint for Forge Remote |
| `actionVerb` | yes | one of `GET`, `CREATE`, `UPDATE`, `DELETE`, `TRIGGER` |
| `description` | yes | plain text, tells the agent what it does |
| `inputs` | yes | named inputs with `title`, `type`, `required`, optional `description` |

### `rovo:skill` module

- Preview, fully supported, short deprecation windows.
- A skill packages a `SKILL.md` plus optional supporting files and optional `action` dependencies from the same app.
- **From January 5, 2027 apps with a `rovo:skill` module must also define `app.rovo` metadata in the manifest.** Plan for it now so nothing breaks later.
- Skill names must be 55 characters or fewer so the app tag keeps the prefixed name within 64 characters.

### `rovo:agentConnector` module

- Registers a remote AI agent, hosted on our own infrastructure, as a participant in Jira.
- Once registered, users can assign work items to the agent, mention it in comments, and chat with it in Rovo Chat.
- The integration must use the Agent2Agent protocol, A2A 1.0, over JSON RPC 2.0.
- Timeouts. Non streaming invocation 55 seconds, streaming SSE up to 900 seconds. Chat interactions 30 minutes, work items 60 minutes. With push notifications, up to 1 hour for a long task to finish.
- Atlassian publishes a starter repo, https://github.com/atlassian-labs/explore-forge-remote-agent, and a docs page, https://developer.atlassian.com/platform/forge/remote-agents-in-jira

Why this bonus matters for us. It is the natural home for a Rust service. A2A over JSON RPC speaks to a remotely hosted agent, which could be our Rust core behind Forge Remote, and it is exactly the category Atlassian ran a whole webinar about. This fits the Assignable Agents storyline.

## 2. Best app with Atlassian MCP

Eligible if the app defines the `rovo:mcp` module, exposing tools through the Atlassian MCP server. Optionally paired with open source `SKILL.md` files that users can add to third party agents.

- Preview, fully supported, but young.
- **Starting January 5, 2027 apps with a `rovo:mcp` module must also define `app.rovo` metadata in the manifest.**
- An app can have at most one `rovo:mcp` module.
- Tools exposed this way are available to custom agents in Rovo Studio and can be connected to third party MCP clients, also in preview.
- App based tools only see data in the workspace where the app is installed, same constraint as agents.
- **Known bug, reported in the forum.** For apps installed in both Jira and Confluence, the MCP gateway can refuse to list the tools over the external MCP endpoint, with an error that the app is not allowed to expose its tools. Atlassian staff confirmed it is a bug and a fix is rolling out. Jira only installs work. If we go for this bonus, keep the app Jira only, and document a Jira only test path, so the judge does not hit the bug.
- A great addition is a public `SKILL.md` that teaches third party agents to use our MCP tools. It is cheap to ship and reads well in the submission.

## 3. Best apps with Teamwork Graph integration

Eligible if the app connects data into the graph, or consumes data from the Teamwork Graph API, or both.

### Consuming the API

- The Teamwork Graph API uses a two layer query approach. Cypher queries find and traverse objects, a GraphQL wrapper returns full object details.
- Scopes are per object type, for example `read:graph:user:atlassian` and `read:graph:team:atlassian`, and every object type in the traversal needs its scope, including intermediate ones.
- An organization admin must consent to the app, which is a real setup step that must be written into the judge instructions.
- Reference, https://developer.atlassian.com/platform/teamwork-graph/call-the-teamwork-graph-api/

### Connecting data into the graph

- Uses the Forge Teamwork Graph connector module and the Connector SDK APIs.
- The tutorial builds a Jira app that fetches objects from a third party system, stores them in the graph, and fetches them back by ID.
- For production connectors that need recurring ingestion, retries and fan out, the docs point to the orchestrated connector guide.
- Reference, https://developer.atlassian.com/platform/teamwork-graph/build-a-teamwork-graph-connector/
- Atlassian says there is a Forge Connector skill to build this with AI assistance.

### Why this is the on theme bonus

The whole 2026 theme is built around the Teamwork Graph. A submission that visibly uses it has an automatic story, and the judges have been told judges' sites will have the Teamwork Graph API available. It is also the least crowded bonus because it is the least familiar.

## 4. Best Marketplace published app

Eligible if the app is published to the Atlassian Marketplace, or submitted for listing, with either the listing link or the Marketplace review ticket link.

Key organizer clarifications from the forum.

- A listed or listing app cannot share the console installation link, so submit a **separate unlicensed copy, same code, separate app ID**, for judges to install through the installation link.
- Put the listing link or the review ticket link in the Marketplace bonus prize URL field.
- The listed app can be a different app ID, but the version submitted for listing must include the features in the submission. A listed app missing the judged features would not qualify.
- Submit the listing early, because the review ticket link has to exist at submission time.

Reference, https://developer.atlassian.com/platform/marketplace/listing-forge-apps/

## The cheat sheet, one manifest for all four

An app that defines `rovo:agent` plus `action` modules, `rovo:mcp`, a Teamwork Graph connector or query, and is submitted for Marketplace listing, would be eligible for every bonus prize at once. Only one bonus can be won per submission, but eligibility across four pools multiplies the chance of drawing a $1,500 prize on top of any grand prize. The real cost is engineering time and the risk of spreading thin.
