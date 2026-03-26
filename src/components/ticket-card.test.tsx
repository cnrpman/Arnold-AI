import { render, screen } from "@testing-library/react"

import { TicketCard } from "./ticket-card"

describe("TicketCard", () => {
  it("renders a kanban-flavored tree with indentation and comment counts", () => {
    render(
      <TicketCard
        node={{
          key: "DEFI-1073",
          summary: "Sahara initiative",
          issueType: "Initiative",
          jiraUrl: "https://example.atlassian.net/browse/DEFI-1073",
          children: [
            {
              key: "DEFI-978",
              summary: "WLFI Agentic Wallet Integration",
              issueType: "Epic",
              jiraUrl: "https://example.atlassian.net/browse/DEFI-978",
              children: [
                {
                  key: "DEFI-1149",
                  summary: "Get v0.3 SP experiment results",
                  issueType: "Ticket",
                  jiraUrl: "https://example.atlassian.net/browse/DEFI-1149",
                  issue: {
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
                    comments: [
                      { id: "c1", bodyText: "First note" },
                      { id: "c2", bodyText: "Second note" },
                    ],
                    hierarchyPath: [],
                  },
                  children: [
                    {
                      key: "DEFI-1150",
                      summary: "Draft appendix",
                      issueType: "Sub-task",
                      jiraUrl: "https://example.atlassian.net/browse/DEFI-1150",
                      issue: {
                        key: "DEFI-1150",
                        summary: "Draft appendix",
                        issueType: "Sub-task",
                        assignee: "Aaron Chan",
                        status: "In Progress",
                        jiraUrl: "https://example.atlassian.net/browse/DEFI-1150",
                        comments: [],
                        hierarchyPath: [],
                      },
                      children: [],
                    },
                  ],
                },
              ],
            },
          ],
        }}
      />,
    )

    expect(screen.getByText("In Progress -> Under review")).toBeVisible()
    expect(screen.getByRole("button", { name: "Show comments (2)" })).toBeVisible()
    expect(screen.getByText("DEFI-1073").closest("[data-depth='0']")).not.toBeNull()
    expect(screen.getByText("DEFI-978").closest("[data-depth='1']")).not.toBeNull()
    expect(screen.getByText("DEFI-1149").closest("[data-depth='2']")).not.toBeNull()
    expect(screen.getByText("DEFI-1150").closest("[data-depth='3']")).not.toBeNull()
    expect(screen.getByText("WLFI Agentic Wallet Integration").closest("[data-node-kind='epic']")).not.toBeNull()
    expect(screen.getByText("Draft appendix").closest("[data-node-kind='leaf']")).not.toBeNull()
    expect(screen.getByLabelText("Open DEFI-1073")).toBeVisible()
    expect(screen.getByLabelText("Open DEFI-978")).toBeVisible()
    expect(screen.getByLabelText("Open DEFI-1149")).toBeVisible()
    expect(screen.getByLabelText("Open DEFI-1150")).toBeVisible()
    expect(
      screen
        .getByText("Get v0.3 SP experiment results")
        .closest("[data-title-row='DEFI-1149']")?.querySelector("[aria-label='Open DEFI-1149']"),
    ).not.toBeNull()
    const epicCard = screen.getByText("WLFI Agentic Wallet Integration").closest("[data-card-key='DEFI-978']")
    const ticketCard = screen
      .getByText("Get v0.3 SP experiment results")
      .closest("[data-card-key='DEFI-1149']")
    const subtaskCard = screen.getByText("Draft appendix").closest("[data-card-key='DEFI-1150']")
    expect(epicCard).not.toBeNull()
    expect(ticketCard).not.toBeNull()
    expect(subtaskCard).not.toBeNull()
    expect(epicCard?.contains(ticketCard as Node)).toBe(false)
    expect(ticketCard?.contains(subtaskCard as Node)).toBe(false)
  })
})
