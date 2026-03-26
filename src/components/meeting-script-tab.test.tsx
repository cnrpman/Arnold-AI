import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { vi } from "vitest"

import { MeetingScriptTab } from "./meeting-script-tab"

describe("MeetingScriptTab", () => {
  it("renders controls and generation output", async () => {
    const user = userEvent.setup()
    const onGenerate = vi.fn(async () => undefined)

    render(
      <MeetingScriptTab
        length="normal"
        tone="plain"
        output="会议稿"
        loading={false}
        onGenerate={onGenerate}
        onLengthChange={() => undefined}
        onToneChange={() => undefined}
      />,
    )

    expect(screen.getByText("长度")).toBeInTheDocument()
    expect(screen.getByText("语气")).toBeInTheDocument()
    expect(screen.getByDisplayValue("会议稿")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "生成会议稿" }))
    expect(onGenerate).toHaveBeenCalled()
  })
})
