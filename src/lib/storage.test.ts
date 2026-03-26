import { loadStoredConfig, saveStoredConfig } from "./storage"

describe("storage", () => {
  it("round-trips config values", () => {
    saveStoredConfig({
      jiraSiteUrl: "https://example.atlassian.net",
      jiraEmail: "jun@example.com",
      jiraApiToken: "jira-token",
      initiativeKeys: ["ABC-1", "ABC-2"],
      start: "2026-03-19T17:00:00+08:00",
      end: "2026-03-26T17:00:00+08:00",
      llmBaseUrl: "https://api.example.com/v1",
      llmModel: "gpt-4.1-mini",
      llmApiKey: "llm-token",
      scriptLength: "normal",
      scriptTone: "plain",
    })

    expect(loadStoredConfig()?.initiativeKeys).toEqual(["ABC-1", "ABC-2"])
  })
})
