import { Button } from "@/components/ui/button"

import { ErrorBanner } from "./error-banner"
import { TicketCard } from "./ticket-card"

export function FollowUpTab({
  result,
  loading,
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
      {result.stageError ? <ErrorBanner message={result.stageError} /> : null}
      {result.invalidKeys?.length ? (
        <ErrorBanner message={`Ignored invalid initiatives: ${result.invalidKeys.join(", ")}`} />
      ) : null}

      <section>
        <h2 className="text-xl font-semibold">Ask by assignee</h2>
        <div className="mt-3 space-y-3">
          {result.assignees.map((assignee) => (
            <article
              key={assignee.name}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <p className="font-medium text-slate-900">{assignee.name}</p>
              <pre className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                {assignee.prompt}
              </pre>
            </article>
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
