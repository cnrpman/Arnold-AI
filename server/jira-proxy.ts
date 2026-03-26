export type JiraProxyRequest = {
  siteUrl: string
  email: string
  apiToken: string
  path: string
  method?: string
  body?: unknown
}

export function buildBasicAuthHeader(email: string, apiToken: string) {
  return `Basic ${Buffer.from(`${email}:${apiToken}`).toString("base64")}`
}

export function buildJiraTargetUrl(siteUrl: string, path: string) {
  const normalizedSiteUrl = siteUrl.trim().replace(/\/+$/, "")
  const normalizedPath = path.startsWith("/") ? path : `/${path}`

  return `${normalizedSiteUrl}${normalizedPath}`
}

export async function proxyJiraRequest(input: JiraProxyRequest) {
  const targetUrl = buildJiraTargetUrl(input.siteUrl, input.path)

  console.info("[jira-proxy]", {
    method: input.method ?? "GET",
    targetUrl,
  })

  const response = await fetch(targetUrl, {
    method: input.method ?? "GET",
    headers: {
      Accept: "application/json",
      Authorization: buildBasicAuthHeader(input.email, input.apiToken),
      "Content-Type": "application/json",
    },
    body: input.body === undefined ? undefined : JSON.stringify(input.body),
  })

  let payload: unknown = null

  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  console.info("[jira-proxy]", {
    method: input.method ?? "GET",
    targetUrl,
    status: response.status,
  })

  return {
    status: response.status,
    payload,
  }
}
