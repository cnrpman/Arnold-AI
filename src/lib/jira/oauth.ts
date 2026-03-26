const DEFAULT_JIRA_SCOPES = ["offline_access", "read:jira-user", "read:jira-work"]
const TOKEN_ENDPOINT = "https://auth.atlassian.com/oauth/token"
const ACCESSIBLE_RESOURCES_ENDPOINT =
  "https://api.atlassian.com/oauth/token/accessible-resources"

export type AccessibleResource = {
  id: string
  url: string
  name: string
}

type AuthorizationCodeExchangeInput = {
  clientId: string
  clientSecret: string
  code: string
  redirectUri: string
}

type RefreshTokenInput = {
  clientId: string
  clientSecret: string
  refreshToken: string
}

type OAuthTokenResponse = {
  access_token: string
  expires_in: number
  refresh_token?: string
}

export type JiraOAuthSession = {
  accessToken: string
  refreshToken: string
  expiresAt: string
}

export function normalizeJiraSiteUrl(siteUrl: string) {
  return siteUrl.trim().replace(/\/+$/, "")
}

export function buildJiraAuthorizeUrl(input: {
  clientId: string
  redirectUri: string
  state: string
  scopes?: string[]
}) {
  const url = new URL("https://auth.atlassian.com/authorize")

  url.searchParams.set("audience", "api.atlassian.com")
  url.searchParams.set("client_id", input.clientId)
  url.searchParams.set("redirect_uri", input.redirectUri)
  url.searchParams.set("response_type", "code")
  url.searchParams.set("prompt", "consent")
  url.searchParams.set("scope", (input.scopes ?? DEFAULT_JIRA_SCOPES).join(" "))
  url.searchParams.set("state", input.state)

  return url.toString()
}

export function findAccessibleResourceForSite(
  resources: AccessibleResource[],
  siteUrl: string,
) {
  const normalizedSiteUrl = normalizeJiraSiteUrl(siteUrl)

  return (
    resources.find((resource) => normalizeJiraSiteUrl(resource.url) === normalizedSiteUrl) ??
    null
  )
}

export function buildAuthorizationCodeExchangeBody(input: AuthorizationCodeExchangeInput) {
  return {
    grant_type: "authorization_code",
    client_id: input.clientId,
    client_secret: input.clientSecret,
    code: input.code,
    redirect_uri: input.redirectUri,
  }
}

export function buildRefreshTokenBody(input: RefreshTokenInput) {
  return {
    grant_type: "refresh_token",
    client_id: input.clientId,
    client_secret: input.clientSecret,
    refresh_token: input.refreshToken,
  }
}

function computeExpiresAt(expiresIn: number, now = Date.now()) {
  return new Date(now + Math.max(expiresIn - 60, 0) * 1000).toISOString()
}

async function requestOAuthToken(body: Record<string, string>) {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error(`Jira OAuth failed (${response.status})`)
  }

  return (await response.json()) as OAuthTokenResponse
}

export async function exchangeJiraAuthorizationCode(input: AuthorizationCodeExchangeInput) {
  const response = await requestOAuthToken(buildAuthorizationCodeExchangeBody(input))

  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token ?? "",
    expiresAt: computeExpiresAt(response.expires_in),
  } satisfies JiraOAuthSession
}

export async function refreshJiraAccessToken(input: RefreshTokenInput) {
  const response = await requestOAuthToken(buildRefreshTokenBody(input))

  return {
    accessToken: response.access_token,
    refreshToken: response.refresh_token ?? input.refreshToken,
    expiresAt: computeExpiresAt(response.expires_in),
  } satisfies JiraOAuthSession
}

export async function fetchAccessibleResources(accessToken: string) {
  const response = await fetch(ACCESSIBLE_RESOURCES_ENDPOINT, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    throw new Error(`Jira resource discovery failed (${response.status})`)
  }

  return (await response.json()) as AccessibleResource[]
}

export function isJiraAccessTokenExpired(expiresAt: string, now = Date.now()) {
  if (!expiresAt) {
    return true
  }

  const expiresAtMs = Date.parse(expiresAt)

  return Number.isNaN(expiresAtMs) || expiresAtMs <= now
}
