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
import { buildChatCompletionBody, requestChatCompletion } from "@/lib/llm/client"
import { buildAssigneePromptRequest } from "@/lib/llm/prompts"
import type { FollowUpRunStatus, FollowUpStage } from "./progress"

type DecoratedIssue = {
  key: string
  summary: string
  assignee: string
  status: string
  jiraUrl: string
  comments: Array<{ id: string; bodyText: string }>
}

type AssigneeGroup = {
  name: string
  tickets: DecoratedIssue[]
  prompt: string
}

function groupByAssignee(issues: DecoratedIssue[]): AssigneeGroup[] {
  return Object.entries(
    issues.reduce<Record<string, typeof issues>>((acc, issue) => {
      const key = issue.assignee || "Unassigned"
      acc[key] ??= []
      acc[key].push(issue)
      return acc
    }, {}),
  ).map(([name, tickets]) => ({
    name,
    tickets,
    prompt: `${name}，麻烦你在会前确认一下这些 ticket 的最新状态：\n${tickets
      .map((ticket) => `- ${ticket.key}: ${ticket.summary} [${ticket.status}]`)
      .join("\n")}`,
  }))
}

async function rewriteAssigneePrompt(
  assignee: AssigneeGroup,
  llm: {
    baseUrl: string
    apiKey: string
    model: string
  },
) {
  if (!llm.baseUrl || !llm.apiKey || !llm.model) {
    return assignee.prompt
  }

  try {
    const response = await requestChatCompletion(
      llm.baseUrl,
      llm.apiKey,
      buildChatCompletionBody({
        model: llm.model,
        ...buildAssigneePromptRequest(
          assignee.name,
          assignee.tickets.map((ticket) => ({
            key: ticket.key,
            summary: ticket.summary,
            status: ticket.status,
          })),
        ),
      }),
    )

    const prompt = response.choices?.[0]?.message?.content?.trim()
    return prompt || assignee.prompt
  } catch {
    return assignee.prompt
  }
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
    const validated = await Promise.all(
      input.initiativeKeys.map((key) =>
        validateInitiativeKey(jiraAuth, key),
      ),
    )

    const validKeys = validated.filter((item) => item.state === "valid").map((item) => item.key)
    invalidKeys = validated
      .filter((item) => item.state === "invalid")
      .map((item) => item.key)

    if (!validKeys.length) {
      emitDone()
      return {
        assignees: [],
        doneInWindow: [],
        inProgressNow: [],
        invalidKeys,
        stageError: null,
      }
    }

    emitRunning("loadingStatuses")
    const statusCategoryById = await fetchStatusCategoryById(jiraAuth)

    emitRunning("searchingEpics")
    const epicSearch = await searchIssues<any>({
      siteUrl: input.siteUrl,
      email: input.email,
      apiToken: input.apiToken,
      jql: buildEpicsJql(input.baseJql, validKeys),
      fields: ["summary", "assignee", "status", "updated"],
    })

    const epicKeys = epicSearch.issues.map((issue) => issue.key)
    let resolvedChildSearch = { issues: [] as any[] }
    if (epicKeys.length) {
      emitRunning("searchingChildIssues")
      resolvedChildSearch = await searchIssues<any>({
        siteUrl: input.siteUrl,
        email: input.email,
        apiToken: input.apiToken,
        jql: buildChildrenJql(input.baseJql, epicKeys),
        fields: ["summary", "assignee", "status", "updated"],
      })
    }

    const childKeys = resolvedChildSearch.issues.map((issue) => issue.key)
    let resolvedSubtaskSearch = { issues: [] as any[] }
    if (childKeys.length) {
      emitRunning("searchingSubtasks")
      resolvedSubtaskSearch = await searchIssues<any>({
        siteUrl: input.siteUrl,
        email: input.email,
        apiToken: input.apiToken,
        jql: buildSubtasksJql(input.baseJql, childKeys),
        fields: ["summary", "assignee", "status", "updated"],
      })
    }

    const descendants = [
      ...epicSearch.issues,
      ...resolvedChildSearch.issues,
      ...resolvedSubtaskSearch.issues,
    ]
    const buckets = deriveReviewBuckets(
      descendants,
      input.start,
      input.end,
      statusCategoryById,
    )

    const issuesNeedingComments = [...buckets.doneInWindow, ...buckets.inProgressNow]
    let resolvedCommentsByIssue: Record<string, Array<{ id: string; bodyText: string }>> = {}
    if (issuesNeedingComments.length) {
      emitRunning("fetchingComments")
      resolvedCommentsByIssue = await fetchCommentsForIssues(
        jiraAuth,
        issuesNeedingComments.map((issue) => issue.key),
      )
    }

    const decorate = (issue: any) => ({
      key: issue.key,
      summary: issue.fields.summary,
      assignee: issue.fields.assignee?.displayName ?? "Unassigned",
      status: issue.fields.status?.name ?? "Unknown",
      jiraUrl: `${input.siteUrl}/browse/${issue.key}`,
      comments: resolvedCommentsByIssue[issue.key] ?? [],
    })

    const doneInWindow = buckets.doneInWindow.map(decorate)
    const inProgressNow = buckets.inProgressNow.map(decorate)
    const assigneeGroups = groupByAssignee([...doneInWindow, ...inProgressNow])
    let assignees: AssigneeGroup[] = []
    if (assigneeGroups.length) {
      emitRunning("draftingAssigneePrompts")
      assignees = await Promise.all(
        assigneeGroups.map(async (assignee) => ({
          ...assignee,
          prompt: await rewriteAssigneePrompt(assignee, {
            baseUrl: input.llmBaseUrl,
            apiKey: input.llmApiKey,
            model: input.llmModel,
          }),
        })),
      )
    }

    emitDone()
    return {
      assignees,
      doneInWindow,
      inProgressNow,
      invalidKeys,
      stageError: null,
    }
  } catch (error) {
    emitFailed(error instanceof Error ? error.message : "Failed to run follow-up")
    return {
      assignees: [],
      doneInWindow: [],
      inProgressNow: [],
      invalidKeys,
      stageError: error instanceof Error ? error.message : "Failed to run follow-up",
    }
  }
}
