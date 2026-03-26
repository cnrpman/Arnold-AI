import { useEffect, useState } from "react"

import { ConfigStrip } from "@/components/config-strip"
import { FollowUpTab } from "@/components/follow-up-tab"
import { MeetingScriptTab } from "@/components/meeting-script-tab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BOARD_SCOPE } from "@/config/board-scope"
import {
  createIdleFollowUpRunStatus,
  createRunningFollowUpRunStatus,
  type FollowUpRunStatus,
} from "@/features/follow-up/progress"
import { runFollowUp } from "@/features/follow-up/run-follow-up"
import { runMeetingScript } from "@/features/meeting-script/run-meeting-script"
import { usePersistentConfig } from "@/hooks/use-persistent-config"
import { validateJiraConnection } from "@/lib/jira/validation"

type FollowUpResult = Awaited<ReturnType<typeof runFollowUp>>

const EMPTY_FOLLOW_UP_RESULT: FollowUpResult = {
  assignees: [],
  changedInWindow: [],
  inProgressNow: [],
  invalidKeys: [],
  stageError: null,
}

function formatElapsed(startedAt: number | null, finishedAt: number | null) {
  if (startedAt === null) {
    return undefined
  }

  const end = finishedAt ?? Date.now()
  const seconds = Math.max(Math.round((end - startedAt) / 1000), 0)
  return `${seconds}s`
}

