import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import { BOARD_SCOPE } from "@/config/board-scope"
import { formatWindowDuration } from "@/lib/time-window"

import { InitiativeTokenInput } from "./initiative-token-input"

const TIMEZONE = BOARD_SCOPE.timezone

dayjs.extend(utc)
dayjs.extend(timezone)

function toLocalDateTime(value: string) {
  return value ? dayjs(value).tz(TIMEZONE).format("YYYY-MM-DDTHH:mm") : ""
}

function toStoredIso(value: string) {
  return value ? dayjs.tz(value, TIMEZONE).format() : ""
}

type Props = {
  initiativeKeys: string[]
  validationState: Record<string, "valid" | "invalid" | "checking">
  start: string
  end: string
  jiraSiteUrl: string
  jiraClientId: string
  jiraClientSecret: string
  jiraConfigured: boolean
  jiraConnected: boolean
  llmBaseUrl: string
  llmModel: string
  llmApiKey: string
  llmReady: boolean
  jiraCheckLabel: string
  onInitiativeChange: (tokens: string[]) => void
  onStartChange: (value: string) => void
  onEndChange: (value: string) => void
  onValidateJira: () => Promise<void> | void
  onJiraFieldChange: (field: "jiraSiteUrl" | "jiraClientId" | "jiraClientSecret", value: string) => void
  onLlmFieldChange: (field: "llmBaseUrl" | "llmModel" | "llmApiKey", value: string) => void
}

export function ConfigStrip({
  initiativeKeys,
  validationState,
  start,
  end,
  jiraSiteUrl,
  jiraClientId,
  jiraClientSecret,
  jiraConfigured,
  jiraConnected,
  llmBaseUrl,
  llmModel,
  llmApiKey,
  llmReady,
  jiraCheckLabel,
  onInitiativeChange,
  onStartChange,
  onEndChange,
  onValidateJira,
  onJiraFieldChange,
  onLlmFieldChange,
}: Props) {
  return (
    <section className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-6">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Board</p>
        <p className="mt-2 font-medium text-slate-900">{BOARD_SCOPE.label}</p>
      </div>
      <div className="md:col-span-2">
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Initiatives</p>
        <div className="mt-2">
          <InitiativeTokenInput
            value={initiativeKeys}
            validationState={validationState}
            onChange={onInitiativeChange}
          />
        </div>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Window</p>
        <label className="mt-2 block text-xs text-slate-500">Start</label>
        <Input
          className="mt-1 rounded-xl border-slate-200 px-3 py-2 text-sm"
          type="datetime-local"
          value={toLocalDateTime(start)}
          onChange={(event) => {
            const nextValue = toStoredIso(event.target.value)

            if (nextValue) {
              onStartChange(nextValue)
            }
          }}
        />
        <label className="mt-3 block text-xs text-slate-500">End</label>
        <Input
          className="mt-1 rounded-xl border-slate-200 px-3 py-2 text-sm"
          type="datetime-local"
          value={toLocalDateTime(end)}
          onChange={(event) => {
            const nextValue = toStoredIso(event.target.value)

            if (nextValue) {
              onEndChange(nextValue)
            }
          }}
        />
        <p className="mt-3 text-sm text-slate-700">{formatWindowDuration(start, end)}</p>
        <p className="mt-2 text-xs text-slate-500">
          Jira:{" "}
          {jiraConnected ? "connected" : jiraConfigured ? "ready to connect" : "missing oauth settings"}{" "}
          · LLM:{" "}
          {llmReady ? "configured" : "missing credentials"}
        </p>
        <div className="mt-4 flex items-center gap-3">
          <Button type="button" variant="outline" onClick={() => void onValidateJira()}>
            {jiraConnected ? "Reconnect Jira" : "Connect Jira"}
          </Button>
          <p className="text-xs text-slate-500">{jiraCheckLabel}</p>
        </div>
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">Jira OAuth</p>
        <Input
          className="mt-2 rounded-xl border-slate-200 px-3 py-2 text-sm"
          placeholder="https://example.atlassian.net"
          value={jiraSiteUrl}
          onChange={(event) => onJiraFieldChange("jiraSiteUrl", event.target.value)}
        />
        <Input
          className="mt-2 rounded-xl border-slate-200 px-3 py-2 text-sm"
          placeholder="Atlassian OAuth client ID"
          value={jiraClientId}
          onChange={(event) => onJiraFieldChange("jiraClientId", event.target.value)}
        />
        <Input
          className="mt-2 rounded-xl border-slate-200 px-3 py-2 text-sm"
          placeholder="Atlassian OAuth client secret"
          type="password"
          value={jiraClientSecret}
          onChange={(event) => onJiraFieldChange("jiraClientSecret", event.target.value)}
        />
      </div>
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">LLM</p>
        <Input
          className="mt-2 rounded-xl border-slate-200 px-3 py-2 text-sm"
          placeholder="https://api.example.com/v1"
          value={llmBaseUrl}
          onChange={(event) => onLlmFieldChange("llmBaseUrl", event.target.value)}
        />
        <Input
          className="mt-2 rounded-xl border-slate-200 px-3 py-2 text-sm"
          placeholder="gpt-4.1-mini"
          value={llmModel}
          onChange={(event) => onLlmFieldChange("llmModel", event.target.value)}
        />
        <Input
          className="mt-2 rounded-xl border-slate-200 px-3 py-2 text-sm"
          placeholder="LLM API key"
          type="password"
          value={llmApiKey}
          onChange={(event) => onLlmFieldChange("llmApiKey", event.target.value)}
        />
      </div>
    </section>
  )
}
