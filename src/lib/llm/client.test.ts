import { describe, expect, it } from "vitest"

import { buildChatCompletionBody } from "./client"

describe("buildChatCompletionBody", () => {
  it("builds an OpenAI-compatible chat completion payload", () => {
    expect(
      buildChatCompletionBody({
        model: "gpt-4.1-mini",
        system: "system prompt",
        user: "user prompt",
      }),
    ).toEqual({
      model: "gpt-4.1-mini",
      messages: [
        { role: "system", content: "system prompt" },
        { role: "user", content: "user prompt" },
      ],
    })
  })
})
