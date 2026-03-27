import {
  buildChildrenJql,
  buildEpicsJql,
  buildSubtasksJql,
  deriveReviewBuckets,
} from "@/lib/jira/hierarchy"
import { fetchCommentsForIssues } from "@/lib/jira/comments"
import { searchIssues } from "@/lib/jira/search"
import { fetchStatusCategoryById } from "@/lib/jira/statuses"
import { validateInitiativeKey } from "@/lib/jira/validation"
import {
  buildAssigneeTreePrompt,
  type FollowUpHierarchyNode,
  type FollowUpIssue,
} from "./issue-tree"
import type { FollowUpRunStatus, FollowUpStage } from "./progress"

type DecoratedIssue = FollowUpIssue

type SearchIssue = {
  key: string
  issueType?: string
      hierarchyPath?: FollowUpHierarchyNode[]
      latestStatusChange?: {
        fromStatus: string
        toStatus: string
        changedAt: string
      }
      fields: {
        summary: string
        updated?: string
        assignee?: { displayName?: string } | null
        status: {
          id: string
          name?: string
      statusCategory: { key: string }
    }
  }
}

type AssigneeGroup = {
  name: string
  tickets: DecoratedIssue[]
  prompt: string
}

type ValidInitiative = {
  key: string
  summary: string
}

function createHierarchyNode(
  siteUrl: string,
  key: string,
  summary: string,
  issueType: string,
): FollowUpHierarchyNode {
  return {
    key,
    summary,
    issueType,
    jiraUrl: `${siteUrl}/browse/${key}`,
  }
}

function dedupeIssuesByKey<T extends { key: string }>(issues: T[]) {
  const seen = new Set<string>()
  const unique: T[] = []

  for (const issue of issues) {
    if (seen.has(issue.key)) {
      continue
    }

    seen.add(issue.key)
    unique.push(issue)
  }

  return unique
}

function logFollowUpDebug(event: string, details: Record<string, unknown>) {
  console.info("[follow-up]", {
    event,
    ...details,
  })
}

function groupByAssignee(issues: DecoratedIssue[]): AssigneeGroup[] {
  return Object.entries(
    dedupeIssuesByKey(issues).reduce<Record<string, typeof issues>>((acc, issue) => {
      const key = issue.assignee || "Unassigned"
      acc[key] ??= []
      acc[key].push(issue)
      return acc
    }, {}),
  ).map(([name, tickets]) => ({
    name,
    tickets,
    prompt: buildAssigneeTreePrompt(name, tickets),
  }))
}

