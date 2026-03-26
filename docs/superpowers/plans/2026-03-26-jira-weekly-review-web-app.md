# Jira Weekly Review Web App Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-user localhost web app that reads Jira Cloud data for one fixed board scope, lets the user enter multiple initiative keys, produces assignee follow-up prompts, and generates a plain meeting script after Jira is manually updated.

**Architecture:** Use a pure frontend Vite + React SPA with a compact app shell, persistent config in `localStorage`, deterministic Jira query utilities, and an OpenAI-compatible LLM client for wording tasks only. Put a Jira connectivity proof step early because browser-to-Jira API token fetches may fail on the target tenant due to CORS or auth policy constraints.

**Tech Stack:** Yarn, Vite, React, TypeScript, shadcn/ui, Vitest, Testing Library, dayjs, Jira Cloud REST API v3, OpenAI-compatible chat completions API

---

## File Structure

- Create: `package.json` for app scripts and dependencies
- Create: `components.json` for shadcn/ui config
- Create: `vite.config.ts` for Vite alias setup
- Create: `index.html` for the Vite entry point
- Create: `src/main.tsx` for React bootstrapping
- Create: `src/index.css` for shadcn theme variables and app-level styling
- Create: `src/App.tsx` for top-level state and tab orchestration
- Create: `src/config/board-scope.ts` for the fixed per-deployment board label and base JQL
- Create: `src/hooks/use-persistent-config.ts` for config state backed by `localStorage`
- Create: `src/lib/storage.ts` for raw `localStorage` reads and writes
- Create: `src/lib/time-window.ts` for the Thursday 17:00 `UTC+8` default range and duration formatting
- Create: `src/lib/initiative-input.ts` for token parsing and normalization
- Create: `src/lib/jira/types.ts` for Jira response types used in the UI
- Create: `src/lib/jira/client.ts` for authenticated browser fetches to Jira Cloud
- Create: `src/lib/jira/validation.ts` for initiative key validation and connectivity probe
- Create: `src/lib/jira/statuses.ts` for status-to-category lookup
- Create: `src/lib/jira/search.ts` for Jira search requests
- Create: `src/lib/jira/hierarchy.ts` for initiative-to-epic and epic-to-descendant resolution
- Create: `src/lib/jira/comments.ts` for comments pagination and ADF-to-text rendering
- Create: `src/lib/llm/client.ts` for OpenAI-compatible chat completions
- Create: `src/lib/llm/prompts.ts` for follow-up and meeting-script prompts
- Create: `src/features/follow-up/run-follow-up.ts` for the workflow 1 orchestration
- Create: `src/features/meeting-script/run-meeting-script.ts` for the workflow 2 orchestration
- Create: `src/components/config-strip.tsx` for the fixed board label, initiative input, time window, and connection state
- Create: `src/components/initiative-token-input.tsx` for tag entry, validation states, and paste handling
- Create: `src/components/follow-up-tab.tsx` for the `Ask by assignee`, `Done in window`, and `In Progress now` sections
- Create: `src/components/meeting-script-tab.tsx` for script controls and output
- Create: `src/components/assignee-prompt-card.tsx` for copy-ready assignee follow-up blocks
- Create: `src/components/ticket-card.tsx` for issue summary, Jira link, and expandable comments
- Create: `src/components/error-banner.tsx` for inline staged failure reporting
- Create: `src/test/setup.ts` for Vitest setup
- Create: `src/App.test.tsx` for shell smoke coverage
- Create: `src/lib/time-window.test.ts` for default range and duration tests
- Create: `src/lib/initiative-input.test.ts` for token parsing tests
- Create: `src/lib/storage.test.ts` for config persistence tests
- Create: `src/components/initiative-token-input.test.tsx` for token-entry behavior tests
- Create: `src/lib/jira/client.test.ts` for auth header and error mapping tests
- Create: `src/lib/jira/hierarchy.test.ts` for JQL and bucket derivation tests
- Create: `src/lib/jira/comments.test.ts` for ADF text rendering tests
- Create: `src/components/follow-up-tab.test.tsx` for section ordering and comment rendering tests
- Create: `src/components/meeting-script-tab.test.tsx` for generation and retry UX tests
- Create: `README.md` for local usage, fixed board scope editing, and manual verification notes

## Task 1: Bootstrap the Empty Workspace

**Files:**
- Create: `package.json`
- Create: `components.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.tsx`
- Create: `src/index.css`
- Create: `src/App.tsx`
- Create: `src/config/board-scope.ts`
- Create: `src/test/setup.ts`
- Test: `src/App.test.tsx`

- [ ] **Step 1: Initialize git and scaffold Vite + shadcn/ui**

Run:

```bash
git init
yarn dlx shadcn@latest init -t vite -d
yarn add dayjs
yarn add -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
yarn dlx shadcn@latest add alert badge button card collapsible input label scroll-area separator tabs textarea
```

Expected:

```text
Initialized empty Git repository
Vite project created
components.json written
Requested shadcn/ui components added under src/components/ui
```

- [ ] **Step 2: Write the failing app shell smoke test**

Create `src/App.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"

import App from "./App"

describe("App", () => {
  it("renders the weekly review shell", () => {
    render(<App />)

    expect(screen.getByText("Sahara Weekly Review")).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Follow-up" })).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Meeting Script" })).toBeInTheDocument()
  })
})
```

- [ ] **Step 3: Implement the minimal app shell**

Replace `src/App.tsx` with:

```tsx
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BOARD_SCOPE } from "@/config/board-scope"

function App() {
  return (
    <main className="min-h-screen bg-[var(--app-canvas)] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-8">
        <header className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-teal-700">
            {BOARD_SCOPE.label}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Sahara Weekly Review
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            A lightweight localhost tool for Jira follow-up and meeting prep.
          </p>
        </header>

        <Tabs defaultValue="follow-up" className="flex flex-1 flex-col gap-4">
          <TabsList className="w-fit rounded-full bg-white/90 p-1 shadow-sm">
            <TabsTrigger value="follow-up">Follow-up</TabsTrigger>
            <TabsTrigger value="meeting-script">Meeting Script</TabsTrigger>
          </TabsList>

          <TabsContent value="follow-up" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            Add the `Run Follow-up` interaction in Task 6.
          </TabsContent>

          <TabsContent value="meeting-script" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            Add the meeting-script controls in Task 8.
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}

export default App
```

Create `src/config/board-scope.ts`:

```ts
export const BOARD_SCOPE = {
  label: "Sahara Board",
  baseJql: "project = SAHARA",
  timezone: "Asia/Shanghai",
} as const
```

Update `src/index.css` with:

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

@theme inline {
  --font-sans: "Instrument Sans", "Helvetica Neue", sans-serif;
  --app-canvas: #f6f3ec;
}

html,
body,
#root {
  min-height: 100%;
}

