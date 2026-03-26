type AssigneeTicket = {
  key: string
  summary: string
  status: string
}

export function buildAssigneePromptRequest(name: string, tickets: AssigneeTicket[]) {
  return {
    system:
      "你是 Jira 周常跟进助手。请用简短、自然、直接的中文，生成一条可直接发给责任人的跟进消息。",
    user: `${name} 当前名下有这些 ticket：\n${tickets
      .map((ticket) => `- ${ticket.key}: ${ticket.summary} [${ticket.status}]`)
      .join("\n")}\n\n请输出一条简短中文跟进消息。`,
  }
}
