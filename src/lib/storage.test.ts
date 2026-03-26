import { vi } from "vitest"

import { loadStoredConfig, saveStoredConfig } from "./storage"

describe("storage", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-03-26T10:00:00+08:00"))
    window.localStorage.clear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("round-trips config values", () => {
    saveStoredConfig({
      jiraSiteUrl: "https://example.atlassian.net",
      jiraClientId: "jira-client-id",
      jiraClientSecret: "jira-client-secret",
      jiraCloudId: "jira-cloud-id",
      jiraAccessToken: "jira-access-token",
      jiraRefreshToken: "jira-refresh-token",
      jiraAccessTokenExpiresAt: "2026-03-26T18:00:00+08:00",
      initiativeKeys: ["ABC-1", "ABC-2"],
      start: "2026-03-19T17:00:00+08:00",
      end: "2026-03-26T17:00:00+08:00",
      llmBaseUrl: "https://api.example.com/v1",
      llmModel: "gpt-4.1-mini",
      llmApiKey: "llm-token",
      scriptLength: "normal",
      scriptTone: "plain",
    })

    expect(loadStoredConfig()).toMatchObject({
      jiraClientId: "jira-client-id",
      jiraClientSecret: "jira-client-secret",
      jiraCloudId: "jira-cloud-id",
      jiraAccessToken: "jira-access-token",
      jiraRefreshToken: "jira-refresh-token",
      initiativeKeys: ["ABC-1", "ABC-2"],
    })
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

  it("normalizes legacy offset-less window values as Asia/Shanghai times", () => {
    window.localStorage.setItem(
      "sahara-weekly-review/config",
      JSON.stringify({
        initiativeKeys: ["ABC-1"],
        start: "2026-03-20T09:30",
        end: "2026-03-27T18:45",
      }),
    )

    expect(loadStoredConfig()).toMatchObject({
      initiativeKeys: ["ABC-1"],
      start: "2026-03-20T09:30:00+08:00",
      end: "2026-03-27T18:45:00+08:00",
    })
  })

  it("falls back to the default window when stored dates are blank or invalid", () => {
    window.localStorage.setItem(
      "sahara-weekly-review/config",
      JSON.stringify({
        start: "",
        end: "not-a-date",
      }),
    )

    expect(loadStoredConfig()).toMatchObject({
      start: "2026-03-19T17:00:00+08:00",
      end: "2026-03-26T17:00:00+08:00",
    })
  })
})
