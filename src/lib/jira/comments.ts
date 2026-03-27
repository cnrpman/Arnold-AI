import { jiraFetchJson, type JiraApiAuth } from "./client"

export function adfToPlainText(node: any): string {
  if (!node) return ""
  if (node.type === "text") return node.text ?? ""
  if (node.type === "hardBreak") return "\n"

  return (node.content ?? [])
    .map((child: any) => adfToPlainText(child))
    .join(node.type === "paragraph" ? "" : "")
}

export async function fetchCommentsForIssues(auth: JiraApiAuth, issueKeys: string[]) {
  const entries = await Promise.all(
    issueKeys.map(async (issueKey) => {
      const comments: Array<{ id: string; bodyText: string; createdAt?: string }> = []
      let startAt = 0
      let total = 1

      while (startAt < total) {
        const page = await jiraFetchJson<{
          comments: Array<{ id: string; body: any; created?: string }>
          startAt: number
          maxResults: number
          total: number
        }>({
          siteUrl: auth.siteUrl,
          email: auth.email,
          apiToken: auth.apiToken,
          path: `/rest/api/3/issue/${issueKey}/comment?startAt=${startAt}&maxResults=100`,
        })

        comments.push(
          ...page.comments.map((comment) => ({
            id: comment.id,
            bodyText: adfToPlainText(comment.body),
            createdAt: comment.created,
          })),
        )

        startAt += page.maxResults
        total = page.total
      }

      return [issueKey, comments] as const
    }),
  )

  return Object.fromEntries(entries)
}
