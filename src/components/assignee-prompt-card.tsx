import { Button } from "@/components/ui/button"

export function AssigneePromptCard({
  name,
  prompt,
}: {
  name: string
  prompt: string
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium text-slate-900">{name}</p>
          <p className="mt-1 text-sm text-slate-600">Ready to copy into chat or Slack.</p>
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
      <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
        {prompt}
      </pre>
    </article>
  )
}
