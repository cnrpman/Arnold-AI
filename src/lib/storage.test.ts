import { loadStoredConfig, saveStoredConfig } from "./storage"

describe("storage", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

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

  it("returns null when stored JSON is malformed", () => {
    window.localStorage.setItem("sahara-weekly-review/config", "{")

    expect(loadStoredConfig()).toBeNull()
  })

  it("returns null when stored JSON has the wrong shape", () => {
    window.localStorage.setItem(
      "sahara-weekly-review/config",
      JSON.stringify([]),
    )

    expect(loadStoredConfig()).toBeNull()
  })
})
