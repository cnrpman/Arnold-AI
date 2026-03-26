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
    prompt: `${name}, can you check these tickets before the meeting?\n${tickets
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
  token: string
  initiativeKeys: string[]
  start: string
  end: string
  baseJql: string
  llmBaseUrl: string
  llmApiKey: string
  llmModel: string
}) {
  let invalidKeys: string[] = []

  try {
    const validated = await Promise.all(
      input.initiativeKeys.map((key) =>
        validateInitiativeKey(input.siteUrl, input.email, input.token, key),
      ),
    )

    const validKeys = validated.filter((item) => item.state === "valid").map((item) => item.key)
    invalidKeys = validated
      .filter((item) => item.state === "invalid")
      .map((item) => item.key)

    if (!validKeys.length) {
      return {
        assignees: [],
        doneInWindow: [],
        inProgressNow: [],
        invalidKeys,
        stageError: null,
      }
    }

    const statusCategoryById = await fetchStatusCategoryById(
      input.siteUrl,
      input.email,
      input.token,
    )

    const epicSearch = await searchIssues<any>({
      siteUrl: input.siteUrl,
      email: input.email,
      token: input.token,
      jql: buildEpicsJql(input.baseJql, validKeys),
      fields: ["summary", "assignee", "status", "updated"],
    })

    const epicKeys = epicSearch.issues.map((issue) => issue.key)
    const childSearch = epicKeys.length
      ? await searchIssues<any>({
          siteUrl: input.siteUrl,
          email: input.email,
          token: input.token,
          jql: buildChildrenJql(input.baseJql, epicKeys),
          fields: ["summary", "assignee", "status", "updated"],
        })
      : { issues: [] }

    const childKeys = childSearch.issues.map((issue) => issue.key)
    const subtaskSearch = childKeys.length
      ? await searchIssues<any>({
          siteUrl: input.siteUrl,
          email: input.email,
          token: input.token,
          jql: buildSubtasksJql(input.baseJql, childKeys),
          fields: ["summary", "assignee", "status", "updated"],
        })
      : { issues: [] }

    const descendants = [...epicSearch.issues, ...childSearch.issues, ...subtaskSearch.issues]
    const buckets = deriveReviewBuckets(
      descendants,
      input.start,
      input.end,
      statusCategoryById,
    )

    const issuesNeedingComments = [...buckets.doneInWindow, ...buckets.inProgressNow]
    const commentsByIssue = await fetchCommentsForIssues(
      input.siteUrl,
      input.email,
      input.token,
      issuesNeedingComments.map((issue) => issue.key),
    )

    const decorate = (issue: any) => ({
      key: issue.key,
      summary: issue.fields.summary,
      assignee: issue.fields.assignee?.displayName ?? "Unassigned",
      status: issue.fields.status?.name ?? "Unknown",
      jiraUrl: `${input.siteUrl}/browse/${issue.key}`,
      comments: commentsByIssue[issue.key] ?? [],
    })

    const doneInWindow = buckets.doneInWindow.map(decorate)
    const inProgressNow = buckets.inProgressNow.map(decorate)
    const assignees = await Promise.all(
      groupByAssignee([...doneInWindow, ...inProgressNow]).map(async (assignee) => ({
        ...assignee,
        prompt: await rewriteAssigneePrompt(assignee, {
          baseUrl: input.llmBaseUrl,
          apiKey: input.llmApiKey,
          model: input.llmModel,
        }),
      })),
    )

    return {
      assignees,
      doneInWindow,
      inProgressNow,
      invalidKeys,
      stageError: null,
    }
  } catch (error) {
    return {
      assignees: [],
      doneInWindow: [],
      inProgressNow: [],
      invalidKeys,
      stageError: error instanceof Error ? error.message : "Failed to run follow-up",
    }
  }
}
