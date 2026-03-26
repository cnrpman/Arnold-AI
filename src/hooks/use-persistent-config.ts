import { useEffect, useState } from "react"

import { getDefaultWindow } from "@/lib/time-window"
import { loadStoredConfig, saveStoredConfig, type StoredConfig } from "@/lib/storage"

function createDefaultConfig(): StoredConfig {
  const fallbackWindow = getDefaultWindow()

  return {
    jiraSiteUrl: "",
    jiraEmail: "",
    jiraApiToken: "",
    initiativeKeys: [],
    start: fallbackWindow.start,
    end: fallbackWindow.end,
    llmBaseUrl: "",
    llmModel: "",
    llmApiKey: "",
    scriptLength: "normal",
    scriptTone: "plain",
  }
}

export function usePersistentConfig() {
  const [config, setConfig] = useState<StoredConfig>(() => loadStoredConfig() ?? createDefaultConfig())

  useEffect(() => {
    saveStoredConfig(config)
  }, [config])

  return { config, setConfig }
}
