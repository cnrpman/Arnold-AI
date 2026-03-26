import { describe, expect, it, vi } from "vitest"

const {
  validateInitiativeKeyMock,
  fetchStatusCategoryByIdMock,
  searchIssuesMock,
  fetchCommentsForIssuesMock,
  requestChatCompletionMock,
  deriveReviewBucketsMock,
  buildEpicsJqlMock,
  buildChildrenJqlMock,
  buildSubtasksJqlMock,
} = vi.hoisted(() => ({
  validateInitiativeKeyMock: vi.fn(),
  fetchStatusCategoryByIdMock: vi.fn(),
  searchIssuesMock: vi.fn(),
  fetchCommentsForIssuesMock: vi.fn(),
  requestChatCompletionMock: vi.fn(),
  deriveReviewBucketsMock: vi.fn(),
  buildEpicsJqlMock: vi.fn(),
  buildChildrenJqlMock: vi.fn(),
  buildSubtasksJqlMock: vi.fn(),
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
  buildChildrenJql: buildChildrenJqlMock,
  buildEpicsJql: buildEpicsJqlMock,
  buildSubtasksJql: buildSubtasksJqlMock,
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
  let infoSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    vi.resetAllMocks()
    infoSpy = vi.spyOn(console, "info").mockImplementation(() => {})
    buildEpicsJqlMock.mockImplementation(
      (baseJql: string, keys: string[]) =>
        `${baseJql} AND "Parent Link" in (${keys.map((key) => `"${key}"`).join(",")}) order by key`,
    )
    buildChildrenJqlMock.mockImplementation(
      (baseJql: string, keys: string[]) =>
        `${baseJql} AND parentEpic in (${keys.map((key) => `"${key}"`).join(",")}) order by key`,
    )
    buildSubtasksJqlMock.mockImplementation(
      (baseJql: string, keys: string[]) =>
        `${baseJql} AND parent in (${keys.map((key) => `"${key}"`).join(",")}) order by key`,
    )
  })

  afterEach(() => {
    infoSpy.mockRestore()
  })

  it("emits the full ordered progress sequence when all downstream work exists", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "done" })
    searchIssuesMock
      .mockResolvedValueOnce({
        issues: [
          {
            key: "EPIC-1",
            fields: {
              summary: "Epic",
              assignee: null,
              status: { name: "Open", statusCategory: { key: "new" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "CHILD-1",
            fields: {
              summary: "Child",
              assignee: null,
              status: { name: "Open", statusCategory: { key: "new" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "SUB-1",
            fields: {
              summary: "Subtask",
              assignee: null,
              status: { name: "Open", statusCategory: { key: "new" } },
            },
          },
        ],
      })
    deriveReviewBucketsMock.mockReturnValue({
      changedInWindow: [
        {
          key: "DONE-1",
          fields: {
            summary: "Done",
            assignee: { displayName: "Jun" },
            status: { name: "Done" },
          },
          latestStatusChange: {
            fromStatus: "Under Review",
            toStatus: "Done",
            changedAt: "2026-01-01T00:00:00.000Z",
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
      { state: "running", stage: "searchingChildIssues" },
      { state: "running", stage: "searchingSubtasks" },
      { state: "running", stage: "fetchingComments" },
      { state: "running", stage: "draftingAssigneePrompts" },
      { state: "success", stage: "done" },
    ])
    expect(result.stageError).toBeNull()
    expect(result.assignees).toHaveLength(1)
    expect(result.changedInWindow).toHaveLength(1)
    expect(result.inProgressNow).toHaveLength(1)
    expect(result.assignees[0]?.prompt).toContain("[Under Review -> Done]")
  })

  it("skips irrelevant downstream stages when no epics are found", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "done" })
    searchIssuesMock.mockResolvedValueOnce({ issues: [] })
    deriveReviewBucketsMock.mockReturnValue({
      changedInWindow: [],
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
      changedInWindow: [],
      inProgressNow: [],
      invalidKeys: [],
      stageError: null,
    })
  })

  it("logs the generated JQL and empty bucket counts when nothing matched", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "done" })
    searchIssuesMock.mockResolvedValueOnce({ issues: [] })
    deriveReviewBucketsMock.mockReturnValue({
      changedInWindow: [],
      inProgressNow: [],
    })

    await runFollowUp({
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
    })

    expect(infoSpy).toHaveBeenCalledWith(
      "[follow-up]",
      expect.objectContaining({
        event: "search",
        step: "epics",
        jql: expect.stringContaining('project = DEMO AND "Parent Link" in ("INIT-1")'),
      }),
    )
    expect(infoSpy).toHaveBeenCalledWith(
      "[follow-up]",
      expect.objectContaining({
        event: "bucket-summary",
        descendantsCount: 0,
        changedInWindowCount: 0,
        inProgressNowCount: 0,
      }),
    )
    expect(infoSpy).toHaveBeenCalledWith(
      "[follow-up]",
      expect.objectContaining({
        event: "empty-result",
        baseJql: "project = DEMO",
        validKeys: ["INIT-1"],
      }),
    )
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
      changedInWindow: [],
      inProgressNow: [],
      invalidKeys: [],
      stageError: "Jira request failed (500)",
    })
  })

  it("deduplicates tickets by issue key before building follow-up output", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "indeterminate" })
    searchIssuesMock
      .mockResolvedValueOnce({
        issues: [
          {
            key: "DUP-1",
            fields: {
              summary: "Duplicate ticket",
              assignee: { displayName: "Aaron Chan" },
              status: { id: "1", name: "In Progress", statusCategory: { key: "indeterminate" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "DUP-1",
            fields: {
              summary: "Duplicate ticket",
              assignee: { displayName: "Aaron Chan" },
              status: { id: "1", name: "In Progress", statusCategory: { key: "indeterminate" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({ issues: [] })
    deriveReviewBucketsMock.mockImplementation((issues: Array<{ key: string }>) => ({
      changedInWindow: [],
      inProgressNow: issues,
    }))
    fetchCommentsForIssuesMock.mockResolvedValue({
      "DUP-1": [],
    })

    const result = await runFollowUp({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      initiativeKeys: ["INIT-1"],
      start: "2026-01-01T00:00:00.000Z",
      end: "2026-01-02T00:00:00.000Z",
      baseJql: "",
      llmBaseUrl: "",
      llmApiKey: "",
      llmModel: "",
    })

    expect(result.inProgressNow).toHaveLength(1)
    expect(result.inProgressNow[0]?.key).toBe("DUP-1")
    expect(result.assignees).toHaveLength(1)
    expect(result.assignees[0]?.prompt.match(/DUP-1/g)).toHaveLength(1)
  })

  it("does not rewrite assignee prompts through the LLM even when config is present", async () => {
    validateInitiativeKeyMock.mockResolvedValue({ key: "INIT-1", state: "valid", summary: "" })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "indeterminate" })
    searchIssuesMock
      .mockResolvedValueOnce({
        issues: [
          {
            key: "EPIC-1",
            fields: {
              summary: "Epic",
              assignee: null,
              status: { name: "Open", statusCategory: { key: "new" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "CHILD-1",
            fields: {
              summary: "Child",
              assignee: { displayName: "Aaron Chan" },
              status: { name: "In Progress", statusCategory: { key: "indeterminate" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({ issues: [] })
    deriveReviewBucketsMock.mockReturnValue({
      changedInWindow: [],
      inProgressNow: [
        {
          key: "CHILD-1",
          fields: {
            summary: "Child",
            assignee: { displayName: "Aaron Chan" },
            status: { name: "In Progress" },
          },
        },
      ],
    })
    fetchCommentsForIssuesMock.mockResolvedValue({
      "CHILD-1": [],
    })
    requestChatCompletionMock.mockResolvedValue({
      choices: [{ message: { content: "rewritten" } }],
    })

    const result = await runFollowUp({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      initiativeKeys: ["INIT-1"],
      start: "2026-01-01T00:00:00.000Z",
      end: "2026-01-02T00:00:00.000Z",
      baseJql: "",
      llmBaseUrl: "https://llm.example.com",
      llmApiKey: "llm-api-key",
      llmModel: "gpt-test",
    })

    expect(requestChatCompletionMock).not.toHaveBeenCalled()
    expect(result.assignees[0]?.prompt).toBe(
      "Aaron Chan，麻烦你在会前确认一下这些 ticket 的最新状态：\n- [Ticket] CHILD-1: Child [In Progress]",
    )
  })

  it("builds hierarchy paths and tree-shaped assignee prompts from initiative to sub-task", async () => {
    validateInitiativeKeyMock.mockResolvedValue({
      key: "INIT-1",
      state: "valid",
      summary: "Initiative root",
    })
    fetchStatusCategoryByIdMock.mockResolvedValue({ "1": "indeterminate" })
    searchIssuesMock
      .mockResolvedValueOnce({
        issues: [
          {
            key: "EPIC-1",
            fields: {
              summary: "Epic root",
              assignee: null,
              status: { name: "Open", statusCategory: { key: "new" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "TASK-1",
            fields: {
              summary: "Child task",
              assignee: { displayName: "Aaron Chan" },
              status: { name: "Under review", statusCategory: { key: "indeterminate" } },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        issues: [
          {
            key: "SUB-1",
            fields: {
              summary: "Sub task",
              assignee: { displayName: "Aaron Chan" },
              status: { name: "In Progress", statusCategory: { key: "indeterminate" } },
            },
          },
        ],
      })
    deriveReviewBucketsMock.mockImplementation((issues: Array<any>) => ({
      changedInWindow: issues
        .filter((issue) => issue.key === "TASK-1")
        .map((issue) => ({
          ...issue,
          latestStatusChange: {
            fromStatus: "In Progress",
            toStatus: "Under review",
            changedAt: "2026-01-01T00:00:00.000Z",
          },
        })),
      inProgressNow: [],
    }))
    fetchCommentsForIssuesMock.mockResolvedValue({
      "TASK-1": [],
    })

    const result = await runFollowUp({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      initiativeKeys: ["INIT-1"],
      start: "2026-01-01T00:00:00.000Z",
      end: "2026-01-02T00:00:00.000Z",
      baseJql: "",
      llmBaseUrl: "",
      llmApiKey: "",
      llmModel: "",
    })

    expect(result.changedInWindow[0]?.hierarchyPath).toEqual([
      {
        key: "INIT-1",
        summary: "Initiative root",
        issueType: "Initiative",
        jiraUrl: "https://example.atlassian.net/browse/INIT-1",
      },
      {
        key: "EPIC-1",
        summary: "Epic root",
        issueType: "Epic",
        jiraUrl: "https://example.atlassian.net/browse/EPIC-1",
      },
      {
        key: "TASK-1",
        summary: "Child task",
        issueType: "Ticket",
        jiraUrl: "https://example.atlassian.net/browse/TASK-1",
      },
    ])
    expect(result.assignees[0]?.prompt).toContain("- [Initiative] INIT-1: Initiative root")
    expect(result.assignees[0]?.prompt).toContain("  - [Epic] EPIC-1: Epic root")
    expect(result.assignees[0]?.prompt).toContain(
      "    - [Ticket] TASK-1: Child task [In Progress -> Under review]",
    )
  })
})
