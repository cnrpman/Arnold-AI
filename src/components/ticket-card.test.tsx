import { fireEvent, render, screen, within } from "@testing-library/react"

import { TicketCard } from "./ticket-card"

describe("TicketCard", () => {
  it("renders a kanban-flavored tree with indentation, comment counts, and timeline metadata", () => {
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
                      changedAt: "2026-03-27T09:15:00+08:00",
                    },
                    updatedAt: "2026-03-27T10:30:00+08:00",
                    jiraUrl: "https://example.atlassian.net/browse/DEFI-1149",
                    comments: [
                      {
                        id: "c1",
                        bodyText: "First note",
                        createdAt: "2026-03-27T09:20:00+08:00",
                      },
                      {
                        id: "c2",
                        bodyText: "Second note",
                        createdAt: "2026-03-27T10:05:00+08:00",
                      },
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
                        updatedAt: "2026-03-27T11:10:00+08:00",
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
    const ticketCard = screen
      .getByText("Get v0.3 SP experiment results")
      .closest("[data-card-key='DEFI-1149']")
    expect(ticketCard).not.toBeNull()
    const ticketScope = within(ticketCard as HTMLElement)

    expect(ticketScope.getByText("Status change")).toBeVisible()
    expect(ticketScope.getByText("Mar 27, 09:15")).toBeVisible()
    expect(ticketScope.getByText("Last comment")).toBeVisible()
    expect(ticketScope.getByText("Mar 27, 10:05")).toBeVisible()
    expect(ticketScope.getByText("Comments")).toBeVisible()
    expect(ticketScope.getByText("2 comments")).toBeVisible()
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
    const subtaskCard = screen.getByText("Draft appendix").closest("[data-card-key='DEFI-1150']")
    expect(epicCard).not.toBeNull()
    expect(ticketCard).not.toBeNull()
    expect(subtaskCard).not.toBeNull()
    expect(epicCard?.contains(ticketCard as Node)).toBe(false)
    expect(ticketCard?.contains(subtaskCard as Node)).toBe(false)
  })

  it("lets parent cards collapse their descendants and shows the hidden count", () => {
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
                    jiraUrl: "https://example.atlassian.net/browse/DEFI-1149",
                    comments: [],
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

    const epicCard = screen
      .getByText("WLFI Agentic Wallet Integration")
      .closest("[data-card-key='DEFI-978']")
    expect(epicCard).not.toBeNull()
    expect(screen.getByText("Get v0.3 SP experiment results")).toBeVisible()

    fireEvent.click(epicCard as HTMLElement)

    expect(screen.queryByText("Get v0.3 SP experiment results")).not.toBeInTheDocument()
    expect(screen.queryByText("Draft appendix")).not.toBeInTheDocument()
    expect(within(epicCard as HTMLElement).getByText("2 hidden")).toBeVisible()

    fireEvent.click(epicCard as HTMLElement)

    expect(screen.getByText("Get v0.3 SP experiment results")).toBeVisible()
    expect(screen.getByText("Draft appendix")).toBeVisible()
  })
})
