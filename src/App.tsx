import { useState } from "react"

import { ConfigStrip } from "@/components/config-strip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePersistentConfig } from "@/hooks/use-persistent-config"
import { validateJiraConnection } from "@/lib/jira/validation"

function App() {
  const { config, setConfig } = usePersistentConfig()
  const [validationState] = useState<Record<string, "valid" | "invalid" | "checking">>({})
  const [jiraCheckLabel, setJiraCheckLabel] = useState("Not checked")
  const jiraReady = Boolean(config.jiraSiteUrl && config.jiraEmail && config.jiraApiToken)
  const llmReady = Boolean(config.llmBaseUrl && config.llmModel && config.llmApiKey)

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

  return (
    <main className="min-h-screen bg-[var(--app-canvas)] text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 px-6 py-8">
        <header className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm">
          <p className="text-sm font-medium uppercase tracking-[0.24em] text-teal-700">
            Sahara Board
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
            setConfig((current) => ({ ...current, initiativeKeys }))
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
            Run Follow-up to load owner prompts and ticket details.
          </TabsContent>

          <TabsContent
            value="meeting-script"
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            Generate a fresh meeting script after Jira is updated.
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}

export default App
