import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http"

import { proxyJiraRequest, type JiraProxyRequest } from "./jira-proxy"

const HOST = process.env.JIRA_PROXY_HOST ?? "127.0.0.1"
const PORT = Number(process.env.JIRA_PROXY_PORT ?? "8787")

function writeJson(
  response: ServerResponse<IncomingMessage>,
  status: number,
  payload: unknown,
) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  })
  response.end(JSON.stringify(payload))
}

async function readJsonBody(
  request: IncomingMessage,
) {
  const chunks: Buffer[] = []

  for await (const chunk of request) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }

  const raw = Buffer.concat(chunks).toString("utf8")

  if (!raw.trim()) {
    return null
  }

  return JSON.parse(raw) as unknown
}

function isJiraProxyRequest(value: unknown): value is JiraProxyRequest {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false
  }

  const input = value as Record<string, unknown>

  return (
    typeof input.siteUrl === "string" &&
    typeof input.email === "string" &&
    typeof input.apiToken === "string" &&
    typeof input.path === "string" &&
    (input.method === undefined || typeof input.method === "string")
  )
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://${HOST}:${PORT}`)

  if (request.method === "GET" && url.pathname === "/healthz") {
    writeJson(response, 200, { ok: true })
    return
  }

  if (request.method !== "POST" || url.pathname !== "/api/jira") {
    writeJson(response, 404, { errorMessages: ["Not found"] })
    return
  }

  try {
    const payload = await readJsonBody(request)

    if (!isJiraProxyRequest(payload)) {
      writeJson(response, 400, { errorMessages: ["Invalid Jira proxy request"] })
      return
    }

    const proxied = await proxyJiraRequest(payload)
    writeJson(response, proxied.status, proxied.payload)
  } catch (error) {
    writeJson(response, 500, {
      errorMessages: [error instanceof Error ? error.message : "Jira proxy failed"],
    })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`Jira proxy listening on http://${HOST}:${PORT}`)
})
