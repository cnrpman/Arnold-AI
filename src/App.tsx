import { useState } from "react"

import { ConfigStrip } from "@/components/config-strip"
import { FollowUpTab } from "@/components/follow-up-tab"
import { MeetingScriptTab } from "@/components/meeting-script-tab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BOARD_SCOPE } from "@/config/board-scope"
import { usePersistentConfig } from "@/hooks/use-persistent-config"
import { runMeetingScript } from "@/features/meeting-script/run-meeting-script"
import { runFollowUp } from "@/features/follow-up/run-follow-up"
import { validateJiraConnection } from "@/lib/jira/validation"

type FollowUpResult = Awaited<ReturnType<typeof runFollowUp>>

const EMPTY_FOLLOW_UP_RESULT: FollowUpResult = {
  assignees: [],
  doneInWindow: [],
  inProgressNow: [],
  invalidKeys: [],
  stageError: null,
}

function App() {
  const { config, setConfig } = usePersistentConfig()
  const [validationState, setValidationState] = useState<
    Record<string, "valid" | "invalid" | "checking">
  >({})
  const [jiraCheckLabel, setJiraCheckLabel] = useState("Not checked")
  const [followUpResult, setFollowUpResult] = useState<FollowUpResult>(EMPTY_FOLLOW_UP_RESULT)
  const [lastSuccessfulFollowUpResult, setLastSuccessfulFollowUpResult] =
    useState<FollowUpResult | null>(null)
  const [meetingScript, setMeetingScript] = useState("")
  const [followUpLoading, setFollowUpLoading] = useState(false)
  const [meetingScriptLoading, setMeetingScriptLoading] = useState(false)
  const jiraReady = Boolean(config.jiraSiteUrl && config.jiraEmail && config.jiraApiToken)
  const llmReady = Boolean(config.llmBaseUrl && config.llmModel && config.llmApiKey)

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

  async function handleValidateJira() {
    try {
      const me = await validateJiraConnection(
        config.jiraSiteUrl,
        config.jiraEmail,
        config.jiraApiToken,
      )

      setJiraCheckLabel(`Connected as ${me.displayName}`)
    } catch (error) {
      setJiraCheckLabel(error instanceof Error ? error.message : "Jira validation failed")
    }
  }

  async function handleRunFollowUp() {
    setFollowUpLoading(true)
    syncValidationState(config.initiativeKeys)

    try {
      const result = await runFollowUp({
        siteUrl: config.jiraSiteUrl,
        email: config.jiraEmail,
        token: config.jiraApiToken,
        initiativeKeys: config.initiativeKeys,
        start: config.start,
        end: config.end,
        baseJql: BOARD_SCOPE.baseJql,
        llmBaseUrl: config.llmBaseUrl,
        llmApiKey: config.llmApiKey,
        llmModel: config.llmModel,
      })

      setFollowUpResult(result)

      if (!result.stageError) {
        setValidationState(
          Object.fromEntries(
            config.initiativeKeys.map((key) => [
              key,
              result.invalidKeys.includes(key) ? "invalid" : "valid",
            ]),
          ),
        )
      }

      if (!result.stageError) {
        setLastSuccessfulFollowUpResult(result)
      }

      return result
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
        tickets: [...fresh.doneInWindow, ...fresh.inProgressNow].map((ticket) => ({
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
          jiraReady={jiraReady}
          llmBaseUrl={config.llmBaseUrl}
          llmModel={config.llmModel}
          llmApiKey={config.llmApiKey}
          llmReady={llmReady}
          jiraCheckLabel={jiraCheckLabel}
          onInitiativeChange={(initiativeKeys) =>
            {
              syncValidationState(initiativeKeys)
              setConfig((current) => ({ ...current, initiativeKeys }))
            }
          }
          onStartChange={(start) => setConfig((current) => ({ ...current, start }))}
          onEndChange={(end) => setConfig((current) => ({ ...current, end }))}
          onValidateJira={handleValidateJira}
          onJiraFieldChange={(field, value) =>
            setConfig((current) => ({ ...current, [field]: value }))
          }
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
