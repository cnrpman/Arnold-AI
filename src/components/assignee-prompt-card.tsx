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
    <article className="rounded-[14px] border border-[#dfe1e6] bg-white p-4 shadow-[0_1px_2px_rgba(9,30,66,0.08)]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium text-[#172b4d]">{name}</p>
          <p className="mt-1 text-sm text-[#5e6c84]">
            可直接复制去跟进责任人。{tickets.length ? `${tickets.length} work items` : ""}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-[#dfe1e6] text-[#172b4d] shadow-none hover:bg-[#f7f8f9]"
          onClick={() => {
            void navigator.clipboard?.writeText(prompt)
          }}
        >
          Copy
        </Button>
      </div>
      <pre className="mt-4 whitespace-pre-wrap rounded-[12px] border border-[#ebecf0] bg-[#f7f8f9] p-3 text-sm leading-6 text-[#172b4d]">
        {prompt}
      </pre>
    </article>
  )
}
