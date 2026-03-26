# Follow-up Situation Awareness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add persistent, stage-aware run feedback to the `Follow-up` tab so the user can tell whether the workflow is idle, running, succeeded, or failed, and which stage is currently executing.

**Architecture:** Introduce a small typed progress model for the `Follow-up` workflow, let `runFollowUp` emit structured progress updates through an optional callback, and have `App.tsx` own a single run-status state object. Render that state through a dedicated status-strip component near the top of the `Follow-up` tab instead of relying on the button label alone.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Testing Library, existing shadcn/ui primitives

---

## File Structure

- Create: `src/features/follow-up/progress.ts` for the follow-up stage union, user-facing labels, and run-status helpers
- Create: `src/components/follow-up-run-status.tsx` for the persistent run-status strip UI
- Create: `src/features/follow-up/progress.test.ts` for progress helper tests
- Create: `src/components/follow-up-run-status.test.tsx` for strip rendering tests
- Modify: `src/features/follow-up/run-follow-up.ts` to accept an optional progress callback and emit stage changes
- Modify: `src/components/follow-up-tab.tsx` to render the status strip and keep the button secondary
- Modify: `src/components/follow-up-tab.test.tsx` to assert strip placement and state rendering
- Modify: `src/App.tsx` to hold run-status state, pass a callback into `runFollowUp`, and update success/failure transitions

### Task 1: Define Follow-up Progress Types

**Files:**
- Create: `src/features/follow-up/progress.ts`
- Create: `src/features/follow-up/progress.test.ts`

- [ ] **Step 1: Write the failing progress helper test**

Create `src/features/follow-up/progress.test.ts`:

```ts
import {
  FOLLOW_UP_STAGE_LABELS,
  createIdleFollowUpRunStatus,
  createRunningFollowUpRunStatus,
} from "./progress"

describe("FOLLOW_UP_STAGE_LABELS", () => {
  it("maps each stage key to a user-facing label", () => {
    expect(FOLLOW_UP_STAGE_LABELS.validatingInitiatives).toBe("Validating initiatives")
    expect(FOLLOW_UP_STAGE_LABELS.fetchingComments).toBe("Fetching comments")
    expect(FOLLOW_UP_STAGE_LABELS.done).toBe("Done")
  })
})

describe("createIdleFollowUpRunStatus", () => {
  it("creates the default idle state", () => {
    expect(createIdleFollowUpRunStatus()).toEqual({
      state: "idle",
      stage: null,
      startedAt: null,
      finishedAt: null,
      errorMessage: null,
    })
  })
})

describe("createRunningFollowUpRunStatus", () => {
  it("captures the active stage and start time", () => {
    expect(
      createRunningFollowUpRunStatus("searchingEpics", 1234),
    ).toEqual({
      state: "running",
      stage: "searchingEpics",
      startedAt: 1234,
      finishedAt: null,
      errorMessage: null,
    })
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/features/follow-up/progress.test.ts
```

Expected:

```text
FAIL Cannot find module './progress'
```

- [ ] **Step 3: Write the minimal progress model**

Create `src/features/follow-up/progress.ts`:

```ts
export type FollowUpStage =
  | "validatingInitiatives"
  | "loadingStatuses"
  | "searchingEpics"
  | "searchingChildIssues"
  | "searchingSubtasks"
  | "fetchingComments"
  | "draftingAssigneePrompts"
  | "done"

export type FollowUpRunState = "idle" | "running" | "success" | "failed"

export type FollowUpRunStatus = {
  state: FollowUpRunState
  stage: FollowUpStage | null
  startedAt: number | null
  finishedAt: number | null
  errorMessage: string | null
}

export const FOLLOW_UP_STAGE_LABELS: Record<FollowUpStage, string> = {
  validatingInitiatives: "Validating initiatives",
  loadingStatuses: "Loading statuses",
  searchingEpics: "Searching epics",
  searchingChildIssues: "Searching child issues",
  searchingSubtasks: "Searching subtasks",
  fetchingComments: "Fetching comments",
  draftingAssigneePrompts: "Drafting assignee prompts",
  done: "Done",
}

export function createIdleFollowUpRunStatus(): FollowUpRunStatus {
  return {
    state: "idle",
    stage: null,
    startedAt: null,
    finishedAt: null,
    errorMessage: null,
  }
}

export function createRunningFollowUpRunStatus(
  stage: FollowUpStage,
  startedAt: number,
): FollowUpRunStatus {
  return {
    state: "running",
    stage,
    startedAt,
    finishedAt: null,
    errorMessage: null,
  }
}
```

