import { render, screen } from "@testing-library/react"

import { FollowUpRunStatusStrip } from "./follow-up-run-status"

describe("FollowUpRunStatusStrip", () => {
  it("shows the running stage and elapsed time", () => {
    render(
      <FollowUpRunStatusStrip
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
    expect(screen.getByText("12s elapsed")).toBeVisible()
  })

  it("shows the failed stage and error message", () => {
    render(
      <FollowUpRunStatusStrip
        runStatus={{
          state: "failed",
          stage: "fetchingComments",
          startedAt: 0,
          finishedAt: 1,
          errorMessage: "Jira request failed (500)",
        }}
      />,
    )

    expect(screen.getByText("Failed")).toBeVisible()
    expect(screen.getByText("Fetching comments")).toBeVisible()
    expect(screen.getByText("Jira request failed (500)")).toBeVisible()
  })
})
