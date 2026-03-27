import type { ReactNode } from "react"

import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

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

function formatSummaryDate(value: string) {
  return dayjs(value).tz(TIMEZONE).format("MMM D, HH:mm")
}

function toolbarPillTone(kind: "jira" | "llm", ready: boolean) {
  if (ready) {
    return kind === "jira"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-blue-200 bg-blue-50 text-blue-700"
  }

  return "border-slate-200 bg-white text-slate-600"
}

function ToolbarPill({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[12px] font-medium ${className}`}
    >
      {children}
    </span>
  )
}

type Props = {
  initiativeKeys: string[]
  validationState: Record<string, "valid" | "invalid" | "checking">
  start: string
  end: string
  jiraSiteUrl: string
  jiraEmail: string
  jiraApiToken: string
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
  onJiraFieldChange: (field: "jiraSiteUrl" | "jiraEmail" | "jiraApiToken", value: string) => void
  onLlmFieldChange: (field: "llmBaseUrl" | "llmModel" | "llmApiKey", value: string) => void
}

export function ConfigStrip({
  initiativeKeys,
  validationState,
  start,
  end,
  jiraSiteUrl,
  jiraEmail,
  jiraApiToken,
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
  const jiraSummaryLabel = jiraConnected
    ? "Jira validated"
    : jiraConfigured
      ? "Jira ready to validate"
      : "Jira missing credentials"
  const jiraPanelLabel = jiraConnected
    ? "Validated"
    : jiraConfigured
      ? "Ready"
      : "Missing"
  const llmSummaryLabel = llmReady ? "LLM configured" : "LLM missing credentials"
  const llmPanelLabel = llmReady ? "Configured" : "Missing"
  const initiativeSummary =
    initiativeKeys.length === 0
      ? "No initiatives selected"
      : `${initiativeKeys.length} initiative${initiativeKeys.length > 1 ? "s" : ""} selected`
  const windowSummary = `${formatSummaryDate(start)} -> ${formatSummaryDate(end)}`

  return (
    <section className="overflow-hidden rounded-[16px] border border-[#dfe1e6] bg-white shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
      <div className="flex flex-col gap-3 border-b border-[#ebecf0] bg-[#f4f5f7] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b778c]">
            Board
          </span>
          <ToolbarPill className="border-[#dfe1e6] bg-white text-[#172b4d]">
            {BOARD_SCOPE.label}
          </ToolbarPill>
          <ToolbarPill className="border-[#dfe1e6] bg-white text-[#42526e]">
            {initiativeSummary}
          </ToolbarPill>
          <ToolbarPill className="border-[#dfe1e6] bg-white text-[#42526e]">
            {formatWindowDuration(start, end)}
          </ToolbarPill>
          <ToolbarPill className="border-[#dfe1e6] bg-white text-[#42526e]">
            {windowSummary}
          </ToolbarPill>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ToolbarPill className={toolbarPillTone("jira", jiraConnected)}>
            {jiraSummaryLabel}
          </ToolbarPill>
          <ToolbarPill className={toolbarPillTone("llm", llmReady)}>
            {llmSummaryLabel}
          </ToolbarPill>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.95fr)] lg:items-start">
        <div
          data-testid="config-column-primary"
          className="divide-y divide-[#ebecf0] border-b border-[#ebecf0] lg:border-b-0 lg:border-r"
        >
          <section data-testid="config-section-initiatives" className="self-start p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b778c]">
                  Initiatives
                </p>
                <p className="mt-1 text-sm text-[#5e6c84]">
                  Paste issue keys to scope this follow-up run.
                </p>
              </div>
              <ToolbarPill className="border-[#dfe1e6] bg-[#f7f8f9] text-[#42526e]">
                {initiativeKeys.length}
              </ToolbarPill>
            </div>

            <div className="mt-3">
              <InitiativeTokenInput
                value={initiativeKeys}
                validationState={validationState}
                onChange={onInitiativeChange}
              />
            </div>
          </section>

          <section data-testid="config-section-jira" className="p-4">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b778c]">
                    Jira
                  </p>
                  <p className="mt-1 text-sm text-[#5e6c84]">Local auth via email and API token.</p>
                </div>
                <ToolbarPill className={toolbarPillTone("jira", jiraConnected)}>
                  {jiraPanelLabel}
                </ToolbarPill>
              </div>

              <div className="mt-3 grid gap-2">
                <Input
                  className="h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                  placeholder="https://example.atlassian.net"
                  value={jiraSiteUrl}
                  onChange={(event) => onJiraFieldChange("jiraSiteUrl", event.target.value)}
                />
                <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <Input
                    className="h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                    placeholder="Atlassian account email"
                    value={jiraEmail}
                    onChange={(event) => onJiraFieldChange("jiraEmail", event.target.value)}
                  />
                  <Input
                    className="h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                    placeholder="Jira API token"
                    type="password"
                    value={jiraApiToken}
                    onChange={(event) => onJiraFieldChange("jiraApiToken", event.target.value)}
                  />
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  className="h-10 rounded-[10px] bg-[#0c66e4] px-4 text-white shadow-none hover:bg-[#0055cc]"
                  onClick={() => void onValidateJira()}
                >
                  Validate Jira
                </Button>
                <p className="text-sm text-[#5e6c84]">{jiraCheckLabel}</p>
              </div>
            </div>
          </section>
        </div>

        <div data-testid="config-column-utility" className="divide-y divide-[#ebecf0]">
          <section data-testid="config-section-window" className="p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b778c]">
                Window
              </p>
              <p className="mt-1 text-sm text-[#5e6c84]">Current timezone: {TIMEZONE}</p>
            </div>

            <div className="mt-3 grid gap-3 xl:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#6b778c]">Start</label>
                <Input
                  className="mt-1 h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                  type="datetime-local"
                  value={toLocalDateTime(start)}
                  onChange={(event) => {
                    const nextValue = toStoredIso(event.target.value)

                    if (nextValue) {
                      onStartChange(nextValue)
                    }
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6b778c]">End</label>
                <Input
                  className="mt-1 h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                  type="datetime-local"
                  value={toLocalDateTime(end)}
                  onChange={(event) => {
                    const nextValue = toStoredIso(event.target.value)

                    if (nextValue) {
                      onEndChange(nextValue)
                    }
                  }}
                />
              </div>
            </div>
          </section>

          <section data-testid="config-section-llm" className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6b778c]">
                  LLM
                </p>
                <p className="mt-1 text-sm text-[#5e6c84]">Only used for meeting script generation.</p>
              </div>
              <ToolbarPill className={toolbarPillTone("llm", llmReady)}>
                {llmPanelLabel}
              </ToolbarPill>
            </div>

            <div className="mt-3 space-y-2">
              <Input
                className="h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                placeholder="https://api.example.com/v1"
                value={llmBaseUrl}
                onChange={(event) => onLlmFieldChange("llmBaseUrl", event.target.value)}
              />
              <Input
                className="h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                placeholder="gpt-4.1-mini"
                value={llmModel}
                onChange={(event) => onLlmFieldChange("llmModel", event.target.value)}
              />
              <Input
                className="h-10 rounded-[10px] border-[#dfe1e6] bg-white px-3 text-sm shadow-none"
                placeholder="LLM API key"
                type="password"
                value={llmApiKey}
                onChange={(event) => onLlmFieldChange("llmApiKey", event.target.value)}
              />
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}
