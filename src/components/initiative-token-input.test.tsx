import { fireEvent, render, screen, within } from "@testing-library/react"
import { useState } from "react"
import { vi } from "vitest"

import { ConfigStrip } from "./config-strip"
import { InitiativeTokenInput } from "./initiative-token-input"

describe("InitiativeTokenInput", () => {
  function renderTokenInput(initialValue = ["ABC-1"]) {
    function Wrapper() {
      const [value, setValue] = useState(initialValue)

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
  }

  it("converts pasted keys into tags and shows validation states", async () => {
    renderTokenInput()

    const input = screen.getByPlaceholderText("ABC-123 XYZ-456")
    fireEvent.paste(input, {
      clipboardData: {
        getData: () => "DEF-2 ",
      },
    })

    expect(screen.getByText("ABC-1")).toBeInTheDocument()
    expect(screen.getByText("DEF-2")).toBeInTheDocument()
  })

  it("lets users remove tokens from the persisted set", () => {
    renderTokenInput(["ABC-1", "DEF-2"])

    fireEvent.click(screen.getByRole("button", { name: "Remove ABC-1" }))

    expect(screen.queryByText("ABC-1")).not.toBeInTheDocument()
    expect(screen.getByText("DEF-2")).toBeInTheDocument()
  })

  it("removes the last token when backspace is pressed on an empty draft", () => {
    renderTokenInput(["ABC-1", "DEF-2"])

    fireEvent.keyDown(screen.getByPlaceholderText("ABC-123 XYZ-456"), {
      key: "Backspace",
    })

    expect(screen.getByText("ABC-1")).toBeInTheDocument()
    expect(screen.queryByText("DEF-2")).not.toBeInTheDocument()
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
        jiraConfigured={false}
        jiraConnected={false}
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

  it("shows jira email and api token fields for local auth", () => {
    render(
      <ConfigStrip
        initiativeKeys={[]}
        validationState={{}}
        start="2026-03-19T17:00:00+08:00"
        end="2026-03-26T17:00:00+08:00"
        jiraSiteUrl="https://example.atlassian.net"
        jiraEmail="jun@example.com"
        jiraApiToken="jira-api-token"
        jiraConfigured
        jiraConnected={false}
        llmBaseUrl=""
        llmModel=""
        llmApiKey=""
        llmReady={false}
        jiraCheckLabel="Not checked"
        onInitiativeChange={() => undefined}
        onStartChange={() => undefined}
        onEndChange={() => undefined}
        onValidateJira={() => undefined}
        onJiraFieldChange={() => undefined}
        onLlmFieldChange={() => undefined}
      />,
    )

    expect(screen.getByDisplayValue("jun@example.com")).toBeInTheDocument()
    expect(screen.getByDisplayValue("jira-api-token")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Validate Jira" })).toBeInTheDocument()
  })

  it("shows a compact toolbar-style summary instead of the old window summary card", () => {
    render(
      <ConfigStrip
        initiativeKeys={["DEFI-1073"]}
        validationState={{ "DEFI-1073": "valid" }}
        start="2026-03-19T17:00:00+08:00"
        end="2026-03-26T17:00:00+08:00"
        jiraSiteUrl="https://example.atlassian.net"
        jiraEmail="jun@example.com"
        jiraApiToken="jira-api-token"
        jiraConfigured
        jiraConnected
        llmBaseUrl=""
        llmModel=""
        llmApiKey=""
        llmReady={false}
        jiraCheckLabel="Connected as Junyi Du"
        onInitiativeChange={() => undefined}
        onStartChange={() => undefined}
        onEndChange={() => undefined}
        onValidateJira={() => undefined}
        onJiraFieldChange={() => undefined}
        onLlmFieldChange={() => undefined}
      />,
    )

    expect(screen.queryByText("Window summary")).not.toBeInTheDocument()
    expect(screen.getByText("Mar 19, 17:00 -> Mar 26, 17:00")).toBeInTheDocument()
    expect(screen.getByText("7d 0h")).toBeInTheDocument()
    expect(screen.getByText("Jira validated")).toBeInTheDocument()
    expect(screen.getByText("LLM missing credentials")).toBeInTheDocument()
    expect(screen.getByText("Connected as Junyi Du")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Validate Jira" })).toBeInTheDocument()
  })

  it("keeps initiatives and jira in the primary column while window and llm stay in the utility column", () => {
    render(
      <ConfigStrip
        initiativeKeys={["DEFI-1073"]}
        validationState={{ "DEFI-1073": "valid" }}
        start="2026-03-19T17:00:00+08:00"
        end="2026-03-26T17:00:00+08:00"
        jiraSiteUrl="https://example.atlassian.net"
        jiraEmail="jun@example.com"
        jiraApiToken="jira-api-token"
        jiraConfigured
        jiraConnected
        llmBaseUrl="https://api.example.com/v1"
        llmModel="gpt-4.1-mini"
        llmApiKey="llm-api-key"
        llmReady
        jiraCheckLabel="Connected as Junyi Du"
        onInitiativeChange={() => undefined}
        onStartChange={() => undefined}
        onEndChange={() => undefined}
        onValidateJira={() => undefined}
        onJiraFieldChange={() => undefined}
        onLlmFieldChange={() => undefined}
      />,
    )

    const primaryColumn = screen.getByTestId("config-column-primary")
    const utilityColumn = screen.getByTestId("config-column-utility")

    expect(
      within(primaryColumn).getByTestId("config-section-initiatives"),
    ).toBeInTheDocument()
    expect(within(primaryColumn).getByTestId("config-section-jira")).toBeInTheDocument()
    expect(within(utilityColumn).getByTestId("config-section-window")).toBeInTheDocument()
    expect(within(utilityColumn).getByTestId("config-section-llm")).toBeInTheDocument()
  })
})
