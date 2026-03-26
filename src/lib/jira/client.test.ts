import { buildJiraProxyUrl, jiraFetchJson } from "./client"

describe("buildJiraProxyUrl", () => {
  it("targets the local jira proxy endpoint", () => {
    expect(buildJiraProxyUrl()).toBe("/api/jira")
  })
})

describe("jiraFetchJson", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("posts Jira credentials and request metadata to the local proxy", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ displayName: "Jun" })))
    vi.stubGlobal("fetch", fetchMock)

    await jiraFetchJson({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      path: "/rest/api/3/myself",
    })

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/jira",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Accept: "application/json",
          "Content-Type": "application/json",
        }),
        body: JSON.stringify({
          siteUrl: "https://example.atlassian.net",
          email: "jun@example.com",
          apiToken: "jira-api-token",
          path: "/rest/api/3/myself",
          method: "GET",
        }),
      }),
    )
  })

  it("throws a staged error when Jira returns a non-2xx response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ errorMessages: ["boom"] }), { status: 401 }),
      ),
    )

    await expect(
      jiraFetchJson({
        siteUrl: "https://example.atlassian.net",
        email: "jun@example.com",
        apiToken: "jira-api-token",
        path: "/rest/api/3/myself",
      }),
    ).rejects.toThrow("Jira request failed (401)")
  })
})
