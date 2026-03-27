import { Button } from "@/components/ui/button"
import {
  buildIssueForest,
  mergeIssuesForDisplay,
  type FollowUpIssue,
} from "@/features/follow-up/issue-tree"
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
  const workItems = mergeIssuesForDisplay(result.changedInWindow, result.inProgressNow)
  const assigneeCount = result.assignees.length
  const workItemCount = workItems.length
  const isEmpty =
    !result.stageError &&
    result.assignees.length === 0 &&
    workItems.length === 0
  const workItemRoots = buildIssueForest(workItems)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172b4d]">Follow-up</h1>
          <p className="mt-1 text-sm text-[#5e6c84]">
            Review the assignee prompts first, then walk the tree in board order.
          </p>
        </div>
        <Button
          className="bg-[#0c66e4] text-white hover:bg-[#0055cc]"
          onClick={() => void onRun?.()}
          disabled={loading}
        >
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

      <section className="overflow-hidden rounded-[16px] border border-[#dfe1e6] bg-[#f7f8f9]">
        <div className="flex items-center justify-between gap-3 border-b border-[#ebecf0] px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6b778c]">
              Follow-up lane
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[#172b4d]">Ask by assignee</h2>
          </div>
          <span className="inline-flex items-center rounded-full border border-[#dfe1e6] bg-white px-2.5 py-1 text-xs font-medium text-[#42526e]">
            {assigneeCount} assignee{assigneeCount === 1 ? "" : "s"}
          </span>
        </div>
        <div className="space-y-4 p-4">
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

      <section className="overflow-hidden rounded-[16px] border border-[#dfe1e6] bg-[#f7f8f9]">
        <div className="flex items-center justify-between gap-3 border-b border-[#ebecf0] px-4 py-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#6b778c]">
              Unified lane
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[#172b4d]">Work items</h2>
          </div>
          <span className="inline-flex items-center rounded-full border border-[#dfe1e6] bg-white px-2.5 py-1 text-xs font-medium text-[#42526e]">
            {workItemCount} work item{workItemCount === 1 ? "" : "s"}
          </span>
        </div>
        <div className="space-y-4 p-4">
          {workItemRoots.map((root) => (
            <TicketCard key={root.key} node={root} />
          ))}
        </div>
      </section>
    </div>
  )
}
