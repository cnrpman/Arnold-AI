import { buildChatCompletionBody, requestChatCompletion } from "@/lib/llm/client"

export async function runMeetingScript(input: {
  baseUrl: string
  apiKey: string
  model: string
  tickets: Array<{ key: string; summary: string; status: string; notes: string[] }>
  length: "short" | "normal" | "detailed"
  tone: "plain" | "slightly-polished"
}) {
  const lengthLabel = {
    short: "简短",
    normal: "标准",
    detailed: "详细",
  }[input.length]
  const toneLabel = {
    plain: "朴素",
    "slightly-polished": "稍微润色",
  }[input.tone]

  const user = [
    `篇幅：${lengthLabel}`,
    `语气：${toneLabel}`,
    "请根据下面的 Jira 信息写一份中文会议稿，按“已完成 / 进行中 / 需关注”分组。",
    "保持条理清晰，尽量简短，不要添加不存在的事实。",
    "",
    ...input.tickets.map(
      (ticket) => `${ticket.key} | ${ticket.status} | ${ticket.summary}\n${ticket.notes.join("\n")}`,
    ),
  ].join("\n")

  return requestChatCompletion(
    input.baseUrl,
    input.apiKey,
    buildChatCompletionBody({
      model: input.model,
      system: "用简明自然的中文写周会稿。",
      user,
    }),
  )
}
