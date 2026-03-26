import { jiraFetchJson } from "./client"

export async function searchIssues<T>(input: {
  siteUrl: string
  email: string
  token: string
  jql: string
  fields: string[]
}) {
  return jiraFetchJson<{ issues: T[] }>({
    siteUrl: input.siteUrl,
    email: input.email,
    token: input.token,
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
