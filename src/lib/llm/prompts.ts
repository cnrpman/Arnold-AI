type AssigneeTicket = {
  key: string
  summary: string
  status: string
}

export function buildAssigneePromptRequest(name: string, tickets: AssigneeTicket[]) {
  return {
    system: "Write short, natural follow-up messages for Jira owners. Be direct and plain.",
    user: `${name} owns these tickets:\n${tickets
      .map((ticket) => `- ${ticket.key}: ${ticket.summary} [${ticket.status}]`)
      .join("\n")}\n\nWrite one short follow-up message.`,
  }
}
