import { buildAuthHeader, jiraFetchJson } from "./client"

describe("buildAuthHeader", () => {
  it("builds basic auth from email and token", () => {
    expect(buildAuthHeader("jun@example.com", "jira-token")).toMatch(/^Basic /)
  })
})

describe("jiraFetchJson", () => {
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
        token: "jira-token",
        path: "/rest/api/3/myself",
      }),
    ).rejects.toThrow("Jira request failed (401)")
  })
})