- [ ] **Step 4: Re-run the progress helper test**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/features/follow-up/progress.test.ts
```

Expected:

```text
✓ src/features/follow-up/progress.test.ts
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/features/follow-up/progress.ts src/features/follow-up/progress.test.ts
git commit -m "feat: add follow-up progress model"
```

### Task 2: Add A Persistent Run Status Strip

**Files:**
- Create: `src/components/follow-up-run-status.tsx`
- Create: `src/components/follow-up-run-status.test.tsx`
- Modify: `src/components/follow-up-tab.tsx`
- Modify: `src/components/follow-up-tab.test.tsx`

- [ ] **Step 1: Write the failing run-status strip tests**

Create `src/components/follow-up-run-status.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"

import { FollowUpRunStatusStrip } from "./follow-up-run-status"

describe("FollowUpRunStatusStrip", () => {
  it("renders the running state and active stage", () => {
    render(
      <FollowUpRunStatusStrip
        status={{
          state: "running",
          stage: "searchingEpics",
          startedAt: 1_000,
          finishedAt: null,
          errorMessage: null,
        }}
        elapsedLabel="12s"
      />,
    )

    expect(screen.getByText("Running")).toBeInTheDocument()
    expect(screen.getByText("Searching epics")).toBeInTheDocument()
    expect(screen.getByText("12s elapsed")).toBeInTheDocument()
  })

  it("renders the failed state and error message", () => {
    render(
      <FollowUpRunStatusStrip
        status={{
          state: "failed",
          stage: "fetchingComments",
          startedAt: 1_000,
          finishedAt: 2_000,
          errorMessage: "Jira request failed (500)",
        }}
      />,
    )

    expect(screen.getByText("Failed")).toBeInTheDocument()
    expect(screen.getByText("Fetching comments")).toBeInTheDocument()
    expect(screen.getByText("Jira request failed (500)")).toBeInTheDocument()
  })
})
```

Update `src/components/follow-up-tab.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"

import { FollowUpTab } from "./follow-up-tab"

describe("FollowUpTab", () => {
  it("renders the run status strip above the sections", () => {
    render(
      <FollowUpTab
        result={{
          assignees: [],
          doneInWindow: [],
          inProgressNow: [],
          invalidKeys: [],
          stageError: null,
        }}
        runStatus={{
          state: "running",
          stage: "searchingEpics",
          startedAt: 1_000,
          finishedAt: null,
          errorMessage: null,
        }}
        elapsedLabel="12s"
      />,
    )

    expect(screen.getByText("Running")).toBeInTheDocument()
    expect(screen.getByText("Searching epics")).toBeInTheDocument()

    const headings = screen.getAllByRole("heading", { level: 2 }).map((node) => node.textContent)
    expect(headings).toEqual(["Ask by assignee", "Done in window", "In Progress now"])
  })
})
```

- [ ] **Step 2: Run the component tests to verify failure**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/components/follow-up-run-status.test.tsx src/components/follow-up-tab.test.tsx
```

Expected:

```text
FAIL Cannot find module './follow-up-run-status'
FAIL Property 'runStatus' does not exist
```

- [ ] **Step 3: Implement the status strip and tab wiring**

Create `src/components/follow-up-run-status.tsx`:

```tsx
import {
  FOLLOW_UP_STAGE_LABELS,
  type FollowUpRunStatus,
} from "@/features/follow-up/progress"

const STATE_LABELS = {
  idle: "Idle",
  running: "Running",
  success: "Success",
  failed: "Failed",
} as const

export function FollowUpRunStatusStrip({
  status,
  elapsedLabel,
}: {
  status: FollowUpRunStatus
  elapsedLabel?: string
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-medium text-slate-900">{STATE_LABELS[status.state]}</span>
        <span className="text-slate-600">
          {status.stage ? FOLLOW_UP_STAGE_LABELS[status.stage] : "Waiting to run"}
        </span>
        {elapsedLabel ? <span className="text-slate-500">{elapsedLabel} elapsed</span> : null}
      </div>
      {status.errorMessage ? (
        <p className="mt-2 text-sm text-red-700">{status.errorMessage}</p>
      ) : null}
    </div>
  )
}
```

Update `src/components/follow-up-tab.tsx`:

```tsx
import type { FollowUpRunStatus } from "@/features/follow-up/progress"

import { FollowUpRunStatusStrip } from "./follow-up-run-status"
```

And change the props and render path:

