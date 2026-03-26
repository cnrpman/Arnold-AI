import { Button } from "@/components/ui/button"
import { buildIssueForest, type FollowUpIssue } from "@/features/follow-up/issue-tree"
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
    assignees: Array<{ name: string; prompt: string; tickets: FollowUpIssue[] }>
    changedInWindow: FollowUpIssue[]
    inProgressNow: FollowUpIssue[]
    invalidKeys?: string[]
    stageError: string | null
  }
  loading?: boolean
  runStatus: FollowUpRunStatus
  elapsedLabel?: string
  onRun?: () => Promise<void> | void
}) {
  const isEmpty =
    !result.stageError &&
    result.assignees.length === 0 &&
    result.changedInWindow.length === 0 &&
    result.inProgressNow.length === 0
  const changedRoots = buildIssueForest(result.changedInWindow)
  const inProgressRoots = buildIssueForest(result.inProgressNow)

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
      {isEmpty ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No tickets matched the current board scope, hierarchy query, and time window. Check the
          browser console logs for the exact JQL and counts.
        </div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Follow-up lane
        </p>
        <h2 className="mt-2 text-xl font-semibold">Ask by assignee</h2>
        <div className="mt-3 space-y-4">
          {result.assignees.map((assignee) => (
            <AssigneePromptCard
              key={assignee.name}
              name={assignee.name}
              prompt={assignee.prompt}
              tickets={assignee.tickets}
            />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Timeline lane
        </p>
        <h2 className="mt-2 text-xl font-semibold">Status changed in window</h2>
        <div className="mt-3 space-y-4">
          {changedRoots.map((root) => (
            <TicketCard key={root.key} node={root} />
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Active lane
        </p>
        <h2 className="mt-2 text-xl font-semibold">In Progress now</h2>
        <div className="mt-3 space-y-4">
          {inProgressRoots.map((root) => (
            <TicketCard key={root.key} node={root} />
          ))}
        </div>
      </section>
    </div>
  )
}
