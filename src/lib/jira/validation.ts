import { JiraRequestError, jiraFetchJson } from "./client"
import type { JiraIssue, JiraSelf } from "./types"

export async function validateJiraConnection(siteUrl: string, email: string, token: string) {
  return jiraFetchJson<JiraSelf>({
    siteUrl,
    email,
    token,
    path: "/rest/api/3/myself",
  })
}

export async function validateInitiativeKey(
  siteUrl: string,
  email: string,
  token: string,
  issueKey: string,
) {
  try {
    const issue = await jiraFetchJson<JiraIssue>({
      siteUrl,
      email,
      token,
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
