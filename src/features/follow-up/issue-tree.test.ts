import { buildAssigneeTreePrompt, buildIssueForest, formatFollowUpIssueStatus } from "./issue-tree"

describe("formatFollowUpIssueStatus", () => {
  it("prefers the status transition when present", () => {
    expect(
      formatFollowUpIssueStatus({
        status: "Under review",
        statusChange: {
          fromStatus: "In Progress",
          toStatus: "Under review",
          changedAt: "2026-03-27T00:00:00.000Z",
        },
      }),
    ).toBe("In Progress -> Under review")
  })
})

describe("buildIssueForest", () => {
  it("builds a nested tree from full hierarchy paths", () => {
    const forest = buildIssueForest([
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
      {
        key: "DEFI-1150",
        summary: "Draft appendix",
        issueType: "Sub-task",
        assignee: "Aaron Chan",
        status: "In Progress",
        jiraUrl: "https://example.atlassian.net/browse/DEFI-1150",
        comments: [],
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
          {
            key: "DEFI-1150",
            summary: "Draft appendix",
            issueType: "Sub-task",
            jiraUrl: "https://example.atlassian.net/browse/DEFI-1150",
          },
        ],
      },
    ])

    expect(forest).toHaveLength(1)
    expect(forest[0]?.key).toBe("DEFI-1073")
    expect(forest[0]?.children[0]?.key).toBe("DEFI-978")
    expect(forest[0]?.children[0]?.children[0]?.key).toBe("DEFI-1149")
    expect(forest[0]?.children[0]?.children[0]?.children[0]?.key).toBe("DEFI-1150")
  })
})

describe("buildAssigneeTreePrompt", () => {
  it("renders a tree-shaped prompt with ancestor context", () => {
    const prompt = buildAssigneeTreePrompt("Aaron Chan", [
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
    ])

    expect(prompt).toContain("Aaron Chan，麻烦你在会前确认一下这些 ticket 的最新状态：")
    expect(prompt).toContain("- [Initiative] DEFI-1073: Sahara initiative")
    expect(prompt).toContain("  - [Epic] DEFI-978: WLFI Agentic Wallet Integration")
    expect(prompt).toContain(
      "    - [Ticket] DEFI-1149: Get v0.3 SP experiment results [In Progress -> Under review]",
    )
  })
})
