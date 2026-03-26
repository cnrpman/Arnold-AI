import { Button } from "@/components/ui/button"
import { type FollowUpIssue } from "@/features/follow-up/issue-tree"

export function AssigneePromptCard({
  name,
  prompt,
  tickets,
}: {
  name: string
  prompt: string
  tickets: FollowUpIssue[]
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium text-slate-900">{name}</p>
          <p className="mt-1 text-sm text-slate-600">
            可直接复制去跟进责任人。{tickets.length ? `${tickets.length} work items` : ""}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            void navigator.clipboard?.writeText(prompt)
          }}
        >
          Copy
        </Button>
      </div>
      <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-700">
        {prompt}
      </pre>
    </article>
  )
}
