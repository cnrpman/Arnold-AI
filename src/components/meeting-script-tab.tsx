import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"

export function MeetingScriptTab({
  length,
  tone,
  output,
  loading,
  onGenerate,
  onLengthChange,
  onToneChange,
}: {
  length: "short" | "normal" | "detailed"
  tone: "plain" | "slightly-polished"
  output: string
  loading: boolean
  onGenerate: () => Promise<void> | void
  onLengthChange: (value: "short" | "normal" | "detailed") => void
  onToneChange: (value: "plain" | "slightly-polished") => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-slate-600">
          长度
          <select
            className="ml-2 rounded-lg border border-slate-200 px-2 py-1"
            value={length}
            onChange={(event) => onLengthChange(event.target.value as "short" | "normal" | "detailed")}
          >
            <option value="short">简短</option>
            <option value="normal">标准</option>
            <option value="detailed">详细</option>
          </select>
        </label>
        <label className="text-sm text-slate-600">
          语气
          <select
            className="ml-2 rounded-lg border border-slate-200 px-2 py-1"
            value={tone}
            onChange={(event) => onToneChange(event.target.value as "plain" | "slightly-polished")}
          >
            <option value="plain">朴素</option>
            <option value="slightly-polished">稍微润色</option>
          </select>
        </label>
        <Button onClick={() => void onGenerate()} disabled={loading}>
          {loading ? "生成中..." : "生成会议稿"}
        </Button>
      </div>
      <Textarea value={output} readOnly className="min-h-[360px]" aria-label="会议稿输出" />
    </div>
  )
}
