import { jiraFetchJson } from "./client"

export async function searchIssues<T>(input: {
  siteUrl: string
  email: string
  apiToken: string
  jql: string
  fields: string[]
}) {
  return jiraFetchJson<{ issues: T[] }>({
    siteUrl: input.siteUrl,
    email: input.email,
    apiToken: input.apiToken,
    path: "/rest/api/3/search/jql",
    init: {
      method: "POST",
      body: JSON.stringify({
        jql: input.jql,
        fields: input.fields,
        expand: "changelog",
        maxResults: 200,
      }),
    },
  })
}
