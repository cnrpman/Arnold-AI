import { render, screen } from "@testing-library/react"

import { AssigneePromptCard } from "./assignee-prompt-card"

describe("AssigneePromptCard", () => {
  it("shows only the copyable follow-up text without duplicating the ticket tree", () => {
    const { container } = render(
      <AssigneePromptCard
        name="Aaron Chan"
        prompt={`Aaron Chan，麻烦你在会前确认一下这些 ticket 的最新状态：
- [Initiative] DEFI-1073: Sahara initiative
  - [Epic] DEFI-978: WLFI Agentic Wallet Integration
    - [Ticket] DEFI-1149: Get v0.3 SP experiment results [In Progress -> Under review]`}
        tickets={[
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
            comments: [{ id: "c1", bodyText: "Latest update" }],
            hierarchyPath: [
              {
                key: "DEFI-1073",
                summary: "Sahara initiative",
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
        ]}
      />,
    )

    expect(
      screen.getByText((content) => content.includes("可直接复制去跟进责任人。")),
    ).toBeVisible()
    expect(
      screen.getByText((content) =>
        content.includes("Aaron Chan，麻烦你在会前确认一下这些 ticket 的最新状态："),
      ),
    ).toBeVisible()
    expect(container.querySelector("[data-depth]")).toBeNull()
  })
})
