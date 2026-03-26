import { useState, type ClipboardEvent } from "react"
import { X } from "lucide-react"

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

  function getBadgeClass(token: string) {
    if (validationState[token] === "invalid") {
      return "border-red-300 bg-red-50 text-red-700"
    }

    if (validationState[token] === "checking") {
      return "border-slate-300 bg-slate-100 text-slate-600"
    }

    if (validationState[token] === "valid") {
      return "border-teal-200 bg-teal-50 text-teal-800"
    }

    return "border-slate-200 bg-slate-50 text-slate-700"
  }

  function flushDraft(nextDraft: string) {
    const nextTokens = parseInitiativeTokens(`${value.join(" ")} ${nextDraft}`)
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

  function removeToken(token: string) {
    onChange(value.filter((currentToken) => currentToken !== token))
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
      <div className="mb-2 flex flex-wrap gap-2">
        {value.map((token) => (
          <Badge key={token} variant="outline" className={getBadgeClass(token)}>
            {token}
            <button
              type="button"
              className="rounded-full p-0.5 text-current/70 transition hover:bg-black/5 hover:text-current"
              aria-label={`Remove ${token}`}
              onClick={() => removeToken(token)}
            >
              <X className="size-3" />
            </button>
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
          } else if (event.key === "Backspace" && !draft && value.length > 0) {
            event.preventDefault()
            onChange(value.slice(0, -1))
          }
        }}
        onPaste={handlePaste}
      />
    </div>
  )
}