body {
  margin: 0;
  font-family: var(--font-sans);
  background: var(--app-canvas);
}
```

Update `index.html` to add a CSP meta tag and keep the document free of third-party runtime scripts:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; connect-src 'self' https:;"
    />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sahara Weekly Review</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `src/test/setup.ts`:

```ts
import "@testing-library/jest-dom/vitest"
```

- [ ] **Step 4: Run the smoke test**

Run:

```bash
yarn vitest run src/App.test.tsx
```

Expected:

```text
✓ src/App.test.tsx
```

- [ ] **Step 5: Commit**

Run:

```bash
git add .
git commit -m "feat: bootstrap jira weekly review app shell"
```

## Task 2: Add Persistent Config and Time Window Utilities

**Files:**
- Create: `src/lib/storage.ts`
- Create: `src/lib/time-window.ts`
- Create: `src/lib/initiative-input.ts`
- Test: `src/lib/storage.test.ts`
- Test: `src/lib/time-window.test.ts`
- Test: `src/lib/initiative-input.test.ts`

- [ ] **Step 1: Write the failing utility tests**

Create `src/lib/time-window.test.ts`:

```ts
import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

import { formatWindowDuration, getDefaultWindow } from "./time-window"

dayjs.extend(utc)
dayjs.extend(timezone)

describe("getDefaultWindow", () => {
  it("returns last Thursday 17:00 to this Thursday 17:00 in Asia/Shanghai", () => {
    const now = dayjs.tz("2026-03-26T10:00:00", "Asia/Shanghai")
    const window = getDefaultWindow(now)

    expect(window.start).toBe("2026-03-19T17:00:00+08:00")
    expect(window.end).toBe("2026-03-26T17:00:00+08:00")
  })
})

describe("formatWindowDuration", () => {
  it("formats the span as days and hours", () => {
    expect(
      formatWindowDuration("2026-03-19T17:00:00+08:00", "2026-03-26T17:00:00+08:00"),
    ).toBe("7d 0h")
  })
})
```

Create `src/lib/initiative-input.test.ts`:

```ts
import { parseInitiativeTokens } from "./initiative-input"

describe("parseInitiativeTokens", () => {
  it("normalizes separators and casing", () => {
    expect(parseInitiativeTokens("abc-1 ABC-2,\nabc-3  ")).toEqual([
      "ABC-1",
      "ABC-2",
      "ABC-3",
    ])
  })
})
```

Create `src/lib/storage.test.ts`:

```ts
import { loadStoredConfig, saveStoredConfig } from "./storage"

describe("storage", () => {
  it("round-trips config values", () => {
    saveStoredConfig({
      jiraSiteUrl: "https://example.atlassian.net",
      jiraEmail: "jun@example.com",
      jiraApiToken: "jira-token",
      initiativeKeys: ["ABC-1", "ABC-2"],
      start: "2026-03-19T17:00:00+08:00",
      end: "2026-03-26T17:00:00+08:00",
      llmBaseUrl: "https://api.example.com/v1",
      llmModel: "gpt-4.1-mini",
      llmApiKey: "llm-token",
      scriptLength: "normal",
      scriptTone: "plain",
    })

    expect(loadStoredConfig()?.initiativeKeys).toEqual(["ABC-1", "ABC-2"])
  })
})
```

- [ ] **Step 2: Run the utility tests to verify failure**

Run:

```bash
yarn vitest run src/lib/time-window.test.ts src/lib/initiative-input.test.ts src/lib/storage.test.ts
```

Expected:

```text
FAIL Cannot find module './time-window'
FAIL Cannot find module './initiative-input'
FAIL Cannot find module './storage'
```

- [ ] **Step 3: Implement the utilities**

Create `src/lib/time-window.ts`:

```ts
import dayjs, { type Dayjs } from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

dayjs.extend(utc)
dayjs.extend(timezone)

const ZONE = "Asia/Shanghai"

export function getDefaultWindow(now: Dayjs = dayjs().tz(ZONE)) {
  const normalizedNow = now.tz(ZONE)
  const end = normalizedNow.day(4).hour(17).minute(0).second(0).millisecond(0)
  const start = end.subtract(7, "day")

  return {
    start: start.format(),
    end: end.format(),
  }
}

export function formatWindowDuration(startIso: string, endIso: string) {
  const start = dayjs(startIso)
  const end = dayjs(endIso)
  const hours = Math.max(end.diff(start, "hour"), 0)
  const days = Math.floor(hours / 24)
  return `${days}d ${hours % 24}h`
}
```

Create `src/lib/initiative-input.ts`:

```ts
export function parseInitiativeTokens(value: string) {
  return [...new Set(
    value
      .split(/[\s,]+/)
      .map((token) => token.trim().toUpperCase())
      .filter(Boolean),
  )]
}
```

Create `src/lib/storage.ts`:

```ts
export type StoredConfig = {
  jiraSiteUrl: string
  jiraEmail: string
  jiraApiToken: string
  initiativeKeys: string[]
  start: string
  end: string
  llmBaseUrl: string
  llmModel: string
  llmApiKey: string
  scriptLength: "short" | "normal" | "detailed"
  scriptTone: "plain" | "slightly-polished"
}

const STORAGE_KEY = "sahara-weekly-review/config"

export function loadStoredConfig(): StoredConfig | null {
  const raw = window.localStorage.getItem(STORAGE_KEY)
  return raw ? (JSON.parse(raw) as StoredConfig) : null
}

export function saveStoredConfig(config: StoredConfig) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}
```

- [ ] **Step 4: Run the utility tests**

Run:

```bash
yarn vitest run src/lib/time-window.test.ts src/lib/initiative-input.test.ts src/lib/storage.test.ts
```

Expected:

```text
✓ src/lib/time-window.test.ts
✓ src/lib/initiative-input.test.ts
✓ src/lib/storage.test.ts
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/lib
git commit -m "feat: add local config and time window utilities"
```

## Task 3: Build the Config Strip and Token Input

**Files:**
- Create: `src/hooks/use-persistent-config.ts`
- Create: `src/components/config-strip.tsx`
- Create: `src/components/initiative-token-input.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/initiative-token-input.test.tsx`

- [ ] **Step 1: Write the failing component test**

Create `src/components/initiative-token-input.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { InitiativeTokenInput } from "./initiative-token-input"

