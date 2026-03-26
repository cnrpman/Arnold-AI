type JiraFetchArgs = {
  siteUrl: string
  email: string
  token: string
  path: string
  init?: RequestInit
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
    throw new Error(`Jira request failed (${response.status})`)
  }

  return (await response.json()) as T
}
