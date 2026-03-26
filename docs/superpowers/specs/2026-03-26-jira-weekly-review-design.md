# Jira Weekly Review Web App Design

Date: 2026-03-26
Status: Approved for planning

## Summary

Build a single-user `localhost` web app for Jira weekly management. The app is a lightweight, read-only tool that helps with two manual workflows:

1. `Follow-up`: gather the tickets that need owner follow-up and draft what to ask each assignee.
2. `Meeting Script`: after Jira is manually updated, re-fetch the latest data and generate a plain spoken meeting script ordered by ticket.

The app is intentionally narrow:

- Frontend SPA plus a thin local Node proxy
- `Vite + React + TypeScript + Yarn + shadcn/ui`
- Jira Cloud only
- Read-only Jira access
- No scheduling, no background jobs, no multi-user behavior
- One deployment targets one fixed board scope, but supports multiple initiative keys under that board

## Goals

- Make the weekly Jira review fast enough to run on demand.
- Keep the interface light and tool-like rather than dashboard-heavy.
- Let the user input multiple initiative keys quickly with a tokenized input.
- Preserve all working context locally so reopening the app resumes the last-used setup.
- Keep the first workflow focused on raw Jira material and human follow-up.
- Keep the second workflow focused on a plain meeting script, not a formal written report.

## Non-Goals

- Writing comments back to Jira
- Transitioning issue status from the app
- Scheduling automatic weekly runs
- Multi-board orchestration in one deployment
- Saved named scopes, profile management, or workspace switching
- Formal reporting outputs such as email-ready weekly reports or Notion pages

## User Workflow

### Workflow 1: Follow-up

1. User opens the app on `localhost`.
2. The app restores the last-used config from `localStorage`.
3. User updates the initiative keys if needed by typing or pasting keys separated by spaces, commas, or newlines.
4. The app validates those keys and shows each as a tag with a visual state:
   - valid
   - invalid
   - checking
5. Invalid initiative keys do not block execution. They are ignored during the run and surfaced clearly in the UI.
6. User runs `Follow-up`.
7. The app queries Jira and renders:
   - assignee follow-up prompts
   - tickets changed to `Done` within the selected window, with all original comments
   - tickets currently in progress
8. User manually follows up with owners and updates Jira outside the app.

### Workflow 2: Meeting Script

1. After Jira is manually updated, user switches to `Meeting Script`.
2. User runs `Generate Script`.
3. The app re-fetches the latest Jira data instead of reusing stale results from workflow 1.
4. The app sends the relevant ticket context to the configured LLM.
5. The app outputs a plain spoken script ordered by ticket.

## Product Scope

### Fixed Scope Per Deployment

Each deployment targets one fixed Jira board scope. The app does not support switching boards inside the UI. If another board needs the same tool, run another deployment or another local instance.

This keeps the configuration small and prevents mixed weekly streams in one UI.

In implementation terms, this fixed scope should be represented by a static board-linked filter or equivalent base JQL configured for that deployment. The UI only needs to show a board label, not expose board switching.

### Multiple Initiatives Within That Scope

The app supports multiple initiative keys inside the fixed board scope.

Input behavior:

- free-form token input
- split on space, comma, or newline
- auto-wrap each parsed key into a tag
- tag border/background shows validation state
- validated tags may show a short summary label next to the key

The last used initiative keys are stored in `localStorage`.

## UI Design

### App Shell

The app uses a restrained shadcn-style shell:

- compact top area
- thin config strip
- two primary tabs: `Follow-up` and `Meeting Script`
- simple stacked content blocks
- no heavy dashboard chrome
- no large permanent sidebar

The layout should feel like a personal operations tool rather than an executive dashboard.

### Top Configuration Strip

The top strip contains:

- fixed board label
- initiative token input
- `start` datetime
- `end` datetime
- displayed duration between `start` and `end`
- Jira config status
- LLM config status

