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
    expect(headings).toEqual(["Ask by assignee", "Status changed in window", "In Progress now"])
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
})
