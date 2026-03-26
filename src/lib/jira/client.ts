type JiraFetchArgs = {
  siteUrl: string
  email: string
  token: string
  path: string
  init?: RequestInit
}

export class JiraRequestError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: unknown = null,
  ) {
    super(`Jira request failed (${status})`)
  }
}

export function buildAuthHeader(email: string, token: string) {
  return `Basic ${window.btoa(`${email}:${token}`)}`
}

export async function jiraFetchJson<T>({
  siteUrl,
  email,
  token,
  path,
  init,
}: JiraFetchArgs): Promise<T> {
  const response = await fetch(new URL(path, siteUrl), {
    ...init,
    headers: {
      Accept: "application/json",
      Authorization: buildAuthHeader(email, token),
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
