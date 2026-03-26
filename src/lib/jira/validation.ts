import { JiraRequestError, jiraFetchJson, type JiraApiAuth } from "./client"
import type { JiraIssue, JiraSelf } from "./types"

export async function validateJiraConnection(auth: JiraApiAuth) {
  return jiraFetchJson<JiraSelf>({
    siteUrl: auth.siteUrl,
    email: auth.email,
    apiToken: auth.apiToken,
    path: "/rest/api/3/myself",
  })
}

export async function validateInitiativeKey(auth: JiraApiAuth, issueKey: string) {
  try {
    const issue = await jiraFetchJson<JiraIssue>({
      siteUrl: auth.siteUrl,
      email: auth.email,
      apiToken: auth.apiToken,
      path: `/rest/api/3/issue/${issueKey}?fields=summary`,
    })

    return { key: issue.key, state: "valid" as const, summary: issue.fields.summary }
  } catch (error) {
    if (
      error instanceof JiraRequestError &&
      (error.status === 400 || error.status === 404)
    ) {
      return { key: issueKey, state: "invalid" as const, summary: "" }
    }

    throw error
  }
}
