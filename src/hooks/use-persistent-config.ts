import { useEffect, useState } from "react"

import { getDefaultWindow } from "@/lib/time-window"
import { loadStoredConfig, saveStoredConfig, type StoredConfig } from "@/lib/storage"

const fallbackWindow = getDefaultWindow()

const DEFAULT_CONFIG: StoredConfig = {
  jiraSiteUrl: "",
  jiraClientId: "",
  jiraClientSecret: "",
  jiraCloudId: "",
  jiraAccessToken: "",
  jiraRefreshToken: "",
  jiraAccessTokenExpiresAt: "",
  initiativeKeys: [],
  start: fallbackWindow.start,
  end: fallbackWindow.end,
  llmBaseUrl: "",
  llmModel: "",
  llmApiKey: "",
  scriptLength: "normal",
  scriptTone: "plain",
}

export function usePersistentConfig() {
  const [config, setConfig] = useState<StoredConfig>(() => loadStoredConfig() ?? DEFAULT_CONFIG)

  useEffect(() => {
    saveStoredConfig(config)
  }, [config])

  return { config, setConfig }
}
