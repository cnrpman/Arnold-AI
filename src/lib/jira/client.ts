type JiraFetchArgs = {
  siteUrl: string
  email: string
  apiToken: string
  path: string
  init?: RequestInit
}

export type JiraApiAuth = {
  siteUrl: string
  email: string
  apiToken: string
}

export class JiraRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: unknown = null,
  ) {
    super(`Jira request failed (${status})`)
  }
}

export function buildJiraProxyUrl() {
  return "/api/jira"
}

function normalizeRequestBody(body: RequestInit["body"]) {
  if (!body || typeof body !== "string") {
    return body
  }

  try {
    return JSON.parse(body)
  } catch {
    return body
  }
}

export async function jiraFetchJson<T>({
  siteUrl,
  email,
  apiToken,
  path,
  init,
}: JiraFetchArgs): Promise<T> {
  const response = await fetch(buildJiraProxyUrl(), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      siteUrl,
      email,
      apiToken,
      path,
      method: init?.method ?? "GET",
      body: normalizeRequestBody(init?.body),
    }),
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