function App() {
  const { config, setConfig } = usePersistentConfig()
  const [validationState, setValidationState] = useState<
    Record<string, "valid" | "invalid" | "checking">
  >({})
  const [jiraCheckLabel, setJiraCheckLabel] = useState("Not checked")
  const [jiraConnected, setJiraConnected] = useState(false)
  const [followUpResult, setFollowUpResult] = useState<FollowUpResult>(EMPTY_FOLLOW_UP_RESULT)
  const [lastSuccessfulFollowUpResult, setLastSuccessfulFollowUpResult] =
    useState<FollowUpResult | null>(null)
  const [meetingScript, setMeetingScript] = useState("")
  const [followUpLoading, setFollowUpLoading] = useState(false)
  const [meetingScriptLoading, setMeetingScriptLoading] = useState(false)
  const [followUpRunStatus, setFollowUpRunStatus] = useState<FollowUpRunStatus>(
    createIdleFollowUpRunStatus(),
  )
  const [followUpNow, setFollowUpNow] = useState(() => Date.now())
  const jiraConfigured = Boolean(
    config.jiraSiteUrl && config.jiraEmail && config.jiraApiToken,
  )
  const llmReady = Boolean(config.llmBaseUrl && config.llmModel && config.llmApiKey)

  useEffect(() => {
    if (followUpRunStatus.state !== "running") {
      return
    }

    const timer = window.setInterval(() => {
      setFollowUpNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [followUpRunStatus.state])

  function syncValidationState(
    initiativeKeys: string[],
    fallbackState: "valid" | "invalid" | "checking" = "checking",
  ) {
    setValidationState((current) =>
      Object.fromEntries(
        initiativeKeys.map((key) => [key, current[key] ?? fallbackState]),
      ),
    )
  }

  function handleJiraFieldChange(
    field: "jiraSiteUrl" | "jiraEmail" | "jiraApiToken",
    value: string,
  ) {
    setConfig((current) => ({
      ...current,
      [field]: value,
    }))
    setJiraConnected(false)
    setJiraCheckLabel("Not checked")
  }

  async function handleValidateJira() {
    if (!jiraConfigured) {
      setJiraConnected(false)
      setJiraCheckLabel("Missing Jira settings")
      return
    }

    try {
      const me = await validateJiraConnection({
        siteUrl: config.jiraSiteUrl,
        email: config.jiraEmail,
        apiToken: config.jiraApiToken,
      })

      setJiraConnected(true)
      setJiraCheckLabel(`Connected as ${me.displayName}`)
    } catch (error) {
      setJiraConnected(false)
      setJiraCheckLabel(error instanceof Error ? error.message : "Jira validation failed")
    }
  }

  async function handleRunFollowUp() {
    setFollowUpLoading(true)
    syncValidationState(config.initiativeKeys)
    const startedAt = Date.now()
    setFollowUpNow(startedAt)
    setFollowUpRunStatus(createRunningFollowUpRunStatus("validatingInitiatives", startedAt))

    try {
      const result = await runFollowUp({
        siteUrl: config.jiraSiteUrl,
        email: config.jiraEmail,
        apiToken: config.jiraApiToken,
        initiativeKeys: config.initiativeKeys,
        start: config.start,
        end: config.end,
        baseJql: BOARD_SCOPE.baseJql,
        llmBaseUrl: config.llmBaseUrl,
        llmApiKey: config.llmApiKey,
        llmModel: config.llmModel,
        onProgress: (status) => {
          setFollowUpNow(Date.now())
          setFollowUpRunStatus(status)
        },
      })

      setFollowUpResult(result)

      if (result.stageError) {
        setFollowUpRunStatus((current) =>
          current.state === "failed"
            ? current
            : {
                state: "failed",
                stage: current.stage,
                startedAt: current.startedAt ?? startedAt,
                finishedAt: Date.now(),
                errorMessage: result.stageError,
              },
        )
        return result
      }

      setFollowUpRunStatus((current) =>
        current.state === "success"
          ? current
          : {
              state: "success",
              stage: "done",
              startedAt: current.startedAt ?? startedAt,
              finishedAt: Date.now(),
              errorMessage: null,
            },
      )

      setValidationState(
        Object.fromEntries(
          config.initiativeKeys.map((key) => [
            key,
            result.invalidKeys.includes(key) ? "invalid" : "valid",
          ]),
        ),
      )
      setJiraConnected(true)
      setJiraCheckLabel("Follow-up loaded")
      setLastSuccessfulFollowUpResult(result)

      return result
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to run follow-up"
      const fallback = {
        assignees: [],
        changedInWindow: [],
        inProgressNow: [],
        invalidKeys: [],
        stageError: message,
      }

      setJiraConnected(false)
      setFollowUpResult(fallback)
      setFollowUpRunStatus((current) => ({
        state: "failed",
        stage: current.stage,
        startedAt: current.startedAt ?? startedAt,
        finishedAt: Date.now(),
        errorMessage: message,
      }))
      return fallback
    } finally {
      setFollowUpLoading(false)
    }
  }

  async function handleGenerateScript() {
    setMeetingScriptLoading(true)

    try {
      const fresh = await handleRunFollowUp()

      if (fresh.stageError) {
        setMeetingScript(`无法生成会议稿：${fresh.stageError}`)
        return
      }

      const response = await runMeetingScript({
        baseUrl: config.llmBaseUrl,
        apiKey: config.llmApiKey,
        model: config.llmModel,
        length: config.scriptLength,
        tone: config.scriptTone,
        tickets: [...fresh.changedInWindow, ...fresh.inProgressNow].map((ticket) => ({
          key: ticket.key,
          summary: ticket.summary,
          status: ticket.status,
          notes: ticket.comments.map((comment) => comment.bodyText),
        })),
      })

      setMeetingScript(response.choices?.[0]?.message?.content?.trim() ?? "")
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : lastSuccessfulFollowUpResult
            ? "请检查 LLM 配置。"
            : "生成会议稿失败"

      setMeetingScript(`无法生成会议稿：${message}`)
    } finally {
      setMeetingScriptLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-[var(--app-canvas)] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-8">
        <header className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-teal-700">
            {BOARD_SCOPE.label}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Sahara Weekly Review
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            A lightweight localhost tool for Jira follow-up and meeting prep.
          </p>
        </header>

        <ConfigStrip
          initiativeKeys={config.initiativeKeys}
          validationState={validationState}
          start={config.start}
          end={config.end}
          jiraSiteUrl={config.jiraSiteUrl}
          jiraEmail={config.jiraEmail}
          jiraApiToken={config.jiraApiToken}
          jiraConfigured={jiraConfigured}
          jiraConnected={jiraConnected}
          llmBaseUrl={config.llmBaseUrl}
          llmModel={config.llmModel}
          llmApiKey={config.llmApiKey}
          llmReady={llmReady}
          jiraCheckLabel={jiraCheckLabel}
          onInitiativeChange={(initiativeKeys) => {
            syncValidationState(initiativeKeys)
            setConfig((current) => ({ ...current, initiativeKeys }))
          }}
          onStartChange={(start) => setConfig((current) => ({ ...current, start }))}
          onEndChange={(end) => setConfig((current) => ({ ...current, end }))}
          onValidateJira={handleValidateJira}
          onJiraFieldChange={handleJiraFieldChange}
          onLlmFieldChange={(field, value) =>
            setConfig((current) => ({ ...current, [field]: value }))
          }
        />

        <Tabs defaultValue="follow-up" className="flex flex-1 flex-col gap-4">
          <TabsList className="w-fit rounded-full bg-white/90 p-1 shadow-sm">
            <TabsTrigger value="follow-up">Follow-up</TabsTrigger>
            <TabsTrigger value="meeting-script">Meeting Script</TabsTrigger>
          </TabsList>

          <TabsContent
            value="follow-up"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <FollowUpTab
              result={followUpResult}
              loading={followUpLoading}
              runStatus={followUpRunStatus}
              elapsedLabel={formatElapsed(
                followUpRunStatus.startedAt,
                followUpRunStatus.finishedAt ?? followUpNow,
              )}
              onRun={() => {
                void handleRunFollowUp()
              }}
            />
          </TabsContent>

          <TabsContent
            value="meeting-script"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <MeetingScriptTab
              length={config.scriptLength}
              tone={config.scriptTone}
              output={meetingScript}
              loading={meetingScriptLoading}
              onGenerate={handleGenerateScript}
              onLengthChange={(scriptLength) =>
                setConfig((current) => ({ ...current, scriptLength }))
              }
              onToneChange={(scriptTone) => setConfig((current) => ({ ...current, scriptTone }))}
            />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}

export default App