```tsx
export function FollowUpTab({
  result,
  loading,
  runStatus,
  elapsedLabel,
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
  runStatus: FollowUpRunStatus
  elapsedLabel?: string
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

      <FollowUpRunStatusStrip status={runStatus} elapsedLabel={elapsedLabel} />
```

- [ ] **Step 4: Re-run the component tests**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/components/follow-up-run-status.test.tsx src/components/follow-up-tab.test.tsx
```

Expected:

```text
✓ src/components/follow-up-run-status.test.tsx
✓ src/components/follow-up-tab.test.tsx
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/components/follow-up-run-status.tsx src/components/follow-up-run-status.test.tsx src/components/follow-up-tab.tsx src/components/follow-up-tab.test.tsx
git commit -m "feat: add follow-up run status strip"
```

### Task 3: Emit Structured Progress From The Workflow

**Files:**
- Modify: `src/features/follow-up/run-follow-up.ts`

- [ ] **Step 1: Write the failing progress-callback test**

Add this test near the bottom of `src/components/follow-up-tab.test.tsx`’s neighbor suite by creating a new file `src/features/follow-up/run-follow-up.progress.test.ts`:

```ts
import { runFollowUp } from "./run-follow-up"

vi.mock("@/lib/jira/validation", () => ({
  validateInitiativeKey: vi.fn(async (_auth, key: string) => ({
    key,
    state: "valid",
    summary: key,
  })),
}))

vi.mock("@/lib/jira/statuses", () => ({
  fetchStatusCategoryById: vi.fn(async () => ({})),
}))

vi.mock("@/lib/jira/search", () => ({
  searchIssues: vi
    .fn()
    .mockResolvedValueOnce({ issues: [] })
    .mockResolvedValueOnce({ issues: [] })
    .mockResolvedValueOnce({ issues: [] }),
}))

vi.mock("@/lib/jira/comments", () => ({
  fetchCommentsForIssues: vi.fn(async () => ({})),
}))

describe("runFollowUp progress", () => {
  it("emits progress stages in order", async () => {
    const updates: string[] = []

    await runFollowUp({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      initiativeKeys: ["ABC-1"],
      start: "2026-03-19T17:00:00+08:00",
      end: "2026-03-26T17:00:00+08:00",
      baseJql: "project = DEMO",
      llmBaseUrl: "",
      llmApiKey: "",
      llmModel: "",
      onProgress(stage) {
        updates.push(stage)
      },
    })

    expect(updates).toEqual([
      "validatingInitiatives",
      "loadingStatuses",
      "searchingEpics",
      "done",
    ])
  })
})
```

- [ ] **Step 2: Run the progress test to verify failure**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/features/follow-up/run-follow-up.progress.test.ts
```

Expected:

```text
FAIL Object literal may only specify known properties, and 'onProgress' does not exist
```

- [ ] **Step 3: Add the progress callback with minimal stage emits**

Update the input type in `src/features/follow-up/run-follow-up.ts`:

```ts
import type { FollowUpStage } from "./progress"
```

Then extend the function input:

```ts
export async function runFollowUp(input: {
  siteUrl: string
  email: string
  apiToken: string
  initiativeKeys: string[]
  start: string
  end: string
  baseJql: string
  llmBaseUrl: string
  llmApiKey: string
  llmModel: string
  onProgress?: (stage: FollowUpStage) => void
}) {
```

Emit progress before each major step:

```ts
input.onProgress?.("validatingInitiatives")
const validated = await Promise.all(...)

input.onProgress?.("loadingStatuses")
const statusCategoryById = await fetchStatusCategoryById(jiraAuth)

input.onProgress?.("searchingEpics")
const epicSearch = await searchIssues<any>({...})
```

Only emit child/subtask/comment/prompt stages when the work actually exists:

```ts
if (epicKeys.length) {
  input.onProgress?.("searchingChildIssues")
}

if (childKeys.length) {
  input.onProgress?.("searchingSubtasks")
}

if (issuesNeedingComments.length) {
  input.onProgress?.("fetchingComments")
}

if (doneInWindow.length || inProgressNow.length) {
  input.onProgress?.("draftingAssigneePrompts")
}

input.onProgress?.("done")
```

- [ ] **Step 4: Re-run the progress test**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/features/follow-up/run-follow-up.progress.test.ts
```

Expected:

```text
✓ src/features/follow-up/run-follow-up.progress.test.ts
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/features/follow-up/run-follow-up.ts src/features/follow-up/run-follow-up.progress.test.ts
git commit -m "feat: emit follow-up progress stages"
```

### Task 4: Own And Render Run Status In App State

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.test.tsx`

- [ ] **Step 1: Write the failing app-state test**

