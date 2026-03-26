import { jiraFetchJson } from "./client"

export async function fetchStatusCategoryById(cloudId: string, accessToken: string) {
  const statuses = await jiraFetchJson<
    Array<{ id: string; statusCategory: { key: string } }>
  >({
    cloudId,
    accessToken,
    path: "/rest/api/3/status",
  })

  return Object.fromEntries(statuses.map((status) => [status.id, status.statusCategory.key]))
}
