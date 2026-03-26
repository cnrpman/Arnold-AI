# Jira Weekly Review Local Proxy Migration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the experimental browser-only Jira OAuth flow with a localhost Node proxy that lets the existing app use Jira Cloud `email + API token` auth without browser CORS failures.

**Architecture:** Keep the React app and local `localStorage` UX. Add a thin Node proxy that receives Jira credentials and request metadata from the browser, forwards them to the configured Jira Cloud site with basic auth, and returns raw JSON plus status codes. Use Vite dev proxy so the browser only talks to same-origin `/api/jira`, and use a single `yarn dev` command to start both processes and open the app.

**Tech Stack:** Yarn, Vite, React, TypeScript, Vitest, Node 24, `tsx`, `concurrently`, Jira Cloud REST API v3

---

## File Structure

- Modify: `package.json` for one-command startup and Node proxy scripts
- Modify: `vite.config.ts` to proxy `/api` to the local Node process
- Modify: `README.md` to document `email + API token` setup and `yarn dev`
- Modify: `src/App.tsx` to remove OAuth and use plain Jira validation/runs
- Modify: `src/components/config-strip.tsx` to collect Jira site URL, email, and API token
- Modify: `src/hooks/use-persistent-config.ts` to use the new stored config shape
- Modify: `src/lib/storage.ts` and `src/lib/storage.test.ts` to persist Jira email/token instead of OAuth state
- Modify: `src/lib/jira/client.ts` and `src/lib/jira/client.test.ts` to call the local proxy instead of Atlassian OAuth endpoints
- Modify: `src/lib/jira/validation.ts`, `src/lib/jira/search.ts`, `src/lib/jira/statuses.ts`, and `src/lib/jira/comments.ts` to use the new auth shape
- Modify: `src/features/follow-up/run-follow-up.ts` to pass site/email/token through the Jira helpers
- Modify: `src/components/initiative-token-input.test.tsx` to match the new config strip props
- Delete: `src/lib/jira/oauth.ts` and `src/lib/jira/oauth.test.ts`
- Create: `server/jira-proxy.ts` for request validation and Jira forwarding logic
- Create: `server/jira-proxy.test.ts` for proxy request and error handling tests
- Create: `server/index.ts` for the local HTTP server entrypoint

## Task 1: Lock In The New Jira Client Contract

**Files:**
- Modify: `src/lib/jira/client.test.ts`
- Modify: `src/lib/storage.test.ts`
- Modify: `src/components/initiative-token-input.test.tsx`

- [ ] **Step 1: Write the failing auth-shape tests**

Update the tests so they assert the app now uses:

- `jiraEmail` and `jiraApiToken` in stored config
- local proxy URL `/api/jira`
- config strip props for Jira email and API token

- [ ] **Step 2: Run the focused test set and verify it fails**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/lib/storage.test.ts src/lib/jira/client.test.ts src/components/initiative-token-input.test.tsx
```

Expected:

```text
FAIL
```

- [ ] **Step 3: Implement the minimal frontend contract changes**

Update the config and Jira client files so the focused tests pass before touching the runtime server.

- [ ] **Step 4: Re-run the focused test set**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/lib/storage.test.ts src/lib/jira/client.test.ts src/components/initiative-token-input.test.tsx
```

Expected:

```text
PASS
```

## Task 2: Add The Local Jira Proxy

**Files:**
- Create: `server/jira-proxy.ts`
- Create: `server/jira-proxy.test.ts`
- Create: `server/index.ts`

- [ ] **Step 1: Write the failing proxy tests**

Cover:

- basic auth header construction
- Jira target URL normalization
- forwarding `method`, `path`, and JSON body
- surfacing Jira non-2xx status and payload back to the caller

- [ ] **Step 2: Run the proxy test file and verify it fails**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run server/jira-proxy.test.ts
```

Expected:

```text
FAIL Cannot find module './jira-proxy'
```

- [ ] **Step 3: Implement the thin proxy**

Build a small Node server that:

- listens on a fixed localhost port
- accepts `POST /api/jira`
- reads `{ siteUrl, email, apiToken, path, method, body }`
- forwards the request to Jira Cloud with basic auth
- returns Jira JSON and status without persisting secrets

- [ ] **Step 4: Re-run the proxy test**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run server/jira-proxy.test.ts
```

Expected:

```text
PASS
```

## Task 3: Rewire App Flows And Dev Startup

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/components/config-strip.tsx`
- Modify: `src/hooks/use-persistent-config.ts`
- Modify: `src/lib/jira/validation.ts`
- Modify: `src/lib/jira/search.ts`
- Modify: `src/lib/jira/statuses.ts`
- Modify: `src/lib/jira/comments.ts`
- Modify: `src/features/follow-up/run-follow-up.ts`
- Modify: `package.json`
- Modify: `vite.config.ts`
- Modify: `README.md`
- Delete: `src/lib/jira/oauth.ts`
- Delete: `src/lib/jira/oauth.test.ts`

- [ ] **Step 1: Write the failing runtime expectation**

Add or update one UI-level test that verifies the shell still renders and exposes Jira credentials fields for site URL, email, and API token.

- [ ] **Step 2: Run that UI test and verify it fails**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/App.test.tsx
```

Expected:

```text
FAIL
```

- [ ] **Step 3: Implement the runtime migration**

Make the app:

- stop importing or storing OAuth state
- validate Jira through the local proxy
- run follow-up and meeting-script fetches through the local proxy-backed Jira helpers
- start both Vite and the Node proxy from `yarn dev`
- open the default browser automatically

- [ ] **Step 4: Re-run the UI test**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/App.test.tsx
```

Expected:

```text
PASS
```

## Task 4: Full Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run the full automated suite**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && ./node_modules/.bin/tsc -b
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn build
```

Expected:

```text
All tests pass
TypeScript build passes
Vite build passes
```

- [ ] **Step 2: Smoke-test one-command local startup**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn dev
```

Expected:

```text
API server listening on localhost
Vite ready
Default browser opens automatically
```

- [ ] **Step 3: Manual functional check**

Verify:

- `Validate Jira` works with a real Jira site URL, Atlassian email, and API token
- initiative `browse/...` URLs still normalize into issue keys
- `Run Follow-up` returns `Done in window`, `In Progress now`, and `Ask by assignee`
- `Generate Script` still works after a Jira refresh

