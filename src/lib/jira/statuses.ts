import { jiraFetchJson } from "./client"

export async function fetchStatusCategoryById(siteUrl: string, email: string, token: string) {
  const statuses = await jiraFetchJson<
    Array<{ id: string; statusCategory: { key: string } }>
  >({
    siteUrl,
    email,
    token,
    path: "/rest/api/3/status",
  })

  return Object.fromEntries(statuses.map((status) => [status.id, status.statusCategory.key]))
}