Extend `src/App.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react"

import App from "./App"

describe("App", () => {
  it("renders the idle follow-up status by default", () => {
    render(<App />)

    expect(screen.getByText("Idle")).toBeInTheDocument()
    expect(screen.getByText("Waiting to run")).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the app test to verify failure**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/App.test.tsx
```

Expected:

```text
FAIL Unable to find an element with the text: Idle
```

- [ ] **Step 3: Add app-owned run status state**

Import the new helpers in `src/App.tsx`:

```ts
import {
  createIdleFollowUpRunStatus,
  createRunningFollowUpRunStatus,
  type FollowUpRunStatus,
  type FollowUpStage,
} from "@/features/follow-up/progress"
```

Add local state:

```ts
const [followUpRunStatus, setFollowUpRunStatus] = useState<FollowUpRunStatus>(
  createIdleFollowUpRunStatus(),
)
const [followUpNow, setFollowUpNow] = useState(() => Date.now())
```

Add a tiny elapsed formatter near the component:

```ts
function formatElapsed(startedAt: number | null, finishedAt: number | null) {
  if (!startedAt) return ""
  const end = finishedAt ?? Date.now()
  const seconds = Math.max(Math.round((end - startedAt) / 1000), 0)
  return `${seconds}s`
}
```

Add a lightweight ticking clock so the elapsed label updates during long runs:

```ts
useEffect(() => {
  if (followUpRunStatus.state !== "running") {
    return
  }

  const timer = window.setInterval(() => {
    setFollowUpNow(Date.now())
  }, 1000)

  return () => window.clearInterval(timer)
}, [followUpRunStatus.state])
```

At the start of `handleRunFollowUp`:

```ts
const startedAt = Date.now()
setFollowUpRunStatus(createRunningFollowUpRunStatus("validatingInitiatives", startedAt))
```

Pass the callback into `runFollowUp`:

```ts
onProgress(stage: FollowUpStage) {
  setFollowUpRunStatus((current) => ({
    ...current,
    state: "running",
    stage,
    startedAt: current.startedAt ?? startedAt,
    errorMessage: null,
  }))
},
```

After `setFollowUpResult(result)`, handle the existing `stageError` branch before marking success, because `runFollowUp` currently returns failure information instead of always throwing:

```ts
if (result.stageError) {
  setFollowUpRunStatus((current) => ({
    state: "failed",
    stage: current.stage,
    startedAt: current.startedAt ?? startedAt,
    finishedAt: Date.now(),
    errorMessage: result.stageError,
  }))

  return result
}
```

On success:

```ts
setFollowUpRunStatus({
  state: "success",
  stage: "done",
  startedAt,
  finishedAt: Date.now(),
  errorMessage: null,
})
```

On failure:

```ts
setFollowUpRunStatus((current) => ({
  state: "failed",
  stage: current.stage,
  startedAt: current.startedAt ?? startedAt,
  finishedAt: Date.now(),
  errorMessage: fallback.stageError,
}))
```

Pass the status into `FollowUpTab`:

```tsx
<FollowUpTab
  result={followUpResult}
  loading={followUpLoading}
  runStatus={followUpRunStatus}
  elapsedLabel={formatElapsed(
    followUpRunStatus.startedAt,
    followUpRunStatus.finishedAt ?? followUpNow,
  )}
  onRun={() => {
    void handleRunFollowUp()
  }}
/>
```

- [ ] **Step 4: Re-run the app test**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run src/App.test.tsx
```

Expected:

```text
✓ src/App.test.tsx
```

- [ ] **Step 5: Commit**

Run:

```bash
git add src/App.tsx src/App.test.tsx
git commit -m "feat: track follow-up run status in app state"
```

### Task 5: Full Verification

**Files:**
- No additional files

- [ ] **Step 1: Run the focused test set**

Run:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn vitest run \
  src/features/follow-up/progress.test.ts \
  src/components/follow-up-run-status.test.tsx \
  src/features/follow-up/run-follow-up.progress.test.ts \
  src/components/follow-up-tab.test.tsx \
  src/App.test.tsx
```

Expected:

```text
5 files passed
```

- [ ] **Step 2: Run the full suite and build checks**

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
Production build passes
```

- [ ] **Step 3: Manual UX check**

Run the app:

```bash
source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && yarn dev
```

Verify:

- before running, `Follow-up` shows `Idle` and `Waiting to run`
- while loading, the strip shows the active stage and elapsed time
- on success, the strip ends on `Success` and `Done`
- on failure, the strip stays visible and preserves the last stage plus the error text
