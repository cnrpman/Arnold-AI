import {
  buildChildrenJql,
  buildEpicsJql,
  buildSubtasksJql,
  deriveReviewBuckets,
} from "./hierarchy"

describe("buildEpicsJql", () => {
  it("scopes epic lookup by base JQL and parent link", () => {
    expect(buildEpicsJql("project = SAHARA", ["INIT-1", "INIT-2"])).toBe(
      'project = SAHARA AND "Parent Link" in ("INIT-1","INIT-2") order by key',
    )
  })

  it("allows epic lookup without a base JQL filter", () => {
    expect(buildEpicsJql("", ["INIT-1", "INIT-2"])).toBe(
      '"Parent Link" in ("INIT-1","INIT-2") order by key',
    )
  })
})

describe("buildChildrenJql", () => {
  it("scopes child lookup by base JQL and parentEpic", () => {
    expect(buildChildrenJql("project = SAHARA", ["EPIC-1"])).toBe(
      'project = SAHARA AND parentEpic in ("EPIC-1") order by key',
    )
  })

  it("allows child lookup without a base JQL filter", () => {
    expect(buildChildrenJql("", ["EPIC-1"])).toBe('parentEpic in ("EPIC-1") order by key')
  })
})

describe("buildSubtasksJql", () => {
  it("scopes sub-task lookup by base JQL and parent issue", () => {
    expect(buildSubtasksJql("project = SAHARA", ["ABC-1", "ABC-2"])).toBe(
      'project = SAHARA AND parent in ("ABC-1","ABC-2") order by key',
    )
  })

  it("allows sub-task lookup without a base JQL filter", () => {
    expect(buildSubtasksJql("", ["ABC-1", "ABC-2"])).toBe(
      'parent in ("ABC-1","ABC-2") order by key',
    )
  })
})

describe("deriveReviewBuckets", () => {
  it("groups changed-in-window and in-progress issues with the latest status transition", () => {
    const result = deriveReviewBuckets(
      [
        {
          key: "ABC-1",
          fields: { status: { id: "11", statusCategory: { key: "done" }, name: "Done" } },
          changelog: {
            histories: [
              {
                created: "2026-03-21T10:00:00.000+0800",
                items: [
                  {
                    field: "status",
                    from: "10",
                    fromString: "Under Review",
                    to: "11",
                    toString: "Done",
                  },
                ],
              },
            ],
          },
        },
        {
          key: "ABC-1",
          fields: { status: { id: "11", statusCategory: { key: "done" }, name: "Done" } },
          changelog: { histories: [] },
        },
        {
          key: "ABC-2",
          fields: { status: { id: "22", statusCategory: { key: "indeterminate" }, name: "In Progress" } },
          changelog: { histories: [] },
        },
      ] as never,
      "2026-03-19T17:00:00+08:00",
      "2026-03-26T17:00:00+08:00",
      { "11": "done", "22": "indeterminate" },
    )

    expect(result.changedInWindow.map((issue) => issue.key)).toEqual(["ABC-1"])
    expect(result.changedInWindow[0]?.latestStatusChange).toEqual({
      fromStatus: "Under Review",
      toStatus: "Done",
      changedAt: "2026-03-21T10:00:00.000+0800",
    })
    expect(result.inProgressNow.map((issue) => issue.key)).toEqual(["ABC-2"])
  })
})
