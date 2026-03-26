import { validateInitiativeKey } from "./validation"

describe("validateInitiativeKey", () => {
  it("marks 404s as invalid keys", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({}), { status: 404 })),
    )

    await expect(
      validateInitiativeKey(
        {
          siteUrl: "https://example.atlassian.net",
          email: "jun@example.com",
          apiToken: "jira-api-token",
        },
        "BAD-1",
      ),
    ).resolves.toEqual({
      key: "BAD-1",
      state: "invalid",
      summary: "",
    })
  })

  it("rethrows non-404 Jira failures so follow-up can surface a stage error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({}), { status: 401 })),
    )

    await expect(
      validateInitiativeKey(
        {
          siteUrl: "https://example.atlassian.net",
          email: "jun@example.com",
          apiToken: "jira-api-token",
        },
        "ABC-1",
      ),
    ).rejects.toThrow("Jira request failed (401)")
  })
})