describe("InitiativeTokenInput", () => {
  it("converts pasted keys into tags and shows validation states", async () => {
    const user = userEvent.setup()

    render(
      <InitiativeTokenInput
        value={["ABC-1"]}
        validationState={{
          "ABC-1": "valid",
          "DEF-2": "invalid",
        }}
        onChange={() => undefined}
      />,
    )

    const input = screen.getByPlaceholderText("ABC-123 XYZ-456")
    await user.type(input, "DEF-2 ")

    expect(screen.getByText("ABC-1")).toBeInTheDocument()
    expect(screen.getByText("DEF-2")).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the component test to verify failure**

Run:

```bash
yarn vitest run src/components/initiative-token-input.test.tsx
```

Expected:

```text
FAIL Cannot find module './initiative-token-input'
```

- [ ] **Step 3: Implement the config strip and token input**

Create `src/hooks/use-persistent-config.ts`:

```ts
import { useEffect, useState } from "react"

import { getDefaultWindow } from "@/lib/time-window"
import { loadStoredConfig, saveStoredConfig, type StoredConfig } from "@/lib/storage"

const fallbackWindow = getDefaultWindow()

const DEFAULT_CONFIG: StoredConfig = {
  jiraSiteUrl: "",
  jiraEmail: "",
  jiraApiToken: "",
  initiativeKeys: [],
  start: fallbackWindow.start,
  end: fallbackWindow.end,
  llmBaseUrl: "",
  llmModel: "",
  llmApiKey: "",
  scriptLength: "normal",
  scriptTone: "plain",
}

export function usePersistentConfig() {
  const [config, setConfig] = useState<StoredConfig>(() => loadStoredConfig() ?? DEFAULT_CONFIG)

  useEffect(() => {
    saveStoredConfig(config)
  }, [config])

  return { config, setConfig }
}
```

Create `src/components/initiative-token-input.tsx`:

```tsx
import { useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { parseInitiativeTokens } from "@/lib/initiative-input"

type ValidationState = "valid" | "invalid" | "checking"

type Props = {
  value: string[]
  validationState: Record<string, ValidationState>
  onChange: (tokens: string[]) => void
}

export function InitiativeTokenInput({ value, validationState, onChange }: Props) {
  const [draft, setDraft] = useState("")

  function flushDraft(nextDraft: string) {
    const tokens = parseInitiativeTokens(`${value.join(" ")} ${nextDraft}`)
    onChange(tokens)
    setDraft("")
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
      <div className="mb-2 flex flex-wrap gap-2">
        {value.map((token) => (
          <Badge
            key={token}
            variant="outline"
            className={
              validationState[token] === "invalid"
                ? "border-red-300 bg-red-50 text-red-700"
                : validationState[token] === "checking"
                  ? "border-slate-300 bg-slate-100 text-slate-600"
                  : "border-teal-200 bg-teal-50 text-teal-800"
            }
          >
            {token}
          </Badge>
        ))}
      </div>
      <Input
        placeholder="ABC-123 XYZ-456"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if ([" ", "Enter", ","].includes(event.key) && draft.trim()) {
            event.preventDefault()
            flushDraft(draft)
          }
        }}
      />
    </div>
  )
}
```

Create `src/components/config-strip.tsx`:

```tsx
import { BOARD_SCOPE } from "@/config/board-scope"
import { formatWindowDuration } from "@/lib/time-window"

import { InitiativeTokenInput } from "./initiative-token-input"

type Props = {
  initiativeKeys: string[]
  validationState: Record<string, "valid" | "invalid" | "checking">
  start: string
  end: string
  jiraSiteUrl: string
  jiraEmail: string
  jiraApiToken: string
  jiraReady: boolean
  llmBaseUrl: string
  llmModel: string
  llmApiKey: string
  llmReady: boolean
  onInitiativeChange: (tokens: string[]) => void
  onStartChange: (value: string) => void
  onEndChange: (value: string) => void
  onJiraFieldChange: (field: "jiraSiteUrl" | "jiraEmail" | "jiraApiToken", value: string) => void
  onLlmFieldChange: (field: "llmBaseUrl" | "llmModel" | "llmApiKey", value: string) => void
}

export function ConfigStrip({
  initiativeKeys,
  validationState,
  start,
  end,
  jiraSiteUrl,
  jiraEmail,
  jiraApiToken,
  jiraReady,
  llmBaseUrl,
  llmModel,
  llmApiKey,
  llmReady,
  onInitiativeChange,
  onStartChange,
  onEndChange,
  onJiraFieldChange,
  onLlmFieldChange,
}: Props) {
  return (
    <section className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-6">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Board</p>
        <p className="mt-2 font-medium text-slate-900">{BOARD_SCOPE.label}</p>
      </div>
      <div className="md:col-span-2">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Initiatives</p>
        <div className="mt-2">
          <InitiativeTokenInput
            value={initiativeKeys}
            validationState={validationState}
            onChange={onInitiativeChange}
          />
        </div>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Window</p>
        <label className="mt-2 block text-xs text-slate-500">Start</label>
        <input
          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          type="datetime-local"
          value={start.slice(0, 16)}
          onChange={(event) => onStartChange(event.target.value)}
        />
        <label className="mt-3 block text-xs text-slate-500">End</label>
        <input
          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          type="datetime-local"
          value={end.slice(0, 16)}
          onChange={(event) => onEndChange(event.target.value)}
        />
        <p className="mt-3 text-sm text-slate-700">{formatWindowDuration(start, end)}</p>
        <p className="mt-2 text-xs text-slate-500">
          Jira: {jiraReady ? "configured" : "missing credentials"} · LLM: {llmReady ? "configured" : "missing credentials"}
        </p>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Jira</p>
        <input
          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          placeholder="https://example.atlassian.net"
          value={jiraSiteUrl}
          onChange={(event) => onJiraFieldChange("jiraSiteUrl", event.target.value)}
        />
        <input
          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          placeholder="email@example.com"
          value={jiraEmail}
          onChange={(event) => onJiraFieldChange("jiraEmail", event.target.value)}
        />
        <input
          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          placeholder="Jira API token"
          type="password"
          value={jiraApiToken}
          onChange={(event) => onJiraFieldChange("jiraApiToken", event.target.value)}
        />
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">LLM</p>
        <input
          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          placeholder="https://api.example.com/v1"
          value={llmBaseUrl}
          onChange={(event) => onLlmFieldChange("llmBaseUrl", event.target.value)}
        />
        <input
          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          placeholder="gpt-4.1-mini"
          value={llmModel}
          onChange={(event) => onLlmFieldChange("llmModel", event.target.value)}
        />
        <input
          className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          placeholder="LLM API key"
          type="password"
          value={llmApiKey}
          onChange={(event) => onLlmFieldChange("llmApiKey", event.target.value)}
        />
      </div>
    </section>
  )
}
```

Update `src/App.tsx` to use `usePersistentConfig` and `ConfigStrip`:

```tsx
import { useState } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfigStrip } from "@/components/config-strip"
import { usePersistentConfig } from "@/hooks/use-persistent-config"

function App() {
  const { config, setConfig } = usePersistentConfig()
  const [validationState, setValidationState] = useState<Record<string, "valid" | "invalid" | "checking">>({})
  const jiraReady = Boolean(config.jiraSiteUrl && config.jiraEmail && config.jiraApiToken)
  const llmReady = Boolean(config.llmBaseUrl && config.llmModel && config.llmApiKey)

  return (
    <main className="min-h-screen bg-[var(--app-canvas)] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-8">
        <ConfigStrip
          initiativeKeys={config.initiativeKeys}
          validationState={validationState}
          start={config.start}
          end={config.end}
          jiraSiteUrl={config.jiraSiteUrl}
          jiraEmail={config.jiraEmail}
          jiraApiToken={config.jiraApiToken}
          jiraReady={jiraReady}
          llmBaseUrl={config.llmBaseUrl}
          llmModel={config.llmModel}
          llmApiKey={config.llmApiKey}
          llmReady={llmReady}
          onInitiativeChange={(initiativeKeys) => setConfig((current) => ({ ...current, initiativeKeys }))}
          onStartChange={(start) => setConfig((current) => ({ ...current, start }))}
          onEndChange={(end) => setConfig((current) => ({ ...current, end }))}
          onJiraFieldChange={(field, value) => setConfig((current) => ({ ...current, [field]: value }))}
          onLlmFieldChange={(field, value) => setConfig((current) => ({ ...current, [field]: value }))}
        />
        <Tabs defaultValue="follow-up" className="flex flex-1 flex-col gap-4">
          <TabsList className="w-fit rounded-full bg-white/90 p-1 shadow-sm">
            <TabsTrigger value="follow-up">Follow-up</TabsTrigger>
            <TabsTrigger value="meeting-script">Meeting Script</TabsTrigger>
          </TabsList>
          <TabsContent value="follow-up" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            Run Follow-up to load owner prompts and ticket details.
          </TabsContent>
          <TabsContent value="meeting-script" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            Generate a fresh meeting script after Jira is updated.
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
```

- [ ] **Step 4: Run the shell and token tests**

Run:

```bash
yarn vitest run src/App.test.tsx src/components/initiative-token-input.test.tsx
```

Expected:

```text
✓ src/App.test.tsx
✓ src/components/initiative-token-input.test.tsx
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/App.tsx src/hooks src/components src/lib
git commit -m "feat: add persisted config strip and initiative token input"
```

## Task 4: Prove Browser-to-Jira Connectivity and Validate Initiative Keys

**Files:**
- Create: `src/lib/jira/types.ts`
- Create: `src/lib/jira/client.ts`
- Create: `src/lib/jira/validation.ts`
- Modify: `src/components/config-strip.tsx`
- Test: `src/lib/jira/client.test.ts`

- [ ] **Step 1: Write the failing Jira client tests**

Create `src/lib/jira/client.test.ts`:

```ts
import { buildAuthHeader, jiraFetchJson } from "./client"

describe("buildAuthHeader", () => {
  it("builds basic auth from email and token", () => {
    expect(buildAuthHeader("jun@example.com", "jira-token")).toMatch(/^Basic /)
  })
})

describe("jiraFetchJson", () => {
  it("throws a staged error when Jira returns a non-2xx response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ errorMessages: ["boom"] }), { status: 401 })),
    )

    await expect(
      jiraFetchJson({
        siteUrl: "https://example.atlassian.net",
        email: "jun@example.com",
        token: "jira-token",
        path: "/rest/api/3/myself",
      }),
    ).rejects.toThrow("Jira request failed (401)")
  })
})
```

- [ ] **Step 2: Run the Jira client tests to verify failure**

Run:

```bash
yarn vitest run src/lib/jira/client.test.ts
```

Expected:

```text
FAIL Cannot find module './client'
```

- [ ] **Step 3: Implement the Jira client and initiative validation**

Create `src/lib/jira/client.ts`:

```ts
type JiraFetchArgs = {
  siteUrl: string
  email: string
  token: string
  path: string
  init?: RequestInit
}

export function buildAuthHeader(email: string, token: string) {
  return `Basic ${window.btoa(`${email}:${token}`)}`
}

export async function jiraFetchJson<T>({
  siteUrl,
  email,
  token,
  path,
  init,
}: JiraFetchArgs): Promise<T> {
  const response = await fetch(`${siteUrl}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: buildAuthHeader(email, token),
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    throw new Error(`Jira request failed (${response.status})`)
  }

  return (await response.json()) as T
}
```

Create `src/lib/jira/validation.ts`:

```ts
import { jiraFetchJson } from "./client"

export async function validateJiraConnection(siteUrl: string, email: string, token: string) {
  return jiraFetchJson<{ displayName: string }>({
    siteUrl,
    email,
    token,
    path: "/rest/api/3/myself",
  })
}

export async function validateInitiativeKey(siteUrl: string, email: string, token: string, issueKey: string) {
  try {
    const issue = await jiraFetchJson<{ key: string; fields: { summary: string } }>({
      siteUrl,
      email,
      token,
      path: `/rest/api/3/issue/${issueKey}?fields=summary`,
    })

    return { key: issue.key, state: "valid" as const, summary: issue.fields.summary }
  } catch {
    return { key: issueKey, state: "invalid" as const, summary: "" }
  }
}
```

Update `src/components/config-strip.tsx` to add a `Validate Jira` button and connection state line:

```tsx
import { Button } from "@/components/ui/button"

type Props = {
  initiativeKeys: string[]
  validationState: Record<string, "valid" | "invalid" | "checking">
  start: string
  end: string
  jiraReady: boolean
  llmReady: boolean
  jiraCheckLabel: string
  onInitiativeChange: (tokens: string[]) => void
  onStartChange: (value: string) => void
  onEndChange: (value: string) => void
  onValidateJira: () => Promise<void> | void
}

<div className="mt-4 flex items-center gap-3">
  <Button type="button" variant="outline" onClick={() => void onValidateJira()}>
    Validate Jira
  </Button>
  <p className="text-xs text-slate-500">{jiraCheckLabel}</p>
</div>
```

Update `src/App.tsx` to wire the button:

```tsx
import { validateJiraConnection } from "@/lib/jira/validation"

const [jiraCheckLabel, setJiraCheckLabel] = useState("Not checked")

async function handleValidateJira() {
  try {
    const me = await validateJiraConnection(
      config.jiraSiteUrl,
      config.jiraEmail,
      config.jiraApiToken,
    )

    setJiraCheckLabel(`Connected as ${me.displayName}`)
  } catch (error) {
    setJiraCheckLabel(
      error instanceof Error ? error.message : "Jira validation failed",
    )
  }
}
```

- [ ] **Step 4: Run tests, then perform the browser connectivity checkpoint**

Run:

```bash
yarn vitest run src/lib/jira/client.test.ts
yarn dev
```

Expected:

```text
✓ src/lib/jira/client.test.ts
VITE ready
```

Manual checkpoint:

```text
Open the app in a browser, enter Jira site/email/token, click "Validate Jira", and confirm /rest/api/3/myself succeeds.
If the browser blocks the request due to CORS or auth policy, stop implementation here and switch architecture before continuing.
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/lib/jira src/components/config-strip.tsx
git commit -m "feat: add jira browser client and connection validation"
```

## Task 5: Resolve Initiative Descendants and Weekly Buckets

**Files:**
- Create: `src/lib/jira/statuses.ts`
- Create: `src/lib/jira/search.ts`
- Create: `src/lib/jira/hierarchy.ts`
- Create: `src/features/follow-up/run-follow-up.ts`
- Test: `src/lib/jira/hierarchy.test.ts`

- [ ] **Step 1: Write the failing hierarchy tests**

Create `src/lib/jira/hierarchy.test.ts`:

```ts
import { buildChildrenJql, buildEpicsJql, deriveReviewBuckets } from "./hierarchy"

describe("buildEpicsJql", () => {
  it("scopes epic lookup by base JQL and parent link", () => {
    expect(buildEpicsJql("project = SAHARA", ["INIT-1", "INIT-2"])).toBe(
      'project = SAHARA AND "Parent Link" in ("INIT-1","INIT-2") order by key',
    )
  })
})

describe("buildChildrenJql", () => {
  it("scopes child lookup by base JQL and parentEpic", () => {
    expect(buildChildrenJql("project = SAHARA", ["EPIC-1"])).toBe(
      'project = SAHARA AND parentEpic in ("EPIC-1") order by key',
    )
  })
})

describe("deriveReviewBuckets", () => {
  it("groups done-in-window and in-progress issues", () => {
    const result = deriveReviewBuckets(
      [
        {
          key: "ABC-1",
          fields: { status: { id: "11", statusCategory: { key: "done" } } },
          changelog: {
            histories: [
              {
                created: "2026-03-21T10:00:00.000+0800",
                items: [{ field: "status", to: "11" }],
              },
            ],
          },
        },
        {
          key: "ABC-2",
          fields: { status: { id: "22", statusCategory: { key: "indeterminate" } } },
          changelog: { histories: [] },
        },
      ] as never,
      "2026-03-19T17:00:00+08:00",
      "2026-03-26T17:00:00+08:00",
      { "11": "done", "22": "indeterminate" },
    )

    expect(result.doneInWindow.map((issue) => issue.key)).toEqual(["ABC-1"])
    expect(result.inProgressNow.map((issue) => issue.key)).toEqual(["ABC-2"])
  })
})
```

- [ ] **Step 2: Run the hierarchy tests to verify failure**

Run:

```bash
yarn vitest run src/lib/jira/hierarchy.test.ts
```

Expected:

```text
FAIL Cannot find module './hierarchy'
```

- [ ] **Step 3: Implement hierarchy resolution and review buckets**

Create `src/lib/jira/hierarchy.ts`:

```ts
import dayjs from "dayjs"

export function buildEpicsJql(baseJql: string, initiativeKeys: string[]) {
  const quoted = initiativeKeys.map((key) => `"${key}"`).join(",")
  return `${baseJql} AND "Parent Link" in (${quoted}) order by key`
}

export function buildChildrenJql(baseJql: string, epicKeys: string[]) {
  const quoted = epicKeys.map((key) => `"${key}"`).join(",")
  return `${baseJql} AND parentEpic in (${quoted}) order by key`
}

export function deriveReviewBuckets(
  issues: Array<{
    key: string
    fields: { status: { id: string; statusCategory: { key: string } } }
    changelog?: { histories?: Array<{ created: string; items: Array<{ field: string; to?: string }> }> }
  }>,
  start: string,
  end: string,
  statusCategoryById: Record<string, string>,
) {
  const doneInWindow = issues.filter((issue) =>
    (issue.changelog?.histories ?? []).some((history) => {
      const changedAt = dayjs(history.created)
      if (changedAt.isBefore(dayjs(start)) || changedAt.isAfter(dayjs(end))) {
        return false
      }

      return history.items.some(
        (item) => item.field === "status" && item.to && statusCategoryById[item.to] === "done",
      )
    }),
  )

  const inProgressNow = issues.filter(
    (issue) => issue.fields.status.statusCategory.key === "indeterminate",
  )

  return { doneInWindow, inProgressNow }
}
```

Create `src/lib/jira/search.ts`:

```ts
import { jiraFetchJson } from "./client"

export async function searchIssues<T>(input: {
  siteUrl: string
  email: string
  token: string
  jql: string
  fields: string[]
}) {
  return jiraFetchJson<{ issues: T[] }>({
    siteUrl: input.siteUrl,
    email: input.email,
    token: input.token,
    path: "/rest/api/3/search",
    init: {
      method: "POST",
      body: JSON.stringify({
        jql: input.jql,
        fields: input.fields,
        expand: ["changelog"],
        maxResults: 200,
      }),
    },
  })
}
```

Create `src/lib/jira/statuses.ts`:

```ts
import { jiraFetchJson } from "./client"

export async function fetchStatusCategoryById(siteUrl: string, email: string, token: string) {
  const statuses = await jiraFetchJson<
    Array<{ id: string; statusCategory: { key: string } }>
  >({
    siteUrl,
    email,
    token,
    path: "/rest/api/3/status",
  })

  return Object.fromEntries(statuses.map((status) => [status.id, status.statusCategory.key]))
}
```

Create `src/features/follow-up/run-follow-up.ts`:

```ts
import { buildChildrenJql, buildEpicsJql, deriveReviewBuckets } from "@/lib/jira/hierarchy"
import { searchIssues } from "@/lib/jira/search"
import { fetchStatusCategoryById } from "@/lib/jira/statuses"
import { validateInitiativeKey } from "@/lib/jira/validation"

function groupByAssignee(
  issues: Array<{ key: string; summary: string; assignee: string; status: string; comments: Array<{ id: string; bodyText: string }> }>,
) {
  return Object.entries(
    issues.reduce<Record<string, typeof issues>>((acc, issue) => {
      const key = issue.assignee || "Unassigned"
      acc[key] ??= []
      acc[key].push(issue)
      return acc
    }, {}),
  ).map(([name, tickets]) => ({
    name,
    tickets,
    prompt: `${name}, can you check these tickets before the meeting?\n${tickets
      .map((ticket) => `- ${ticket.key}: ${ticket.summary} [${ticket.status}]`)
      .join("\n")}`,
  }))
}

export async function runFollowUp(input: {
  siteUrl: string
  email: string
  token: string
  initiativeKeys: string[]
  start: string
  end: string
  baseJql: string
  llmBaseUrl: string
  llmApiKey: string
  llmModel: string
}) {
  const validated = await Promise.all(
    input.initiativeKeys.map((key) =>
      validateInitiativeKey(input.siteUrl, input.email, input.token, key),
    ),
  )

  const validKeys = validated.filter((item) => item.state === "valid").map((item) => item.key)
  const invalidKeys = validated.filter((item) => item.state === "invalid").map((item) => item.key)

  if (!validKeys.length) {
    return {
      assignees: [],
      doneInWindow: [],
      inProgressNow: [],
      invalidKeys,
      stageError: null,
    }
  }

  const statusCategoryById = await fetchStatusCategoryById(
    input.siteUrl,
    input.email,
    input.token,
  )

  const epicSearch = await searchIssues<any>({
    siteUrl: input.siteUrl,
    email: input.email,
    token: input.token,
    jql: buildEpicsJql(input.baseJql, validKeys),
    fields: ["summary", "assignee", "status", "updated"],
  })

  const epicKeys = epicSearch.issues.map((issue) => issue.key)
  const childSearch = epicKeys.length
    ? await searchIssues<any>({
        siteUrl: input.siteUrl,
        email: input.email,
        token: input.token,
        jql: buildChildrenJql(input.baseJql, epicKeys),
        fields: ["summary", "assignee", "status", "updated"],
      })
    : { issues: [] }

  const descendants = [...epicSearch.issues, ...childSearch.issues]
  const buckets = deriveReviewBuckets(descendants, input.start, input.end, statusCategoryById)

  const decorate = (issue: any) => ({
    key: issue.key,
    summary: issue.fields.summary,
    assignee: issue.fields.assignee?.displayName ?? "Unassigned",
    status: issue.fields.status?.name ?? "Unknown",
    jiraUrl: `${input.siteUrl}/browse/${issue.key}`,
    comments: [],
  })

  const doneInWindow = buckets.doneInWindow.map(decorate)
  const inProgressNow = buckets.inProgressNow.map(decorate)

  return {
    assignees: groupByAssignee([...doneInWindow, ...inProgressNow]),
    doneInWindow,
    inProgressNow,
    invalidKeys,
    stageError: null,
  }
}
```

- [ ] **Step 4: Run the hierarchy tests**

Run:

```bash
yarn vitest run src/lib/jira/hierarchy.test.ts
```

Expected:

```text
✓ src/lib/jira/hierarchy.test.ts
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/lib/jira src/features/follow-up
git commit -m "feat: resolve initiative descendants and review buckets"
```

## Task 6: Fetch All Comments and Render the Follow-up Tab

**Files:**
- Create: `src/lib/jira/comments.ts`
- Create: `src/components/ticket-card.tsx`
- Create: `src/components/follow-up-tab.tsx`
- Create: `src/components/error-banner.tsx`
- Test: `src/lib/jira/comments.test.ts`
- Test: `src/components/follow-up-tab.test.tsx`

- [ ] **Step 1: Write the failing comment and follow-up tab tests**

Create `src/lib/jira/comments.test.ts`:

```ts
import { adfToPlainText } from "./comments"

describe("adfToPlainText", () => {
  it("renders paragraphs and hard breaks as readable text", () => {
    expect(
      adfToPlainText({
        type: "doc",
        content: [
          { type: "paragraph", content: [{ type: "text", text: "Hello" }, { type: "hardBreak" }, { type: "text", text: "World" }] },
        ],
      }),
    ).toBe("Hello\nWorld")
  })
})
```

Create `src/components/follow-up-tab.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"

import { FollowUpTab } from "./follow-up-tab"

describe("FollowUpTab", () => {
  it("renders sections in the required order", () => {
    render(
      <FollowUpTab
        result={{
          assignees: [],
          doneInWindow: [],
          inProgressNow: [],
          invalidKeys: [],
          stageError: null,
        }}
      />,
    )

    const headings = screen.getAllByRole("heading", { level: 2 }).map((node) => node.textContent)
    expect(headings).toEqual(["Ask by assignee", "Done in window", "In Progress now"])
  })
})
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```bash
yarn vitest run src/lib/jira/comments.test.ts src/components/follow-up-tab.test.tsx
```

Expected:

```text
FAIL Cannot find module './comments'
FAIL Cannot find module './follow-up-tab'
```

- [ ] **Step 3: Implement comments pagination, ADF rendering, and the follow-up UI**

Create `src/lib/jira/comments.ts`:

```ts
import { jiraFetchJson } from "./client"

export function adfToPlainText(node: any): string {
  if (!node) return ""
  if (node.type === "text") return node.text ?? ""
  if (node.type === "hardBreak") return "\n"
  return (node.content ?? [])
    .map((child: any) => adfToPlainText(child))
    .join(node.type === "paragraph" ? "" : "")
}

export async function fetchCommentsForIssues(siteUrl: string, email: string, token: string, issueKeys: string[]) {
  const entries = await Promise.all(
    issueKeys.map(async (issueKey) => {
      const comments: Array<{ id: string; bodyText: string }> = []
      let startAt = 0
      let total = 1

      while (startAt < total) {
        const page = await jiraFetchJson<{
          comments: Array<{ id: string; body: any }>
          startAt: number
          maxResults: number
          total: number
        }>({
          siteUrl,
          email,
          token,
          path: `/rest/api/3/issue/${issueKey}/comment?startAt=${startAt}&maxResults=100`,
        })

        comments.push(
          ...page.comments.map((comment) => ({
            id: comment.id,
            bodyText: adfToPlainText(comment.body),
          })),
        )

        startAt += page.maxResults
        total = page.total
      }

      return [issueKey, comments] as const
    }),
  )

  return Object.fromEntries(entries)
}
```

Update `src/features/follow-up/run-follow-up.ts` to fetch paginated comments after the buckets are known:

```ts
import { fetchCommentsForIssues } from "@/lib/jira/comments"

const issuesNeedingComments = [...buckets.doneInWindow, ...buckets.inProgressNow]
const commentsByIssue = await fetchCommentsForIssues(
  input.siteUrl,
  input.email,
  input.token,
  issuesNeedingComments.map((issue) => issue.key),
)

const decorate = (issue: any) => ({
  key: issue.key,
  summary: issue.fields.summary,
  assignee: issue.fields.assignee?.displayName ?? "Unassigned",
  status: issue.fields.status?.name ?? "Unknown",
  jiraUrl: `${input.siteUrl}/browse/${issue.key}`,
  comments: commentsByIssue[issue.key] ?? [],
})
```

Create `src/components/ticket-card.tsx`:

```tsx
import { ExternalLink } from "lucide-react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

export function TicketCard({
  issue,
}: {
  issue: { key: string; summary: string; jiraUrl: string; comments: Array<{ id: string; bodyText: string }> }
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">{issue.key}</p>
          <p className="mt-1 text-sm text-slate-600">{issue.summary}</p>
        </div>
        <a href={issue.jiraUrl} target="_blank" rel="noreferrer" className="text-slate-500">
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
      <Collapsible className="mt-3">
        <CollapsibleTrigger className="text-sm font-medium text-teal-700">
          Show comments
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3 space-y-3">
          {issue.comments.map((comment) => (
            <pre key={comment.id} className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              {comment.bodyText}
            </pre>
          ))}
        </CollapsibleContent>
      </Collapsible>
    </article>
  )
}
```

Create `src/components/follow-up-tab.tsx`:

```tsx
import { Button } from "@/components/ui/button"

import { TicketCard } from "./ticket-card"
import { ErrorBanner } from "./error-banner"

export function FollowUpTab({
  result,
  loading,
  onRun,
}: {
  result: {
    assignees: Array<{ name: string; prompt: string; tickets?: Array<{ key: string }> }>
    doneInWindow: Array<any>
    inProgressNow: Array<any>
    invalidKeys?: string[]
    stageError: string | null
  }
  loading?: boolean
  onRun?: () => Promise<void> | void
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Follow-up</h1>
        <Button onClick={() => void onRun?.()} disabled={loading}>
          {loading ? "Running..." : "Run Follow-up"}
        </Button>
      </div>
      {result.stageError ? <ErrorBanner message={result.stageError} /> : null}
      {result.invalidKeys?.length ? (
        <ErrorBanner message={`Ignored invalid initiatives: ${result.invalidKeys.join(", ")}`} />
      ) : null}

      <section>
        <h2 className="text-xl font-semibold">Ask by assignee</h2>
        <div className="mt-3 space-y-3">
          {result.assignees.map((assignee) => (
            <article key={assignee.name} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="font-medium text-slate-900">{assignee.name}</p>
              <pre className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{assignee.prompt}</pre>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Done in window</h2>
        <div className="mt-3 space-y-3">
          {result.doneInWindow.map((issue) => (
            <TicketCard key={issue.key} issue={issue} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">In Progress now</h2>
        <div className="mt-3 space-y-3">
          {result.inProgressNow.map((issue) => (
            <TicketCard key={issue.key} issue={issue} />
          ))}
        </div>
      </section>
    </div>
  )
}
```

- [ ] **Step 4: Run the tests**

Run:

```bash
yarn vitest run src/lib/jira/comments.test.ts src/components/follow-up-tab.test.tsx
```

Expected:

```text
✓ src/lib/jira/comments.test.ts
✓ src/components/follow-up-tab.test.tsx
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/lib/jira/comments.ts src/components
git commit -m "feat: render jira comments and follow-up sections"
```

## Task 7: Add LLM-Generated Assignee Prompts

**Files:**
- Create: `src/lib/llm/client.ts`
- Create: `src/lib/llm/prompts.ts`
- Create: `src/components/assignee-prompt-card.tsx`
- Modify: `src/features/follow-up/run-follow-up.ts`

- [ ] **Step 1: Write the failing prompt-client test**

Create `src/lib/llm/client.test.ts`:

```ts
import { buildChatCompletionBody } from "./client"

describe("buildChatCompletionBody", () => {
  it("creates an OpenAI-compatible payload", () => {
    expect(
      buildChatCompletionBody({
        model: "gpt-4.1-mini",
        system: "You are terse.",
        user: "Summarize this.",
      }),
    ).toEqual({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: "You are terse." },
        { role: "user", content: "Summarize this." },
      ],
    })
  })
})
```

- [ ] **Step 2: Run the prompt-client test to verify failure**

Run:

```bash
yarn vitest run src/lib/llm/client.test.ts
```

Expected:

```text
FAIL Cannot find module './client'
```

- [ ] **Step 3: Implement the LLM client and assignee prompt generation**

Create `src/lib/llm/client.ts`:

```ts
export function buildChatCompletionBody({
  model,
  system,
  user,
}: {
  model: string
  system: string
  user: string
}) {
  return {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  }
}

export async function requestChatCompletion(baseUrl: string, apiKey: string, body: ReturnType<typeof buildChatCompletionBody>) {
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error(`LLM request failed (${response.status})`)
  }

  return response.json()
}
```

Create `src/lib/llm/prompts.ts`:

```ts
export function buildAssigneePromptRequest(name: string, tickets: Array<{ key: string; summary: string; status: string }>) {
  return {
    system: "Write short, natural follow-up messages for Jira owners. Be direct and plain.",
    user: `${name} owns these tickets:\n${tickets
      .map((ticket) => `- ${ticket.key}: ${ticket.summary} [${ticket.status}]`)
      .join("\n")}\n\nWrite one short follow-up message.`,
  }
}
```

Create `src/components/assignee-prompt-card.tsx`:

```tsx
import { Button } from "@/components/ui/button"

export function AssigneePromptCard({
  name,
  prompt,
}: {
  name: string
  prompt: string
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium text-slate-900">{name}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigator.clipboard.writeText(prompt)}
        >
          Copy
        </Button>
      </div>
      <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{prompt}</pre>
    </article>
  )
}
```

Update `src/features/follow-up/run-follow-up.ts` so assignee groups call the LLM for wording and fall back to a deterministic string if the request fails:

```ts
import { buildChatCompletionBody, requestChatCompletion } from "@/lib/llm/client"
import { buildAssigneePromptRequest } from "@/lib/llm/prompts"

async function rewritePromptWithLlm(input: {
  baseUrl: string
  apiKey: string
  model: string
  name: string
  tickets: Array<{ key: string; summary: string; status: string }>
}) {
  const prompt = buildAssigneePromptRequest(input.name, input.tickets)

  const response = await requestChatCompletion(
    input.baseUrl,
    input.apiKey,
    buildChatCompletionBody({
      model: input.model,
      system: prompt.system,
      user: prompt.user,
    }),
  )

  return response.choices?.[0]?.message?.content?.trim() ?? ""
}

const assignees = await Promise.all(
  groupByAssignee([...doneInWindow, ...inProgressNow]).map(async (group) => {
    try {
      const prompt = await rewritePromptWithLlm({
        baseUrl: input.llmBaseUrl,
        apiKey: input.llmApiKey,
        model: input.llmModel,
        name: group.name,
        tickets: group.tickets.map((ticket) => ({
          key: ticket.key,
          summary: ticket.summary,
          status: ticket.status,
        })),
      })

      return { ...group, prompt: prompt || group.prompt }
    } catch {
      return group
    }
  }),
)
```

Update `src/components/follow-up-tab.tsx` to use `AssigneePromptCard` instead of an inline article:

```tsx
import { Button } from "@/components/ui/button"

import { AssigneePromptCard } from "./assignee-prompt-card"
import { ErrorBanner } from "./error-banner"
import { TicketCard } from "./ticket-card"

export function FollowUpTab({
  result,
  loading,
  onRun,
}: {
  result: any
  loading?: boolean
  onRun?: () => Promise<void> | void
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Follow-up</h1>
        <Button onClick={() => void onRun?.()} disabled={loading}>
          {loading ? "Running..." : "Run Follow-up"}
        </Button>
      </div>
      {result.stageError ? <ErrorBanner message={result.stageError} /> : null}
      {result.invalidKeys?.length ? (
        <ErrorBanner message={`Ignored invalid initiatives: ${result.invalidKeys.join(", ")}`} />
      ) : null}

      <section>
        <h2 className="text-xl font-semibold">Ask by assignee</h2>
        <div className="mt-3 space-y-3">
          {result.assignees.map((assignee: { name: string; prompt: string }) => (
            <AssigneePromptCard
              key={assignee.name}
              name={assignee.name}
              prompt={assignee.prompt}
            />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Done in window</h2>
        <div className="mt-3 space-y-3">
          {result.doneInWindow.map((issue: any) => (
            <TicketCard key={issue.key} issue={issue} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">In Progress now</h2>
        <div className="mt-3 space-y-3">
          {result.inProgressNow.map((issue: any) => (
            <TicketCard key={issue.key} issue={issue} />
          ))}
        </div>
      </section>
    </div>
  )
}
```

- [ ] **Step 4: Run the prompt-client test**

Run:

```bash
yarn vitest run src/lib/llm/client.test.ts
```

Expected:

```text
✓ src/lib/llm/client.test.ts
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/lib/llm src/features/follow-up src/components/assignee-prompt-card.tsx
git commit -m "feat: generate assignee follow-up prompts with llm fallback"
```

## Task 8: Generate the Meeting Script From Fresh Jira Data

**Files:**
- Create: `src/features/meeting-script/run-meeting-script.ts`
- Create: `src/components/meeting-script-tab.tsx`
- Modify: `src/App.tsx`
- Test: `src/components/meeting-script-tab.test.tsx`
- Modify: `README.md`

- [ ] **Step 1: Write the failing meeting-script test**

Create `src/components/meeting-script-tab.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { MeetingScriptTab } from "./meeting-script-tab"

describe("MeetingScriptTab", () => {
  it("renders controls and generation output", async () => {
    const user = userEvent.setup()
    const onGenerate = vi.fn(async () => undefined)

    render(
      <MeetingScriptTab
        length="normal"
        tone="plain"
        output=""
        loading={false}
        onGenerate={onGenerate}
        onLengthChange={() => undefined}
        onToneChange={() => undefined}
      />,
    )

    expect(screen.getByText("Length")).toBeInTheDocument()
    expect(screen.getByText("Tone")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Generate Script" }))
    expect(onGenerate).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run the meeting-script test to verify failure**

Run:

```bash
yarn vitest run src/components/meeting-script-tab.test.tsx
```

Expected:

```text
FAIL Cannot find module './meeting-script-tab'
```

- [ ] **Step 3: Implement meeting-script generation and tab wiring**

Create `src/features/meeting-script/run-meeting-script.ts`:

```ts
import { buildChatCompletionBody, requestChatCompletion } from "@/lib/llm/client"

export async function runMeetingScript(input: {
  baseUrl: string
  apiKey: string
  model: string
  tickets: Array<{ key: string; summary: string; status: string; notes: string[] }>
  length: "short" | "normal" | "detailed"
  tone: "plain" | "slightly-polished"
}) {
  const user = [
    `Length: ${input.length}`,
    `Tone: ${input.tone}`,
    "Write a meeting script grouped into Done, In Progress, and Need Attention.",
    "Keep the ordering by ticket.",
    "",
    ...input.tickets.map((ticket) => `${ticket.key} | ${ticket.status} | ${ticket.summary}\n${ticket.notes.join("\n")}`),
  ].join("\n")

  return requestChatCompletion(
    input.baseUrl,
    input.apiKey,
    buildChatCompletionBody({
      model: input.model,
      system: "Write concise weekly meeting scripts in plain spoken English.",
      user,
    }),
  )
}
```

Create `src/components/meeting-script-tab.tsx`:

```tsx
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

export function MeetingScriptTab({
  length,
  tone,
  output,
  loading,
  onGenerate,
  onLengthChange,
  onToneChange,
}: {
  length: "short" | "normal" | "detailed"
  tone: "plain" | "slightly-polished"
  output: string
  loading: boolean
  onGenerate: () => Promise<void> | void
  onLengthChange: (value: "short" | "normal" | "detailed") => void
  onToneChange: (value: "plain" | "slightly-polished") => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-slate-600">
          Length
          <select
            className="ml-2 rounded-lg border border-slate-200 px-2 py-1"
            value={length}
            onChange={(event) => onLengthChange(event.target.value as "short" | "normal" | "detailed")}
          >
            <option value="short">short</option>
            <option value="normal">normal</option>
            <option value="detailed">detailed</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          Tone
          <select
            className="ml-2 rounded-lg border border-slate-200 px-2 py-1"
            value={tone}
            onChange={(event) => onToneChange(event.target.value as "plain" | "slightly-polished")}
          >
            <option value="plain">plain</option>
            <option value="slightly-polished">slightly polished</option>
          </select>
        </label>
        <Button onClick={() => void onGenerate()} disabled={loading}>
          Generate Script
        </Button>
      </div>
      <Textarea value={output} readOnly className="min-h-[360px]" />
    </div>
  )
}
```

Update `src/App.tsx` so the meeting-script button re-runs the Jira follow-up fetch path first, then uses the fresh result to call `runMeetingScript`:

```tsx
type FollowUpResult = Awaited<ReturnType<typeof runFollowUp>>

const [followUpResult, setFollowUpResult] = useState<FollowUpResult | null>(null)
const [lastSuccessfulFollowUpResult, setLastSuccessfulFollowUpResult] = useState<FollowUpResult | null>(null)
const [meetingScript, setMeetingScript] = useState("")

async function handleRunFollowUp() {
  try {
    const result = await runFollowUp({
      siteUrl: config.jiraSiteUrl,
      email: config.jiraEmail,
      token: config.jiraApiToken,
      initiativeKeys: config.initiativeKeys,
      start: config.start,
      end: config.end,
      baseJql: BOARD_SCOPE.baseJql,
      llmBaseUrl: config.llmBaseUrl,
      llmApiKey: config.llmApiKey,
      llmModel: config.llmModel,
    })

    setFollowUpResult(result)
    setLastSuccessfulFollowUpResult(result)
    return result
  } catch (error) {
    const fallback = {
      assignees: lastSuccessfulFollowUpResult?.assignees ?? [],
      doneInWindow: lastSuccessfulFollowUpResult?.doneInWindow ?? [],
      inProgressNow: lastSuccessfulFollowUpResult?.inProgressNow ?? [],
      invalidKeys: [],
      stageError: error instanceof Error ? error.message : "Unknown follow-up error",
    }

    setFollowUpResult(fallback)
    return fallback
  }
}

async function handleGenerateScript() {
  const fresh = await handleRunFollowUp()
  if (!fresh || fresh.stageError) return

  const response = await runMeetingScript({
    baseUrl: config.llmBaseUrl,
    apiKey: config.llmApiKey,
    model: config.llmModel,
    length: config.scriptLength,
    tone: config.scriptTone,
    tickets: [...fresh.doneInWindow, ...fresh.inProgressNow].map((ticket) => ({
      key: ticket.key,
      summary: ticket.summary,
      status: ticket.status,
      notes: ticket.comments.map((comment) => comment.bodyText),
    })),
  })

  setMeetingScript(response.choices?.[0]?.message?.content ?? "")
}
```

Update `README.md` with:

```md
## Manual verification

- Validate Jira connection from the browser before relying on the app.
- Confirm the default window is last Thursday 17:00 to this Thursday 17:00 in UTC+8.
- Confirm invalid initiative keys are ignored instead of blocking the run.
- Confirm `Meeting Script` re-fetches Jira before generating output.
```

- [ ] **Step 4: Run the meeting-script test, full unit suite, and production build**

Run:

```bash
yarn vitest run
yarn build
```

Expected:

```text
All tests passed
vite build completed successfully
```

- [ ] **Step 5: Commit**

Run:

```bash
git add .
git commit -m "feat: add meeting script generation flow"
```

## Task 9: End-to-End Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Start the app with real settings**

Run:

```bash
yarn dev
```

Expected:

```text
VITE ready
```

- [ ] **Step 2: Verify Follow-up with a mixed initiative set**

Manual script:

```text
1. Enter one valid initiative key and one invalid key.
2. Click Validate Jira.
3. Run Follow-up.
4. Confirm the invalid key is surfaced but ignored.
5. Confirm all rendered tickets show Jira links and expandable original comments.
6. Confirm the first section is Ask by assignee.
```

- [ ] **Step 3: Verify Meeting Script with a second fresh fetch**

Manual script:

```text
1. Update Jira manually after Follow-up.
2. Switch to Meeting Script.
3. Click Generate Script.
4. Confirm the new output reflects the updated Jira data rather than the stale Follow-up snapshot.
```

- [ ] **Step 4: Record the final usage notes**

Append to `README.md`:

```md
## Usage

1. Start the app with `yarn dev`.
2. Validate Jira connectivity in the browser.
3. Enter initiative keys separated by spaces, commas, or newlines.
4. Run Follow-up and use the assignee prompts to update Jira manually.
5. Run Meeting Script after Jira is updated.
```

- [ ] **Step 5: Commit**

Run:

```bash
git add README.md
git commit -m "docs: add local usage and verification notes"
```