export async function runFollowUp(input: {
  siteUrl: string
  email: string
  apiToken: string
  initiativeKeys: string[]
  start: string
  end: string
  baseJql: string
  llmBaseUrl: string
  llmApiKey: string
  llmModel: string
  onProgress?: (status: FollowUpRunStatus) => void
}) {
  let invalidKeys: string[] = []
  const jiraAuth = {
    siteUrl: input.siteUrl,
    email: input.email,
    apiToken: input.apiToken,
  }
  const startedAt = Date.now()
  let currentStage: FollowUpStage | null = null

  function emitRunning(stage: FollowUpStage) {
    currentStage = stage
    input.onProgress?.({
      state: "running",
      stage,
      startedAt,
      finishedAt: null,
      errorMessage: null,
    })
  }

  function emitDone() {
    currentStage = "done"
    input.onProgress?.({
      state: "success",
      stage: "done",
      startedAt,
      finishedAt: Date.now(),
      errorMessage: null,
    })
  }

  function emitFailed(errorMessage: string) {
    input.onProgress?.({
      state: "failed",
      stage: currentStage,
      startedAt,
      finishedAt: Date.now(),
      errorMessage,
    })
  }

  try {
    emitRunning("validatingInitiatives")
    logFollowUpDebug("run-start", {
      initiativeKeys: input.initiativeKeys,
      baseJql: input.baseJql,
      start: input.start,
      end: input.end,
    })
    const validated = await Promise.all(
      input.initiativeKeys.map((key) =>
        validateInitiativeKey(jiraAuth, key),
      ),
    )

    const validInitiatives: ValidInitiative[] = validated
      .filter((item) => item.state === "valid")
      .map((item) => ({
        key: item.key,
        summary: item.summary,
      }))
    const validKeys = validInitiatives.map((item) => item.key)
    invalidKeys = validated
      .filter((item) => item.state === "invalid")
      .map((item) => item.key)
    logFollowUpDebug("validation-result", {
      validKeys,
      invalidKeys,
    })

    if (!validKeys.length) {
      logFollowUpDebug("empty-result", {
        reason: "no-valid-initiatives",
        baseJql: input.baseJql,
        validKeys,
        invalidKeys,
      })
      emitDone()
      return {
        assignees: [],
        changedInWindow: [],
        inProgressNow: [],
        invalidKeys,
        stageError: null,
      }
    }

    emitRunning("loadingStatuses")
    const statusCategoryById = await fetchStatusCategoryById(jiraAuth)

    emitRunning("searchingEpics")
    const epics: SearchIssue[] = []
    for (const initiative of validInitiatives) {
      const epicsJql = buildEpicsJql(input.baseJql, [initiative.key])
      logFollowUpDebug("search", {
        step: "epics",
        parentKey: initiative.key,
        jql: epicsJql,
      })
      const epicSearch = await searchIssues<SearchIssue>({
        siteUrl: input.siteUrl,
        email: input.email,
        apiToken: input.apiToken,
        jql: epicsJql,
        fields: ["summary", "assignee", "status", "updated"],
      })
      const initiativeNode = createHierarchyNode(
        input.siteUrl,
        initiative.key,
        initiative.summary,
        "Initiative",
      )
      const decoratedEpics = epicSearch.issues.map((issue) => ({
        ...issue,
        issueType: "Epic",
        hierarchyPath: [
          initiativeNode,
          createHierarchyNode(input.siteUrl, issue.key, issue.fields.summary, "Epic"),
        ],
      }))
      epics.push(...decoratedEpics)
      logFollowUpDebug("search-result", {
        step: "epics",
        parentKey: initiative.key,
        count: decoratedEpics.length,
      })
    }

    let children: SearchIssue[] = []
    if (epics.length) {
      emitRunning("searchingChildIssues")
      const resolvedChildren: SearchIssue[] = []
      for (const epic of epics) {
        const childrenJql = buildChildrenJql(input.baseJql, [epic.key])
        logFollowUpDebug("search", {
          step: "children",
          parentKey: epic.key,
          jql: childrenJql,
        })
        const childSearch = await searchIssues<SearchIssue>({
          siteUrl: input.siteUrl,
          email: input.email,
          apiToken: input.apiToken,
          jql: childrenJql,
          fields: ["summary", "assignee", "status", "updated"],
        })
        const decoratedChildren = childSearch.issues.map((issue) => ({
          ...issue,
          issueType: "Ticket",
          hierarchyPath: [
            ...(epic.hierarchyPath ?? []),
            createHierarchyNode(input.siteUrl, issue.key, issue.fields.summary, "Ticket"),
          ],
        }))
        resolvedChildren.push(...decoratedChildren)
        logFollowUpDebug("search-result", {
          step: "children",
          parentKey: epic.key,
          count: decoratedChildren.length,
        })
      }
      children = resolvedChildren
    }

    let subtasks: SearchIssue[] = []
    if (children.length) {
      emitRunning("searchingSubtasks")
      const resolvedSubtasks: SearchIssue[] = []
      for (const child of children) {
        const subtasksJql = buildSubtasksJql(input.baseJql, [child.key])
        logFollowUpDebug("search", {
          step: "subtasks",
          parentKey: child.key,
          jql: subtasksJql,
        })
        const subtaskSearch = await searchIssues<SearchIssue>({
          siteUrl: input.siteUrl,
          email: input.email,
          apiToken: input.apiToken,
          jql: subtasksJql,
          fields: ["summary", "assignee", "status", "updated"],
        })
        const decoratedSubtasks = subtaskSearch.issues.map((issue) => ({
          ...issue,
          issueType: "Sub-task",
          hierarchyPath: [
            ...(child.hierarchyPath ?? []),
            createHierarchyNode(input.siteUrl, issue.key, issue.fields.summary, "Sub-task"),
          ],
        }))
        resolvedSubtasks.push(...decoratedSubtasks)
        logFollowUpDebug("search-result", {
          step: "subtasks",
          parentKey: child.key,
          count: decoratedSubtasks.length,
        })
      }
      subtasks = resolvedSubtasks
    }

    const rawDescendants = [...epics, ...children, ...subtasks]
    const descendants = dedupeIssuesByKey(rawDescendants)
    if (rawDescendants.length !== descendants.length) {
      logFollowUpDebug("dedupe", {
        rawDescendantsCount: rawDescendants.length,
        uniqueDescendantsCount: descendants.length,
        duplicateCount: rawDescendants.length - descendants.length,
      })
    }
    const buckets = deriveReviewBuckets(
      descendants,
      input.start,
      input.end,
      statusCategoryById,
    )
    const statusCategoryCounts = descendants.reduce<Record<string, number>>((acc, issue) => {
      const key = issue.fields.status?.statusCategory?.key ?? "unknown"
      acc[key] = (acc[key] ?? 0) + 1
      return acc
    }, {})
    logFollowUpDebug("bucket-summary", {
      descendantsCount: descendants.length,
      statusCategoryCounts,
      changedInWindowCount: buckets.changedInWindow.length,
      inProgressNowCount: buckets.inProgressNow.length,
    })
    if (descendants.length > 0 && buckets.inProgressNow.length === 0) {
      logFollowUpDebug("status-sample", {
        sample: descendants.slice(0, 10).map((issue) => ({
          key: issue.key,
          statusName: issue.fields.status?.name ?? "Unknown",
          statusCategoryKey: issue.fields.status?.statusCategory?.key ?? "unknown",
        })),
      })
    }

    const issuesNeedingComments = dedupeIssuesByKey([
      ...buckets.changedInWindow,
      ...buckets.inProgressNow,
    ])
    let resolvedCommentsByIssue: Record<string, Array<{ id: string; bodyText: string }>> = {}
    if (issuesNeedingComments.length) {
      emitRunning("fetchingComments")
      resolvedCommentsByIssue = await fetchCommentsForIssues(
        jiraAuth,
        issuesNeedingComments.map((issue) => issue.key),
      )
    }

    const decorate = (issue: SearchIssue): DecoratedIssue => ({
      key: issue.key,
      summary: issue.fields.summary,
      issueType: issue.issueType ?? "Ticket",
      assignee: issue.fields.assignee?.displayName ?? "Unassigned",
      status: issue.fields.status?.name ?? "Unknown",
      updatedAt: issue.fields.updated,
      statusChange: issue.latestStatusChange,
      jiraUrl: `${input.siteUrl}/browse/${issue.key}`,
      comments: resolvedCommentsByIssue[issue.key] ?? [],
      hierarchyPath:
        issue.hierarchyPath ??
        [
          createHierarchyNode(
            input.siteUrl,
            issue.key,
            issue.fields.summary,
            issue.issueType ?? "Ticket",
          ),
        ],
    })

    const changedInWindow = dedupeIssuesByKey(buckets.changedInWindow).map(decorate)
    const inProgressNow = dedupeIssuesByKey(buckets.inProgressNow).map(decorate)
    const assigneeGroups = groupByAssignee([...changedInWindow, ...inProgressNow])
    let assignees: AssigneeGroup[] = []
    if (assigneeGroups.length) {
      emitRunning("draftingAssigneePrompts")
      assignees = assigneeGroups
    }

    if (!changedInWindow.length && !inProgressNow.length) {
      logFollowUpDebug("empty-result", {
        reason: "no-tickets-in-buckets",
        baseJql: input.baseJql,
        validKeys,
        invalidKeys,
        descendantsCount: descendants.length,
      })
    }

    emitDone()
    return {
      assignees,
      changedInWindow,
      inProgressNow,
      invalidKeys,
      stageError: null,
    }
  } catch (error) {
    emitFailed(error instanceof Error ? error.message : "Failed to run follow-up")
    return {
      assignees: [],
      changedInWindow: [],
      inProgressNow: [],
      invalidKeys,
      stageError: error instanceof Error ? error.message : "Failed to run follow-up",
    }
  }
}
