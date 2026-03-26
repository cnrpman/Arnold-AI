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
  statusChange?: {
    fromStatus: string
    toStatus: string
    changedAt: string
  }
  jiraUrl: string
  comments: Array<{ id: string; bodyText: string }>
  hierarchyPath: FollowUpHierarchyNode[]
}

export type IssueTreeNode = FollowUpHierarchyNode & {
  issue?: FollowUpIssue
  children: IssueTreeNode[]
}

export function formatFollowUpIssueStatus(issue: Pick<FollowUpIssue, "status" | "statusChange">) {
  if (issue.statusChange) {
    return `${issue.statusChange.fromStatus} -> ${issue.statusChange.toStatus}`
  }

  return issue.status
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
