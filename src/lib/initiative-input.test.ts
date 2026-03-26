import { parseInitiativeTokens } from "./initiative-input"

describe("parseInitiativeTokens", () => {
  it("normalizes separators and casing", () => {
    expect(parseInitiativeTokens("abc-1 ABC-2,\nabc-3  ")).toEqual([
      "ABC-1",
      "ABC-2",
      "ABC-3",
    ])
  })
})
