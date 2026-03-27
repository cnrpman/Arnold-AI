export type FollowUpHierarchyNode = {
  key: string
  summary: string
  issueType: string
  jiraUrl: string
}

export type FollowUpIssue = {
  key: string
  summary: string
  issueType: string
  assignee: string
  status: string
  updatedAt?: string
  statusChange?: {
    fromStatus: string
    toStatus: string
    changedAt: string
  }
  jiraUrl: string
  comments: Array<{ id: string; bodyText: string; createdAt?: string }>
  hierarchyPath: FollowUpHierarchyNode[]
  displaySource?: "changed" | "inProgress" | "both"
}

export type IssueTreeNode = FollowUpHierarchyNode & {
  issue?: FollowUpIssue
  children: IssueTreeNode[]
}

function issuePreferenceScore(issue: FollowUpIssue) {
  return (
    (issue.statusChange ? 8 : 0) +
    Math.min(issue.comments.length, 4) +
    issue.hierarchyPath.length
  )
}

function compareHierarchyPaths(a: FollowUpIssue, b: FollowUpIssue) {
  const maxDepth = Math.max(a.hierarchyPath.length, b.hierarchyPath.length)

  for (let index = 0; index < maxDepth; index += 1) {
    const left = a.hierarchyPath[index]
    const right = b.hierarchyPath[index]

    if (!left) {
      return -1
    }
    if (!right) {
      return 1
    }

    const keyOrder = left.key.localeCompare(right.key)
    if (keyOrder !== 0) {
      return keyOrder
    }
  }

  return a.key.localeCompare(b.key)
}

function mergeIssueRecord(existing: FollowUpIssue, incoming: FollowUpIssue) {
  const preferred =
    issuePreferenceScore(incoming) > issuePreferenceScore(existing) ? incoming : existing
  const fallback = preferred === incoming ? existing : incoming

  return {
    ...fallback,
    ...preferred,
    comments:
      preferred.comments.length >= fallback.comments.length ? preferred.comments : fallback.comments,
    hierarchyPath:
      preferred.hierarchyPath.length >= fallback.hierarchyPath.length
        ? preferred.hierarchyPath
        : fallback.hierarchyPath,
    updatedAt: preferred.updatedAt ?? fallback.updatedAt,
    statusChange: preferred.statusChange ?? fallback.statusChange,
  }
}

export function formatFollowUpIssueStatus(issue: Pick<FollowUpIssue, "status" | "statusChange">) {
  if (issue.statusChange) {
    return `${issue.statusChange.fromStatus} -> ${issue.statusChange.toStatus}`
  }

  return issue.status
}

export function formatFollowUpIssueSource(
  source: FollowUpIssue["displaySource"] | undefined,
) {
  switch (source) {
    case "changed":
      return "Changed"
    case "inProgress":
      return "In Progress"
    case "both":
      return "Changed + In Progress"
    default:
      return null
  }
}

export function mergeIssuesForDisplay(
  changedInWindow: FollowUpIssue[],
  inProgressNow: FollowUpIssue[],
) {
  const merged = new Map<string, FollowUpIssue>()
  const sourceFlags = new Map<string, { changed: boolean; inProgress: boolean }>()

  for (const issue of changedInWindow) {
    merged.set(issue.key, mergeIssueRecord(merged.get(issue.key) ?? issue, issue))
    sourceFlags.set(issue.key, {
      changed: true,
      inProgress: sourceFlags.get(issue.key)?.inProgress ?? false,
    })
  }

  for (const issue of inProgressNow) {
    merged.set(issue.key, mergeIssueRecord(merged.get(issue.key) ?? issue, issue))
    sourceFlags.set(issue.key, {
      changed: sourceFlags.get(issue.key)?.changed ?? false,
      inProgress: true,
    })
  }

  return [...merged.values()]
    .map((issue) => {
      const flags = sourceFlags.get(issue.key)
      const displaySource: FollowUpIssue["displaySource"] =
        flags?.changed && flags?.inProgress
          ? "both"
          : flags?.changed
            ? "changed"
            : flags?.inProgress
              ? "inProgress"
              : undefined

      return {
        ...issue,
        displaySource,
      }
    })
    .sort(compareHierarchyPaths)
}

export function buildIssueForest(issues: FollowUpIssue[]) {
  const nodeByKey = new Map<string, IssueTreeNode>()
  const roots: IssueTreeNode[] = []

  function getOrCreateNode(node: FollowUpHierarchyNode) {
    const existing = nodeByKey.get(node.key)
    if (existing) {
      return existing
    }

    const created: IssueTreeNode = {
      ...node,
      children: [],
    }
    nodeByKey.set(node.key, created)
    return created
  }

  for (const issue of issues) {
    let parentNode: IssueTreeNode | null = null

    for (const pathNode of issue.hierarchyPath) {
      const node = getOrCreateNode(pathNode)

      if (parentNode) {
        if (!parentNode.children.some((child) => child.key === node.key)) {
          parentNode.children.push(node)
        }
      } else if (!roots.some((root) => root.key === node.key)) {
        roots.push(node)
      }

      parentNode = node
    }

    if (parentNode) {
      parentNode.issue = issue
    }
  }

  return roots
}

export function buildAssigneeTreePrompt(name: string, issues: FollowUpIssue[]) {
  const lines = [`${name}，麻烦你在会前确认一下这些 ticket 的最新状态：`]

  function visit(node: IssueTreeNode, depth: number) {
    const suffix = node.issue ? ` [${formatFollowUpIssueStatus(node.issue)}]` : ""
    lines.push(`${"  ".repeat(depth)}- [${node.issueType}] ${node.key}: ${node.summary}${suffix}`)

    for (const child of node.children) {
      visit(child, depth + 1)
    }
  }

  for (const root of buildIssueForest(issues)) {
    visit(root, 0)
  }

  return lines.join("\n")
}
