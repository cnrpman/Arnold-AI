import { buildBearerAuthHeader, buildJiraApiUrl, jiraFetchJson } from "./client"

describe("buildBearerAuthHeader", () => {
  it("builds bearer auth from an access token", () => {
    expect(buildBearerAuthHeader("jira-access-token")).toBe("Bearer jira-access-token")
  })
})

describe("buildJiraApiUrl", () => {
  it("targets api.atlassian.com using the cloud id", () => {
    expect(buildJiraApiUrl("cloud-123", "/rest/api/3/myself")).toBe(
      "https://api.atlassian.com/ex/jira/cloud-123/rest/api/3/myself",
    )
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
        cloudId: "cloud-123",
        accessToken: "jira-access-token",
        path: "/rest/api/3/myself",
      }),
    ).rejects.toThrow("Jira request failed (401)")
  })
})
