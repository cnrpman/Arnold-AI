type JiraFetchArgs = {
  cloudId: string
  accessToken: string
  path: string
  init?: RequestInit
}

export type JiraApiAuth = {
  cloudId: string
  accessToken: string
}

export class JiraRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: unknown = null,
  ) {
    super(`Jira request failed (${status})`)
  }
}

export function buildBearerAuthHeader(accessToken: string) {
  return `Bearer ${accessToken}`
}

export function buildJiraApiUrl(cloudId: string, path: string) {
  return `https://api.atlassian.com/ex/jira/${cloudId}${path}`
}

export async function jiraFetchJson<T>({
  cloudId,
  accessToken,
  path,
  init,
}: JiraFetchArgs): Promise<T> {
  const response = await fetch(buildJiraApiUrl(cloudId, path), {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: buildBearerAuthHeader(accessToken),
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    let payload: unknown = null

    try {
      payload = await response.json()
    } catch {
      payload = null
    }

    throw new JiraRequestError(response.status, payload)
  }

  return (await response.json()) as T
}
