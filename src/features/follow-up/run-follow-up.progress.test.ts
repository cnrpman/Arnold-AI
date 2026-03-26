import { describe, expect, it, vi } from "vitest"

const {
  validateInitiativeKeyMock,
  fetchStatusCategoryByIdMock,
  searchIssuesMock,
  fetchCommentsForIssuesMock,
  requestChatCompletionMock,
  deriveReviewBucketsMock,
} = vi.hoisted(() => ({
  validateInitiativeKeyMock: vi.fn(),
  fetchStatusCategoryByIdMock: vi.fn(),
  searchIssuesMock: vi.fn(),
  fetchCommentsForIssuesMock: vi.fn(),
  requestChatCompletionMock: vi.fn(),
  deriveReviewBucketsMock: vi.fn(),
}))

vi.mock("@/lib/jira/validation", () => ({
  validateInitiativeKey: validateInitiativeKeyMock,
}))

vi.mock("@/lib/jira/statuses", () => ({
  fetchStatusCategoryById: fetchStatusCategoryByIdMock,
}))

vi.mock("@/lib/jira/search", () => ({
  searchIssues: searchIssuesMock,
}))

vi.mock("@/lib/jira/comments", () => ({
  fetchCommentsForIssues: fetchCommentsForIssuesMock,
}))

vi.mock("@/lib/jira/hierarchy", () => ({
  buildChildrenJql: vi.fn(),
  buildEpicsJql: vi.fn(),
  buildSubtasksJql: vi.fn(),
  deriveReviewBuckets: deriveReviewBucketsMock,
}))

vi.mock("@/lib/llm/client", () => ({
  buildChatCompletionBody: vi.fn(),
  requestChatCompletion: requestChatCompletionMock,
}))

vi.mock("@/lib/llm/prompts", () => ({
  buildAssigneePromptRequest: vi.fn(),
}))

import { runFollowUp } from "./run-follow-up"

describe("runFollowUp progress", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it("emits the full ordered progress sequence when all downstream work exists", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "done" })
    searchIssuesMock
      .mockResolvedValueOnce({
        issues: [
          {
            key: "EPIC-1",
            fields: { summary: "Epic", assignee: null, status: { name: "Open" } },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "CHILD-1",
            fields: { summary: "Child", assignee: null, status: { name: "Open" } },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "SUB-1",
            fields: { summary: "Subtask", assignee: null, status: { name: "Open" } },
          },
        ],
      })
    deriveReviewBucketsMock.mockReturnValue({
      doneInWindow: [
        {
          key: "DONE-1",
          fields: {
            summary: "Done",
            assignee: { displayName: "Jun" },
            status: { name: "Done" },
          },
        },
      ],
      inProgressNow: [
        {
          key: "PROG-1",
          fields: {
            summary: "Progress",
            assignee: { displayName: "Jun" },
            status: { name: "In Progress" },
          },
        },
      ],
    })
    fetchCommentsForIssuesMock.mockResolvedValue({
      "DONE-1": [{ id: "c1", bodyText: "comment" }],
      "PROG-1": [{ id: "c2", bodyText: "comment" }],
    })
    requestChatCompletionMock.mockResolvedValue({
      choices: [{ message: { content: "Rewritten prompt" } }],
    })

    const progress: Array<{ state: string; stage: string | null }> = []

    const result = await runFollowUp({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      initiativeKeys: ["INIT-1"],
      start: "2026-01-01T00:00:00.000Z",
      end: "2026-01-02T00:00:00.000Z",
      baseJql: "project = DEMO",
      llmBaseUrl: "https://llm.example.com/v1",
      llmApiKey: "llm-api-key",
      llmModel: "gpt-4.1-mini",
      onProgress: (status) => {
        progress.push({ state: status.state, stage: status.stage })
      },
    })

    expect(progress).toEqual([
      { state: "running", stage: "validatingInitiatives" },
      { state: "running", stage: "loadingStatuses" },
      { state: "running", stage: "searchingEpics" },
      { state: "running", stage: "searchingChildIssues" },
      { state: "running", stage: "searchingSubtasks" },
      { state: "running", stage: "fetchingComments" },
      { state: "running", stage: "draftingAssigneePrompts" },
      { state: "success", stage: "done" },
    ])
    expect(result.stageError).toBeNull()
    expect(result.assignees).toHaveLength(1)
    expect(result.doneInWindow).toHaveLength(1)
    expect(result.inProgressNow).toHaveLength(1)
  })

  it("skips irrelevant downstream stages when no epics are found", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "done" })
    searchIssuesMock.mockResolvedValueOnce({ issues: [] })
    deriveReviewBucketsMock.mockReturnValue({
      doneInWindow: [],
      inProgressNow: [],
    })

    const progress: Array<{ state: string; stage: string | null }> = []

    const result = await runFollowUp({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      initiativeKeys: ["INIT-1"],
      start: "2026-01-01T00:00:00.000Z",
      end: "2026-01-02T00:00:00.000Z",
      baseJql: "project = DEMO",
      llmBaseUrl: "",
      llmApiKey: "",
      llmModel: "",
      onProgress: (status) => {
        progress.push({ state: status.state, stage: status.stage })
      },
    })

    expect(progress).toEqual([
      { state: "running", stage: "validatingInitiatives" },
      { state: "running", stage: "loadingStatuses" },
      { state: "running", stage: "searchingEpics" },
      { state: "success", stage: "done" },
    ])
    expect(fetchCommentsForIssuesMock).not.toHaveBeenCalled()
    expect(requestChatCompletionMock).not.toHaveBeenCalled()
    expect(result).toEqual({
      assignees: [],
      doneInWindow: [],
      inProgressNow: [],
      invalidKeys: [],
      stageError: null,
    })
  })

  it("preserves the last visible stage when epic search fails", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "done" })
    searchIssuesMock.mockRejectedValueOnce(new Error("Jira request failed (500)"))

    const progress: Array<{ state: string; stage: string | null; errorMessage: string | null }> =
      []

    const result = await runFollowUp({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      initiativeKeys: ["INIT-1"],
      start: "2026-01-01T00:00:00.000Z",
      end: "2026-01-02T00:00:00.000Z",
      baseJql: "project = DEMO",
      llmBaseUrl: "",
      llmApiKey: "",
      llmModel: "",
      onProgress: (status) => {
        progress.push({
          state: status.state,
          stage: status.stage,
          errorMessage: status.errorMessage,
        })
      },
    })

    expect(progress).toEqual([
      { state: "running", stage: "validatingInitiatives", errorMessage: null },
      { state: "running", stage: "loadingStatuses", errorMessage: null },
      { state: "running", stage: "searchingEpics", errorMessage: null },
      { state: "failed", stage: "searchingEpics", errorMessage: "Jira request failed (500)" },
    ])
    expect(result).toEqual({
      assignees: [],
      doneInWindow: [],
      inProgressNow: [],
      invalidKeys: [],
      stageError: "Jira request failed (500)",
    })
  })
})
