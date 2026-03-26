export type ChatCompletionMessage = {
  role: "system" | "user"
  content: string
}

export type ChatCompletionBody = {
  model: string
  messages: ChatCompletionMessage[]
}

export function buildChatCompletionBody(input: {
  model: string
  system: string
  user: string
}): ChatCompletionBody {
  return {
    model: input.model,
    messages: [
      { role: "system", content: input.system },
      { role: "user", content: input.user },
    ],
  }
}

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string | null
    }
  }>
}

export async function requestChatCompletion(
  baseUrl: string,
  apiKey: string,
  body: ChatCompletionBody,
) {
  const response = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw new Error(`LLM request failed (${response.status})`)
  }

  return (await response.json()) as ChatCompletionResponse
}
