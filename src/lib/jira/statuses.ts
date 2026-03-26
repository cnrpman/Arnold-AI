import { jiraFetchJson, type JiraApiAuth } from "./client"

export async function fetchStatusCategoryById(auth: JiraApiAuth) {
  const statuses = await jiraFetchJson<
    Array<{ id: string; statusCategory: { key: string } }>
  >({
    siteUrl: auth.siteUrl,
    email: auth.email,
    apiToken: auth.apiToken,
    path: "/rest/api/3/status",
  })

  return Object.fromEntries(statuses.map((status) => [status.id, status.statusCategory.key]))
}
