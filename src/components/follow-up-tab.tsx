import { Button } from "@/components/ui/button"
import { type FollowUpRunStatus } from "@/features/follow-up/progress"

import { AssigneePromptCard } from "./assignee-prompt-card"
import { ErrorBanner } from "./error-banner"
import { FollowUpRunStatusStrip } from "./follow-up-run-status"
import { TicketCard } from "./ticket-card"

export function FollowUpTab({
  result,
  loading,
  runStatus,
  elapsedLabel,
  onRun,
}: {
  result: {
    assignees: Array<{ name: string; prompt: string; tickets?: Array<{ key: string }> }>
    doneInWindow: Array<any>
    inProgressNow: Array<any>
    invalidKeys?: string[]
    stageError: string | null
  }
  loading?: boolean
  runStatus: FollowUpRunStatus
  elapsedLabel?: string
  onRun?: () => Promise<void> | void
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Follow-up</h1>
        <Button onClick={() => void onRun?.()} disabled={loading}>
          {loading ? "Running..." : "Run Follow-up"}
        </Button>
      </div>
      <FollowUpRunStatusStrip runStatus={runStatus} elapsedLabel={elapsedLabel} />
      {result.stageError ? <ErrorBanner message={result.stageError} /> : null}
      {result.invalidKeys?.length ? (
        <ErrorBanner message={`Ignored invalid initiatives: ${result.invalidKeys.join(", ")}`} />
      ) : null}

      <section>
        <h2 className="text-xl font-semibold">Ask by assignee</h2>
        <div className="mt-3 space-y-3">
          {result.assignees.map((assignee) => (
            <AssigneePromptCard key={assignee.name} name={assignee.name} prompt={assignee.prompt} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Done in window</h2>
        <div className="mt-3 space-y-3">
          {result.doneInWindow.map((issue) => (
            <TicketCard key={issue.key} issue={issue} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">In Progress now</h2>
        <div className="mt-3 space-y-3">
          {result.inProgressNow.map((issue) => (
            <TicketCard key={issue.key} issue={issue} />
          ))}
        </div>
      </section>
    </div>
  )
}
