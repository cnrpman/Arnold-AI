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

export function loadStoredConfig(): StoredConfig | null {
  const raw = window.localStorage.getItem(STORAGE_KEY)

  return raw ? (JSON.parse(raw) as StoredConfig) : null
}

export function saveStoredConfig(config: StoredConfig) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}