The time window defaults to:

- `start`: last Thursday 17:00, `UTC+8`
- `end`: this Thursday 17:00, `UTC+8`

Both are editable and persisted to `localStorage`.

The UI should show the duration in relative form such as `6d 24h`.

### Follow-up Tab

This tab is linear, not dashboard-like. It contains three stacked sections in this order:

1. `Ask by assignee`
2. `Done in window`
3. `In Progress now`

#### Ask by assignee

This section is first because it is the highest-value output to take away immediately.

Each assignee card contains:

- assignee name
- the related `done` and `in progress` tickets
- a copy-ready follow-up prompt in natural language
- links back to the underlying ticket cards

The copy should be practical and plain, not PM-sounding.

#### Done in window

This section shows tickets that changed to `Done` during the selected window.

Each ticket card shows:

- issue key
- summary
- assignee
- status transition time into `Done`
- direct Jira link
- expandable block with all original comments

The app does not judge whether a `Done` ticket is acceptable. It only presents the raw material clearly so the user can decide what to follow up on.

#### In Progress now

This section shows tickets that are currently in progress.

Each ticket card shows:

- issue key
- summary
- assignee
- current status
- last updated timestamp
- direct Jira link
- expandable block with original comments

### Meeting Script Tab

This tab is intentionally simpler than `Follow-up`.

Controls:

- `Generate Script`
- output length: `short | normal | detailed`
- tone: `plain | slightly polished`

Defaults:

- length: `normal`
- tone: `plain`

Output structure:

1. `Done`
2. `In Progress`
3. `Need Attention`

Inside each section, the script is ordered by ticket. The tone should read like a meeting talking track, not a formal report.

## Data Model

### Local Storage

The app stores the following in `localStorage`:

- Jira site URL
- Jira email
- Jira API token
- fixed board identifier or board label
- last used initiative keys
- last used `start`
- last used `end`
- LLM base URL
- LLM model
- LLM API key
- preferred script length
- preferred script tone

The app should avoid third-party runtime scripts and use a strict CSP where practical, because the browser intentionally stores Jira and LLM credentials for this single-user tool.

### In-Memory Run State

During a run, the app builds:

- validated initiative set
- invalid initiative set
- initiative-to-epic mapping
- descendant issue list
- grouped assignee buckets
- script generation payload

## Jira Integration Design

### Authentication

Target platform is Jira Cloud.

The intended v1 approach is browser-to-localhost calls only. The frontend stores the user’s Jira Cloud credentials in `localStorage` and sends them to a thin local Node proxy on each request:

- Atlassian account email
- Jira API token

The proxy forwards requests to the user’s Jira site with basic auth and does not persist any credentials. This is an explicit tradeoff for a personal localhost tool. No remote server-side secret storage is introduced in v1.

### Key Validation

Initiative keys are validated individually.

For each parsed key:

- fetch the issue
- confirm the issue exists and is visible to the user
- if accessible, resolve a short display summary
- if not accessible or not found, mark the token invalid

Validation does not block execution. Invalid keys are skipped.

### Descendant Resolution

The app needs all descendant tickets under the selected initiatives.

For Jira Cloud with Advanced Roadmaps-style hierarchy, use a two-step resolution:

1. Query epics under the initiatives using the `Parent Link` field.
2. Query lower-level work items and subtasks under those epics using `parentEpic`.

Implementation intent:

- initiatives are the user-entered keys
- epics are found with JQL on `Parent Link`
- stories, tasks, bugs, and subtasks are found with JQL on `parentEpic`

The weekly review result set should include descendant epics and lower-level issues. The selected initiative parent items themselves are not the primary review items in v1.

### Weekly Query Buckets

Once the descendant set is resolved, build three buckets:

1. `Done in window`
2. `In Progress now`
3. `All fetched changes used for script generation`

