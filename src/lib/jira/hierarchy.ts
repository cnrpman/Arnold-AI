import dayjs from "dayjs"

export function buildEpicsJql(baseJql: string, initiativeKeys: string[]) {
  const quoted = initiativeKeys.map((key) => `"${key}"`).join(",")
  return `${baseJql} AND "Parent Link" in (${quoted}) order by key`
}

export function buildChildrenJql(baseJql: string, epicKeys: string[]) {
  const quoted = epicKeys.map((key) => `"${key}"`).join(",")
  return `${baseJql} AND parentEpic in (${quoted}) order by key`
}

export function buildSubtasksJql(baseJql: string, parentKeys: string[]) {
  const quoted = parentKeys.map((key) => `"${key}"`).join(",")
  return `${baseJql} AND parent in (${quoted}) order by key`
}

export function deriveReviewBuckets(
  issues: Array<{
    key: string
    fields: { status: { id: string; statusCategory: { key: string } } }
    changelog?: { histories?: Array<{ created: string; items: Array<{ field: string; to?: string }> }> }
  }>,
  start: string,
  end: string,
  statusCategoryById: Record<string, string>,
) {
  const doneInWindow = issues.filter((issue) =>
    (issue.changelog?.histories ?? []).some((history) => {
      const changedAt = dayjs(history.created)
      if (changedAt.isBefore(dayjs(start)) || changedAt.isAfter(dayjs(end))) {
        return false
      }

      return history.items.some(
        (item) => item.field === "status" && item.to && statusCategoryById[item.to] === "done",
      )
    }),
  )

  const inProgressNow = issues.filter(
    (issue) => issue.fields.status.statusCategory.key === "indeterminate",
  )

  return { doneInWindow, inProgressNow }
}
