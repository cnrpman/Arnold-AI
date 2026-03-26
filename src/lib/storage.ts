import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

import { getDefaultWindow } from "@/lib/time-window"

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

dayjs.extend(utc)
dayjs.extend(timezone)

function sanitizeStoredConfig(value: unknown): StoredConfig | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null
  }

  const config = value as Record<string, unknown>
  const fallbackWindow = getDefaultWindow()

  return {
    jiraSiteUrl: typeof config.jiraSiteUrl === "string" ? config.jiraSiteUrl : "",
    jiraEmail: typeof config.jiraEmail === "string" ? config.jiraEmail : "",
    jiraApiToken: typeof config.jiraApiToken === "string" ? config.jiraApiToken : "",
    initiativeKeys:
      Array.isArray(config.initiativeKeys) &&
      config.initiativeKeys.every((token) => typeof token === "string")
        ? config.initiativeKeys
        : [],
    start: fallbackWindow.start,
    end: fallbackWindow.end,
    llmBaseUrl: typeof config.llmBaseUrl === "string" ? config.llmBaseUrl : "",
    llmModel: typeof config.llmModel === "string" ? config.llmModel : "",
    llmApiKey: typeof config.llmApiKey === "string" ? config.llmApiKey : "",
    scriptLength:
      config.scriptLength === "short" ||
      config.scriptLength === "normal" ||
      config.scriptLength === "detailed"
        ? config.scriptLength
        : "normal",
    scriptTone:
      config.scriptTone === "plain" || config.scriptTone === "slightly-polished"
        ? config.scriptTone
        : "plain",
  }
}

export function loadStoredConfig(): StoredConfig | null {
  const raw = window.localStorage.getItem(STORAGE_KEY)

  if (!raw) {
    return null
  }

  try {
    const parsed = JSON.parse(raw) as unknown

    return sanitizeStoredConfig(parsed)
  } catch {
    return null
  }
}

export function saveStoredConfig(config: StoredConfig) {
  const { start: _start, end: _end, ...persisted } = config
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
}
