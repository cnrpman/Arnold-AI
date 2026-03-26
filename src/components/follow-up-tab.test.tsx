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
