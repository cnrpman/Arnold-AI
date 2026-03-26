import { buildBasicAuthHeader, buildJiraTargetUrl, proxyJiraRequest } from "./jira-proxy"

describe("buildBasicAuthHeader", () => {
  it("encodes the jira email and api token as basic auth", () => {
    expect(buildBasicAuthHeader("jun@example.com", "jira-api-token")).toBe(
      `Basic ${Buffer.from("jun@example.com:jira-api-token").toString("base64")}`,
    )
  })
})

describe("buildJiraTargetUrl", () => {
  it("joins the jira site url and api path safely", () => {
    expect(
      buildJiraTargetUrl("https://example.atlassian.net/", "/rest/api/3/myself"),
    ).toBe("https://example.atlassian.net/rest/api/3/myself")
  })
})

describe("proxyJiraRequest", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("forwards the request to jira cloud and returns the JSON payload", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ displayName: "Jun" })))
    vi.stubGlobal("fetch", fetchMock)

    const response = await proxyJiraRequest({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      path: "/rest/api/3/myself",
      method: "GET",
    })

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.atlassian.net/rest/api/3/myself",
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          Accept: "application/json",
          Authorization: `Basic ${Buffer.from("jun@example.com:jira-api-token").toString("base64")}`,
        }),
      }),
    )
    expect(response).toEqual({
      status: 200,
      payload: { displayName: "Jun" },
    })
  })

  it("returns jira error status and payload without hiding them", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ errorMessages: ["bad auth"] }), { status: 401 }),
      ),
    )

    const response = await proxyJiraRequest({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      path: "/rest/api/3/myself",
      method: "GET",
    })

    expect(response).toEqual({
      status: 401,
      payload: { errorMessages: ["bad auth"] },
    })
  })

  it("logs the jira target url and response status for debugging", async () => {
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => undefined)

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ errorMessages: ["gone"] }), { status: 410 }),
      ),
    )

    await proxyJiraRequest({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      path: "/rest/api/3/myself",
      method: "GET",
    })

    expect(infoSpy).toHaveBeenCalledWith(
      "[jira-proxy]",
      expect.objectContaining({
        method: "GET",
        targetUrl: "https://example.atlassian.net/rest/api/3/myself",
      }),
    )
    expect(infoSpy).toHaveBeenCalledWith(
      "[jira-proxy]",
      expect.objectContaining({
        status: 410,
        targetUrl: "https://example.atlassian.net/rest/api/3/myself",
      }),
    )
  })
})