The `Done in window` bucket should be driven by status history during the selected window. To avoid hard-coding one status name, the implementation should use status changelog data and treat a transition into a done-category status during the interval as qualifying for this bucket.

The `In Progress now` bucket should be driven by current status category. In v1, the explicit interpretation is: any descendant issue whose current `statusCategory` is `In Progress` belongs in this bucket.

### Comments

The UI requirement is to show all original comments, not summaries only.

Do not rely on partial comment data from search results. Fetch all comments for each displayed issue through the issue comments API with pagination.

The app must render Jira comment bodies into readable plain text or a close visual equivalent.

## LLM Integration Design

LLM configuration is user-provided and OpenAI-compatible:

- `base URL`
- `model`
- `api key`

This keeps the app vendor-neutral and allows use with any compatible endpoint.

LLM is used for:

- assignee follow-up wording
- meeting script generation

LLM is not used for:

- initiative validation
- Jira hierarchy resolution
- ticket filtering

Those remain deterministic.

## Error Handling

### Validation Errors

- invalid initiative keys are shown inline
- execution continues with valid keys

### Jira Fetch Errors

- show a visible inline error banner
- preserve last successful results until the user reruns or clears them
- indicate which stage failed: validation, hierarchy fetch, issue fetch, comment fetch, or script generation

### Partial Data

If some issues succeed and some fail:

- show the successful results
- list failed issue keys separately
- never silently drop failed work

### LLM Errors

If the LLM call fails:

- keep the raw Jira sections visible
- show the request failure clearly
- allow retry without re-entering config

## Technical Structure

Recommended structure:

- frontend:
  - `AppShell`
  - `ConfigBar`
  - `InitiativeTokenInput`
  - `FollowUpTab`
  - `MeetingScriptTab`
  - `AssigneePromptCard`
  - `TicketCard`
  - `CommentsPanel`
  - `storage` utilities
  - `jira` client utilities that target the local proxy
  - `llm` client utilities
  - `jira text renderer` for comment bodies
- local proxy:
  - a small Node server
  - one Jira proxy endpoint
  - no persistence, no background jobs, no OAuth state

State can stay simple in v1. A lightweight client-side state approach is enough; no complex app-wide orchestration is required.

## Testing Strategy

### Unit Tests

- token parsing
- initiative validation result normalization
- time window default calculation for `UTC+8`
- duration formatting
- assignee grouping
- script payload shaping
- Jira comment text rendering

### Integration Tests

- restore config from `localStorage`
- run follow-up with mixed valid and invalid initiative keys
- render `Done in window` and `In Progress now`
- copy assignee prompt
- regenerate script after settings change

### Manual Verification

Before calling the app complete:

- verify default window is last Thursday 17:00 to this Thursday 17:00 in `UTC+8`
- verify invalid initiative keys do not block execution
- verify all comments are rendered for displayed tickets
- verify meeting script re-fetches Jira rather than using old follow-up data
- verify all persisted settings survive a page refresh

## Risks And Open Constraints

### Main Technical Constraint: Local Proxy Required For API Token Auth

Browser-direct Jira Cloud calls using `email + API token` hit CORS on the target tenant. The app therefore needs a localhost relay.

Engineering implication:

- the frontend must only call same-origin or Vite-proxied local endpoints
- the Node proxy must add Jira basic-auth headers and forward the request to the target Jira site
- the proxy must stay intentionally thin so the app still behaves like a local personal tool rather than a real multi-user backend

### Security Constraint

Storing Jira and LLM secrets in `localStorage` is an accepted user decision for v1, not a best-practice claim.

This means:

- browser-readable secrets
- XSS hardening matters
- avoid third-party scripts
- keep the app local and single-user

## References

- Atlassian Jira Cloud REST API v3 intro
- Atlassian issue search API
- Atlassian issue comments API
- Atlassian JQL support for `Parent Link`
- Atlassian JQL support for `parentEpic`
- Atlassian basic auth guidance for API token usage
