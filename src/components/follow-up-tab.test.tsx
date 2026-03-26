import { render, screen } from "@testing-library/react"

import { FollowUpTab } from "./follow-up-tab"

describe("FollowUpTab", () => {
  it("renders sections in the required order", () => {
    render(
      <FollowUpTab
        result={{
          assignees: [],
          changedInWindow: [],
          inProgressNow: [],
          invalidKeys: [],
          stageError: null,
        }}
        runStatus={{
          state: "running",
          stage: "searchingEpics",
          startedAt: 0,
          finishedAt: null,
          errorMessage: null,
        }}
        elapsedLabel="12s"
      />,
    )

    expect(screen.getByText("Running")).toBeVisible()
    expect(screen.getByText("Searching epics")).toBeVisible()

    const headings = screen.getAllByRole("heading", { level: 2 }).map((node) => node.textContent)
    expect(headings).toEqual(["Ask by assignee", "Work items"])
  })

  it("shows an empty result hint when no tickets matched the current scope", () => {
    render(
      <FollowUpTab
        result={{
          assignees: [],
          changedInWindow: [],
          inProgressNow: [],
          invalidKeys: [],
          stageError: null,
        }}
        runStatus={{
          state: "success",
          stage: "done",
          startedAt: 0,
          finishedAt: 1,
          errorMessage: null,
        }}
      />,
    )

    expect(
      screen.getByText(
        "No tickets matched the current board scope, hierarchy query, and time window. Check the browser console logs for the exact JQL and counts.",
      ),
    ).toBeVisible()
  })

  it("merges changed and in-progress tickets into one tree-ordered section with source tags", () => {
    render(
      <FollowUpTab
        result={{
          assignees: [],
          changedInWindow: [
            {
              key: "DEFI-1149",
              summary: "Get v0.3 SP experiment results",
              issueType: "Ticket",
              assignee: "Aaron Chan",
              status: "Under review",
              statusChange: {
                fromStatus: "In Progress",
                toStatus: "Under review",
                changedAt: "2026-03-27T00:00:00.000Z",
              },
              jiraUrl: "https://example.atlassian.net/browse/DEFI-1149",
              comments: [],
              hierarchyPath: [
                {
                  key: "DEFI-1073",
                  summary: "High Level MLE Engineering",
                  issueType: "Initiative",
                  jiraUrl: "https://example.atlassian.net/browse/DEFI-1073",
                },
                {
                  key: "DEFI-978",
                  summary: "WLFI Agentic Wallet Integration",
                  issueType: "Epic",
                  jiraUrl: "https://example.atlassian.net/browse/DEFI-978",
                },
                {
                  key: "DEFI-1149",
                  summary: "Get v0.3 SP experiment results",
                  issueType: "Ticket",
                  jiraUrl: "https://example.atlassian.net/browse/DEFI-1149",
                },
              ],
            },
          ],
          inProgressNow: [
            {
              key: "DEFI-1149",
              summary: "Get v0.3 SP experiment results",
              issueType: "Ticket",
              assignee: "Aaron Chan",
              status: "Under review",
              jiraUrl: "https://example.atlassian.net/browse/DEFI-1149",
              comments: [],
              hierarchyPath: [
                {
                  key: "DEFI-1073",
                  summary: "High Level MLE Engineering",
                  issueType: "Initiative",
                  jiraUrl: "https://example.atlassian.net/browse/DEFI-1073",
                },
                {
                  key: "DEFI-978",
                  summary: "WLFI Agentic Wallet Integration",
                  issueType: "Epic",
                  jiraUrl: "https://example.atlassian.net/browse/DEFI-978",
                },
                {
                  key: "DEFI-1149",
                  summary: "Get v0.3 SP experiment results",
                  issueType: "Ticket",
                  jiraUrl: "https://example.atlassian.net/browse/DEFI-1149",
                },
              ],
            },
          ],
          invalidKeys: [],
          stageError: null,
        }}
        runStatus={{
          state: "success",
          stage: "done",
          startedAt: 0,
          finishedAt: 1,
          errorMessage: null,
        }}
      />,
    )

    expect(screen.getByRole("heading", { name: "Work items" })).toBeVisible()
    expect(screen.getAllByText("Get v0.3 SP experiment results")).toHaveLength(1)
    expect(screen.getByText("Changed + In Progress")).toBeVisible()
  })
})
