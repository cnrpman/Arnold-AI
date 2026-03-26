import {
  buildAuthorizationCodeExchangeBody,
  buildJiraAuthorizeUrl,
  buildRefreshTokenBody,
  findAccessibleResourceForSite,
  normalizeJiraSiteUrl,
} from "./oauth"

describe("buildJiraAuthorizeUrl", () => {
  it("builds a 3LO authorize URL for api.atlassian.com", () => {
    const url = new URL(
      buildJiraAuthorizeUrl({
        clientId: "client-id",
        redirectUri: "http://127.0.0.1:4173",
        state: "state-123",
      }),
    )

    expect(`${url.origin}${url.pathname}`).toBe("https://auth.atlassian.com/authorize")
    expect(url.searchParams.get("audience")).toBe("api.atlassian.com")
    expect(url.searchParams.get("client_id")).toBe("client-id")
    expect(url.searchParams.get("redirect_uri")).toBe("http://127.0.0.1:4173")
    expect(url.searchParams.get("response_type")).toBe("code")
    expect(url.searchParams.get("prompt")).toBe("consent")
    expect(url.searchParams.get("state")).toBe("state-123")
    expect(url.searchParams.get("scope")).toContain("offline_access")
    expect(url.searchParams.get("scope")).toContain("read:jira-user")
    expect(url.searchParams.get("scope")).toContain("read:jira-work")
  })
})

describe("findAccessibleResourceForSite", () => {
  it("matches a resource by normalized Jira site URL", () => {
    expect(
      findAccessibleResourceForSite(
        [
          {
            id: "cloud-1",
            url: "https://saharalabs.atlassian.net",
            name: "Sahara",
          },
        ],
        "https://saharalabs.atlassian.net/",
      ),
    ).toEqual({
      id: "cloud-1",
      url: "https://saharalabs.atlassian.net",
      name: "Sahara",
    })
  })
})

describe("normalizeJiraSiteUrl", () => {
  it("trims whitespace and trailing slashes", () => {
    expect(normalizeJiraSiteUrl(" https://saharalabs.atlassian.net/ ")).toBe(
      "https://saharalabs.atlassian.net",
    )
  })
})

describe("buildAuthorizationCodeExchangeBody", () => {
  it("builds the auth code exchange payload", () => {
    expect(
      buildAuthorizationCodeExchangeBody({
        clientId: "client-id",
        clientSecret: "client-secret",
        code: "auth-code",
        redirectUri: "http://127.0.0.1:4173",
      }),
    ).toEqual({
      grant_type: "authorization_code",
      client_id: "client-id",
      client_secret: "client-secret",
      code: "auth-code",
      redirect_uri: "http://127.0.0.1:4173",
    })
  })
})

describe("buildRefreshTokenBody", () => {
  it("builds the refresh token payload", () => {
    expect(
      buildRefreshTokenBody({
        clientId: "client-id",
        clientSecret: "client-secret",
        refreshToken: "refresh-token",
      }),
    ).toEqual({
      grant_type: "refresh_token",
      client_id: "client-id",
      client_secret: "client-secret",
      refresh_token: "refresh-token",
    })
  })
})
