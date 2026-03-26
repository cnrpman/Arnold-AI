import dayjs from "dayjs"

type StatusChangeHistoryItem = {
  field: string
  from?: string
  fromString?: string
  to?: string
  toString?: string
}

type StatusChangeHistory = {
  created: string
  items: StatusChangeHistoryItem[]
}

type ReviewIssue = {
  key: string
  fields: { status: { id: string; name?: string; statusCategory: { key: string } } }
  changelog?: { histories?: StatusChangeHistory[] }
}

export type LatestStatusChange = {
  fromStatus: string
  toStatus: string
  changedAt: string
}

function findLatestStatusChangeInWindow(
  issue: ReviewIssue,
  start: string,
  end: string,
): LatestStatusChange | null {
  let latest: LatestStatusChange | null = null

  for (const history of issue.changelog?.histories ?? []) {
    const changedAt = dayjs(history.created)
    if (changedAt.isBefore(dayjs(start)) || changedAt.isAfter(dayjs(end))) {
      continue
    }

    for (const item of history.items) {
      if (item.field !== "status") {
        continue
      }

      const candidate = {
        fromStatus: item.fromString ?? "Unknown",
        toStatus: item.toString ?? issue.fields.status.name ?? "Unknown",
        changedAt: history.created,
      }

      if (latest === null || dayjs(candidate.changedAt).isAfter(dayjs(latest.changedAt))) {
        latest = candidate
      }
    }
  }

  return latest
}

function appendScope(baseJql: string, clause: string) {
  return baseJql.trim() ? `${baseJql} AND ${clause}` : clause
}

export function buildEpicsJql(baseJql: string, initiativeKeys: string[]) {
  const quoted = initiativeKeys.map((key) => `"${key}"`).join(",")
  return `${appendScope(baseJql, `"Parent Link" in (${quoted})`)} order by key`
}

export function buildChildrenJql(baseJql: string, epicKeys: string[]) {
  const quoted = epicKeys.map((key) => `"${key}"`).join(",")
  return `${appendScope(baseJql, `parentEpic in (${quoted})`)} order by key`
}

export function buildSubtasksJql(baseJql: string, parentKeys: string[]) {
  const quoted = parentKeys.map((key) => `"${key}"`).join(",")
  return `${appendScope(baseJql, `parent in (${quoted})`)} order by key`
}

export function deriveReviewBuckets<T extends ReviewIssue>(
  issues: T[],
  start: string,
  end: string,
  statusCategoryById: Record<string, string>,
) {
  void statusCategoryById

  const changedInWindow = issues.flatMap((issue) => {
    const latestStatusChange = findLatestStatusChangeInWindow(issue, start, end)
    return latestStatusChange ? [{ ...issue, latestStatusChange }] : []
  })

  const inProgressNow = issues.filter(
    (issue) => issue.fields.status.statusCategory.key === "indeterminate",
  )

  return { changedInWindow, inProgressNow }
}
