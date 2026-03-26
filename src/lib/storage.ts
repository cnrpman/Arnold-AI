export type StoredConfig = {
  jiraSiteUrl: string
  jiraEmail: string
  jiraApiToken: string
  initiativeKeys: string[]
  start: string
  end: string
  llmBaseUrl: string
  llmModel: string
  llmApiKey: string
  scriptLength: "short" | "normal" | "detailed"
  scriptTone: "plain" | "slightly-polished"
}

const STORAGE_KEY = "sahara-weekly-review/config"

function isStoredConfig(value: unknown): value is StoredConfig {
  if (!value || typeof value !== "object") {
    return false
  }

  const config = value as Record<string, unknown>

  return (
    typeof config.jiraSiteUrl === "string" &&
    typeof config.jiraEmail === "string" &&
    typeof config.jiraApiToken === "string" &&
    Array.isArray(config.initiativeKeys) &&
    config.initiativeKeys.every((token) => typeof token === "string") &&
    typeof config.start === "string" &&
    typeof config.end === "string" &&
    typeof config.llmBaseUrl === "string" &&
    typeof config.llmModel === "string" &&
    typeof config.llmApiKey === "string" &&
    ["short", "normal", "detailed"].includes(String(config.scriptLength)) &&
    ["plain", "slightly-polished"].includes(String(config.scriptTone))
  )
}

export function loadStoredConfig(): StoredConfig | null {
  const raw = window.localStorage.getItem(STORAGE_KEY)

  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as unknown

    return isStoredConfig(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveStoredConfig(config: StoredConfig) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}
