import dayjs from "dayjs"
import utc from "dayjs/plugin/utc"
import timezone from "dayjs/plugin/timezone"

import { Badge } from "@/components/ui/badge"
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

function summaryBadgeTone(kind: "jira" | "llm", ready: boolean) {
  if (ready) {
    return kind === "jira"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : "border-blue-200 bg-blue-50 text-blue-700"
  }

  return "border-slate-200 bg-slate-100 text-slate-600"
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

  return (
    <section className="space-y-4 rounded-[30px] border border-slate-200 bg-[linear-gradient(180deg,#fcfdff_0%,#f7f9fc_100%)] p-4 shadow-[0_1px_3px_rgba(9,30,66,0.08)]">
      <div className="grid gap-3 xl:grid-cols-[220px_minmax(0,1.9fr)_230px_260px]">
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Board
          </p>
          <p className="mt-2 text-lg font-semibold text-slate-900">{BOARD_SCOPE.label}</p>
          <p className="mt-1 text-sm text-slate-500">Fixed scope for this localhost workspace.</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Initiatives
              </p>
              <p className="mt-1 text-sm text-slate-500">{initiativeSummary}</p>
            </div>
            <Badge
              variant="outline"
              className="rounded-full border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600"
            >
              {initiativeKeys.length}
            </Badge>
          </div>
          <div className="mt-3">
            <InitiativeTokenInput
              value={initiativeKeys}
              validationState={validationState}
              onChange={onInitiativeChange}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Window summary
          </p>
          <p className="mt-2 text-xl font-semibold tracking-tight text-slate-900">
            {formatWindowDuration(start, end)}
          </p>
          <div className="mt-2 space-y-1 text-sm text-slate-500">
            <p>{formatSummaryDate(start)}</p>
            <p>to {formatSummaryDate(end)}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            Connection status
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${summaryBadgeTone("jira", jiraConnected)}`}
            >
              {jiraSummaryLabel}
            </Badge>
            <Badge
              variant="outline"
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${summaryBadgeTone("llm", llmReady)}`}
            >
              {llmSummaryLabel}
            </Badge>
          </div>
        </div>
      </div>

      <div className="grid gap-3 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Window
              </p>
              <p className="mt-1 text-sm text-slate-500">Stored in {TIMEZONE}.</p>
            </div>
            <Badge
              variant="outline"
              className="rounded-full border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600"
            >
              {formatWindowDuration(start, end)}
            </Badge>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-500">Start</label>
              <Input
                className="mt-1 rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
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
              <label className="block text-xs font-medium text-slate-500">End</label>
              <Input
                className="mt-1 rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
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

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Jira
              </p>
              <p className="mt-1 text-sm text-slate-500">Local auth via email and API token.</p>
            </div>
            <Badge
              variant="outline"
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${summaryBadgeTone("jira", jiraConnected)}`}
            >
              {jiraPanelLabel}
            </Badge>
          </div>

          <div className="mt-4 space-y-2">
            <Input
              className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
              placeholder="https://example.atlassian.net"
              value={jiraSiteUrl}
              onChange={(event) => onJiraFieldChange("jiraSiteUrl", event.target.value)}
            />
            <Input
              className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
              placeholder="Atlassian account email"
              value={jiraEmail}
              onChange={(event) => onJiraFieldChange("jiraEmail", event.target.value)}
            />
            <Input
              className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
              placeholder="Jira API token"
              type="password"
              value={jiraApiToken}
              onChange={(event) => onJiraFieldChange("jiraApiToken", event.target.value)}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" onClick={() => void onValidateJira()}>
              Validate Jira
            </Button>
            <p className="text-sm text-slate-500">{jiraCheckLabel}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                LLM
              </p>
              <p className="mt-1 text-sm text-slate-500">Only used for meeting script generation.</p>
            </div>
            <Badge
              variant="outline"
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${summaryBadgeTone("llm", llmReady)}`}
            >
              {llmPanelLabel}
            </Badge>
          </div>

          <div className="mt-4 space-y-2">
            <Input
              className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
              placeholder="https://api.example.com/v1"
              value={llmBaseUrl}
              onChange={(event) => onLlmFieldChange("llmBaseUrl", event.target.value)}
            />
            <Input
              className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
              placeholder="gpt-4.1-mini"
              value={llmModel}
              onChange={(event) => onLlmFieldChange("llmModel", event.target.value)}
            />
            <Input
              className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2 text-sm shadow-none"
              placeholder="LLM API key"
              type="password"
              value={llmApiKey}
              onChange={(event) => onLlmFieldChange("llmApiKey", event.target.value)}
            />
          </div>
        </section>
      </div>
    </section>
  )
}
