import { useEffect, useState, type ClipboardEvent } from "react"

import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { parseInitiativeTokens } from "@/lib/initiative-input"

type ValidationState = "valid" | "invalid" | "checking"

type Props = {
  value: string[]
  validationState: Record<string, ValidationState>
  onChange: (tokens: string[]) => void
}

export function InitiativeTokenInput({ value, validationState, onChange }: Props) {
  const [draft, setDraft] = useState("")
  const [tokens, setTokens] = useState(value)

  useEffect(() => {
    setTokens(value)
  }, [value])

  function flushDraft(nextDraft: string) {
    const nextTokens = parseInitiativeTokens(`${tokens.join(" ")} ${nextDraft}`)
    setTokens(nextTokens)
    onChange(nextTokens)
    setDraft("")
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text")
    if (!pasted.trim()) {
      return
    }

    event.preventDefault()
    flushDraft(pasted)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
      <div className="mb-2 flex flex-wrap gap-2">
        {tokens.map((token) => (
          <Badge
            key={token}
            variant="outline"
            className={
              validationState[token] === "invalid"
                ? "border-red-300 bg-red-50 text-red-700"
                : validationState[token] === "checking"
                  ? "border-slate-300 bg-slate-100 text-slate-600"
                  : "border-teal-200 bg-teal-50 text-teal-800"
            }
          >
            {token}
          </Badge>
        ))}
      </div>
      <Input
        placeholder="ABC-123 XYZ-456"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if ([" ", "Enter", ","].includes(event.key) && draft.trim()) {
            event.preventDefault()
            flushDraft(draft)
          }
        }}
        onPaste={handlePaste}
      />
    </div>
  )
}
