import { fireEvent, render, screen } from "@testing-library/react"
import { useState } from "react"
import { vi } from "vitest"

import { ConfigStrip } from "./config-strip"
import { InitiativeTokenInput } from "./initiative-token-input"

describe("InitiativeTokenInput", () => {
  it("converts pasted keys into tags and shows validation states", async () => {
    function Wrapper() {
      const [value, setValue] = useState(["ABC-1"])

      return (
        <InitiativeTokenInput
          value={value}
          validationState={{
            "ABC-1": "valid",
            "DEF-2": "invalid",
          }}
          onChange={setValue}
        />
      )
    }

    render(<Wrapper />)

    const input = screen.getByPlaceholderText("ABC-123 XYZ-456")
    fireEvent.paste(input, {
      clipboardData: {
        getData: () => "DEF-2 ",
      },
    })

    expect(screen.getByText("ABC-1")).toBeInTheDocument()
    expect(screen.getByText("DEF-2")).toBeInTheDocument()
  })
})

describe("ConfigStrip", () => {
  it("shows Asia/Shanghai local window values and converts changes back to ISO", () => {
    const onStartChange = vi.fn()
    const onEndChange = vi.fn()

    render(
      <ConfigStrip
        initiativeKeys={[]}
        validationState={{}}
        start="2026-03-19T17:00:00+08:00"
        end="2026-03-26T17:00:00+08:00"
        jiraSiteUrl=""
        jiraEmail=""
        jiraApiToken=""
        jiraReady={false}
        llmBaseUrl=""
        llmModel=""
        llmApiKey=""
        llmReady={false}
        jiraCheckLabel="Not checked"
        onInitiativeChange={() => undefined}
        onStartChange={onStartChange}
        onEndChange={onEndChange}
        onValidateJira={() => undefined}
        onJiraFieldChange={() => undefined}
        onLlmFieldChange={() => undefined}
      />,
    )

    const [startInput, endInput] = screen.getAllByDisplayValue(/2026-03-(19|26)T17:00/)

    expect(startInput).toHaveValue("2026-03-19T17:00")
    expect(endInput).toHaveValue("2026-03-26T17:00")

    fireEvent.change(startInput, { target: { value: "2026-03-20T09:30" } })

    expect(onStartChange).toHaveBeenLastCalledWith("2026-03-20T09:30:00+08:00")

    fireEvent.change(endInput, { target: { value: "2026-03-27T18:45" } })

    expect(onEndChange).toHaveBeenLastCalledWith("2026-03-27T18:45:00+08:00")
  })
})
