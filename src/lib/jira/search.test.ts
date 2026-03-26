import { searchIssues } from "./search"

describe("searchIssues", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("uses the enhanced jira search endpoint instead of the removed legacy search endpoint", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ issues: [] })))
    vi.stubGlobal("fetch", fetchMock)

    await searchIssues({
      siteUrl: "https://example.atlassian.net",
      email: "jun@example.com",
      apiToken: "jira-api-token",
      jql: "project = DEMO",
      fields: ["summary", "status"],
    })

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/jira",
      expect.objectContaining({
        body: JSON.stringify({
          siteUrl: "https://example.atlassian.net",
          email: "jun@example.com",
          apiToken: "jira-api-token",
          path: "/rest/api/3/search/jql",
          method: "POST",
          body: {
            jql: "project = DEMO",
            fields: ["summary", "status"],
            expand: "changelog",
            maxResults: 200,
          },
        }),
      }),
    )
  })
})
