import { parseInitiativeTokens } from "./initiative-input"

describe("parseInitiativeTokens", () => {
  it("normalizes separators and casing", () => {
    expect(parseInitiativeTokens("abc-1 ABC-2,\nabc-3  ")).toEqual([
      "ABC-1",
      "ABC-2",
      "ABC-3",
    ])
  })

  it("extracts issue keys from pasted browse URLs", () => {
    expect(
      parseInitiativeTokens(
        "https://saharalabs.atlassian.net/browse/DEFI-1073 defi-2048",
      ),
    ).toEqual(["DEFI-1073", "DEFI-2048"])
  })
})
