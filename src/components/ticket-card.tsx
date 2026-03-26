import { ExternalLink } from "lucide-react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

export function TicketCard({
  issue,
}: {
  issue: {
    key: string
    summary: string
    assignee?: string
    status?: string
    jiraUrl: string
    comments: Array<{ id: string; bodyText: string }>
  }
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-slate-900">{issue.key}</p>
          <p className="mt-1 text-sm text-slate-600">{issue.summary}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {issue.assignee ? <span>Owner: {issue.assignee}</span> : null}
            {issue.status ? <span>Status: {issue.status}</span> : null}
          </div>
        </div>
        <a href={issue.jiraUrl} target="_blank" rel="noreferrer" className="text-slate-500">
          <ExternalLink className="h-4 w-4" />
        </a>
      </div>
      <Collapsible className="mt-3">
        <CollapsibleTrigger className="text-sm font-medium text-teal-700">
          Show comments
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3 space-y-3">
          {issue.comments.map((comment) => (
            <pre
              key={comment.id}
              className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs text-slate-700"
            >
              {comment.bodyText}
            </pre>
          ))}
        </CollapsibleContent>
      </Collapsible>
    </article>
  )
}
