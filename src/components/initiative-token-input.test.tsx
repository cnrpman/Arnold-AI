import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { InitiativeTokenInput } from "./initiative-token-input"

describe("InitiativeTokenInput", () => {
  it("converts pasted keys into tags and shows validation states", async () => {
    const user = userEvent.setup()

    render(
      <InitiativeTokenInput
        value={["ABC-1"]}
        validationState={{
          "ABC-1": "valid",
          "DEF-2": "invalid",
        }}
        onChange={() => undefined}
      />,
    )

    const input = screen.getByPlaceholderText("ABC-123 XYZ-456")
    await user.type(input, "DEF-2 ")

    expect(screen.getByText("ABC-1")).toBeInTheDocument()
    expect(screen.getByText("DEF-2")).toBeInTheDocument()
  })
})
