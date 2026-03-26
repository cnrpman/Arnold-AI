import { adfToPlainText } from "./comments"

describe("adfToPlainText", () => {
  it("renders paragraphs and hard breaks as readable text", () => {
    expect(
      adfToPlainText({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              { type: "text", text: "Hello" },
              { type: "hardBreak" },
              { type: "text", text: "World" },
            ],
          },
        ],
      }),
    ).toBe("Hello\nWorld")
  })
})
