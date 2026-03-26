import React from "react"

import { act, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { vi } from "vitest"

const { runFollowUpMock } = vi.hoisted(() => ({
  runFollowUpMock: vi.fn(),
}))

vi.mock("@/features/follow-up/run-follow-up", () => ({
  runFollowUp: runFollowUpMock,
}))

import App from "./App"

const STORED_CONFIG = {
  jiraSiteUrl: "https://example.atlassian.net",
  jiraEmail: "jun@example.com",
  jiraApiToken: "jira-api-token",
  initiativeKeys: ["INIT-1"],
  start: "2026-03-19T17:00:00+08:00",
  end: "2026-03-26T17:00:00+08:00",
  llmBaseUrl: "",
  llmModel: "",
  llmApiKey: "",
  scriptLength: "normal",
  scriptTone: "plain",
} as const

function createDeferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })

  return { promise, resolve }
}

describe("App", () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.localStorage.setItem("sahara-weekly-review/config", JSON.stringify(STORED_CONFIG))
    runFollowUpMock.mockReset()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("renders the weekly review shell", () => {
    runFollowUpMock.mockResolvedValue({
      assignees: [],
      changedInWindow: [],
      inProgressNow: [],
      invalidKeys: [],
      stageError: null,
    })

    render(<App />)

    expect(screen.getByText("Sahara Weekly Review")).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "Follow-up" })).toBeInTheDocument()
    expect(
      screen.getByRole("tab", { name: "Meeting Script" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Idle")).toBeInTheDocument()
    expect(screen.getByText("Waiting to run")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Atlassian account email")).toBeInTheDocument()
    expect(screen.getByPlaceholderText("Jira API token")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Validate Jira" })).toBeInTheDocument()
  })

  it("uses a fresh 14-day default window on load instead of persisted start and end", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-04-02T10:00:00+08:00"))

    runFollowUpMock.mockResolvedValue({
      assignees: [],
      changedInWindow: [],
      inProgressNow: [],
      invalidKeys: [],
      stageError: null,
    })

    render(<App />)

    expect(screen.getByDisplayValue("2026-03-19T17:00")).toBeInTheDocument()
    expect(screen.getByDisplayValue("2026-04-02T17:00")).toBeInTheDocument()
  })

  it("updates the follow-up status strip while a run is in flight and after success", async () => {
    const user = userEvent.setup()
    const deferred = createDeferred<{
      assignees: []
      changedInWindow: []
      inProgressNow: []
      invalidKeys: []
      stageError: null
    }>()

    runFollowUpMock.mockImplementation(async (input: { onProgress?: (status: unknown) => void }) => {
      input.onProgress?.({
        state: "running",
        stage: "validatingInitiatives",
        startedAt: 1_000,
        finishedAt: null,
        errorMessage: null,
      })
      input.onProgress?.({
        state: "running",
        stage: "loadingStatuses",
        startedAt: 1_000,
        finishedAt: null,
        errorMessage: null,
      })

      return deferred.promise
    })

    render(<App />)

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Run Follow-up" }))
    })

    expect(screen.getByText("Running")).toBeInTheDocument()
    expect(screen.getByText("Loading statuses")).toBeInTheDocument()

    await act(async () => {
      deferred.resolve({
        assignees: [],
        changedInWindow: [],
        inProgressNow: [],
        invalidKeys: [],
        stageError: null,
      })
      await deferred.promise
    })

    await waitFor(() => {
      expect(screen.getByText("Success")).toBeInTheDocument()
    })
    expect(screen.getByText("Done")).toBeInTheDocument()
  })

  it("shows the elapsed label while a run is in flight", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-03-26T09:00:00.000Z"))

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    const deferred = createDeferred<{
      assignees: []
      changedInWindow: []
      inProgressNow: []
      invalidKeys: []
      stageError: null
    }>()

    runFollowUpMock.mockImplementation(async (input: {
      onProgress?: (status: unknown) => void
    }) => {
      input.onProgress?.({
        state: "running",
        stage: "searchingEpics",
        startedAt: Date.now() - 1000,
        finishedAt: null,
        errorMessage: null,
      })

      return deferred.promise
    })

    render(<App />)

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Run Follow-up" }))
    })

    expect(screen.getByText("Running")).toBeInTheDocument()
    expect(screen.getByText("Searching epics")).toBeInTheDocument()
    expect(screen.getByText("1s elapsed")).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })

    expect(screen.getByText("2s elapsed")).toBeInTheDocument()

    await act(async () => {
      deferred.resolve({
        assignees: [],
        changedInWindow: [],
        inProgressNow: [],
        invalidKeys: [],
        stageError: null,
      })
      await deferred.promise
    })
  })

  it("preserves the last visible stage and error text when a run fails", async () => {
    const user = userEvent.setup()

    runFollowUpMock.mockImplementation(async (input: {
      onProgress?: (status: unknown) => void
    }) => {
      input.onProgress?.({
        state: "running",
        stage: "searchingEpics",
        startedAt: Date.now(),
        finishedAt: null,
        errorMessage: null,
      })

      return {
        assignees: [],
        changedInWindow: [],
        inProgressNow: [],
        invalidKeys: [],
        stageError: "Jira request failed (500)",
      }
    })

    render(<App />)

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Run Follow-up" }))
    })

    await waitFor(() => {
      expect(screen.getByText("Failed")).toBeInTheDocument()
    })
    expect(screen.getByText("Searching epics")).toBeInTheDocument()
    expect(screen.getByText("Jira request failed (500)", { selector: "p" })).toBeInTheDocument()
  })

  it("preserves the last visible stage and error text when a run throws", async () => {
    const user = userEvent.setup()

    runFollowUpMock.mockImplementation(async (input: {
      onProgress?: (status: unknown) => void
    }) => {
      input.onProgress?.({
        state: "running",
        stage: "searchingEpics",
        startedAt: Date.now(),
        finishedAt: null,
        errorMessage: null,
      })

      throw new Error("Jira request failed (500)")
    })

    render(<App />)

    await act(async () => {
      await user.click(screen.getByRole("button", { name: "Run Follow-up" }))
    })

    await waitFor(() => {
      expect(screen.getByText("Failed")).toBeInTheDocument()
    })
    expect(screen.getByText("Searching epics")).toBeInTheDocument()
    expect(screen.getByText("Jira request failed (500)", { selector: "p" })).toBeInTheDocument()
  })
})
