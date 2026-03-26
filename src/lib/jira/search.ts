import { jiraFetchJson } from "./client"

export async function searchIssues<T>(input: {
  cloudId: string
  accessToken: string
  jql: string
  fields: string[]
}) {
  return jiraFetchJson<{ issues: T[] }>({
    cloudId: input.cloudId,
    accessToken: input.accessToken,
    path: "/rest/api/3/search",
    init: {
      method: "POST",
      body: JSON.stringify({
        jql: input.jql,
        fields: input.fields,
        expand: ["changelog"],
        maxResults: 200,
      }),
    },
  })
}
