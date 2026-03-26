import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

import { getDefaultWindow } from "@/lib/time-window"

export type StoredConfig = {
  jiraSiteUrl: string
  jiraClientId: string
  jiraClientSecret: string
  jiraCloudId: string
  jiraAccessToken: string
  jiraRefreshToken: string
  jiraAccessTokenExpiresAt: string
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
const ZONE = "Asia/Shanghai"
const OFFSET_PATTERN = /(?:Z|[+-]\d{2}:\d{2})$/i
const LOCAL_DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/

dayjs.extend(utc)
dayjs.extend(timezone)

function normalizeWindowValue(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.trim()) {
    return fallback
  }

  const trimmed = value.trim()
  const parsed = OFFSET_PATTERN.test(trimmed)
    ? dayjs(trimmed)
    : LOCAL_DATE_TIME_PATTERN.test(trimmed)
      ? dayjs.tz(trimmed, ZONE)
      : null

  return parsed?.isValid() ? parsed.format() : fallback
}

function sanitizeStoredConfig(value: unknown): StoredConfig | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null
  }

  const config = value as Record<string, unknown>
  const fallbackWindow = getDefaultWindow()

  return {
    jiraSiteUrl: typeof config.jiraSiteUrl === "string" ? config.jiraSiteUrl : "",
    jiraClientId: typeof config.jiraClientId === "string" ? config.jiraClientId : "",
    jiraClientSecret:
      typeof config.jiraClientSecret === "string" ? config.jiraClientSecret : "",
    jiraCloudId: typeof config.jiraCloudId === "string" ? config.jiraCloudId : "",
    jiraAccessToken: typeof config.jiraAccessToken === "string" ? config.jiraAccessToken : "",
    jiraRefreshToken:
      typeof config.jiraRefreshToken === "string" ? config.jiraRefreshToken : "",
    jiraAccessTokenExpiresAt:
      typeof config.jiraAccessTokenExpiresAt === "string"
        ? normalizeWindowValue(config.jiraAccessTokenExpiresAt, "")
        : "",
    initiativeKeys:
      Array.isArray(config.initiativeKeys) &&
      config.initiativeKeys.every((token) => typeof token === "string")
        ? config.initiativeKeys
        : [],
    start: normalizeWindowValue(config.start, fallbackWindow.start),
    end: normalizeWindowValue(config.end, fallbackWindow.end),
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
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}
