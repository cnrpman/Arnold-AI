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
    expect(headings).toEqual(["Ask by assignee", "Done in window", "In Progress now"])
  })
})
