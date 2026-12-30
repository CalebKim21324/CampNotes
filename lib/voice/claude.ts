import { spawn } from "node:child_process"
import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"
import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import os from "node:os"
import path from "node:path"

import { command, isLimit } from "@/scripts/coach/ask.mjs"
import type { Exchange, Problem } from "@/lib/voice/types"
import definitions from "@/voice/tools.json"

/*
 * Asks Claude through the Claude Code that's signed in on this computer, so it runs on the owner's own plan and needs no
 * API key. That's only for their own use: Anthropic doesn't allow a personal plan to answer a site's visitors. A public
 * version would replace askClaude() with a call to the Claude API. The prompt and the tools can stay as they are.
 */

/** Haiku was no faster this way, and more often left out part of a condition. */
export const MODEL = "claude-sonnet-5-6"
/** Higher ones think first, which takes longer. */
const EFFORT = "low"
/** Longer than any answer has taken. */
const TOO_LONG_MS = 30_000
/** Every tool call is a turn, and so is the answer. No question needs more than two or three. */
const MAX_TURNS = 8
const SERVER = "camp"

export class AskError extends Error {
  readonly problem: Problem
  constructor(problem: Problem, message: string) {
    super(message)
    this.problem = problem
  }
}

/** Each one takes what the model sent and gives back JSON as text. */
export type Tools = Record<string, (params: unknown) => string | Promise<string>>

/** The question, after what was said before it. */
export const promptFor = (question: string, history: Exchange[] = []) =>
  [...history.map(({ ask, answer }) => `The player asked before: "${ask}" Your answer was: "${answer}"`), question].join("\n\n")

/** One message of the Model Context Protocol, which is how Claude Code is given tools. Undefined for the ones without a reply. */
async function reply({ id, method, params }: { id?: number | string; method: string; params?: Record<string, unknown> }, tools: Tools) {
  if (id === undefined) return undefined
  const result = (value: object) => ({ jsonrpc: "2.0", id, result: value })
  if (method === "initialize") {
    return result({ protocolVersion: params?.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: SERVER, version: "1.0.0" } })
  }
  if (method === "ping") return result({})
  if (method === "tools/list") {
    return result({ tools: definitions.map(({ input_schema, ...tool }) => ({ ...tool, inputSchema: input_schema })) })
  }
  const name = String(params?.name)
  if (method !== "tools/call" || !Object.hasOwn(tools, name)) return { jsonrpc: "2.0", id, error: { code: -32601, message: "Not found" } }
  try {
    return result({ content: [{ type: "text", text: await tools[name](params?.arguments ?? {}) }] })
  } catch (error) {
    return result({ content: [{ type: "text", text: String(error) }], isError: true })
  }
}

/** Serves the tools to one question, on this computer only and to whoever has the token. */
async function serve(tools: Tools): Promise<{ server: Server; config: string }> {
  const authorization = `Bearer ${randomUUID()}`
  const server = createServer(async (req, res) => {
    if (req.headers.authorization !== authorization) return res.writeHead(401).end()
    if (req.method !== "POST") return res.writeHead(405).end()
    try {
      let body = ""
      for await (const chunk of req.setEncoding("utf8")) body += chunk
      const answer = await reply(JSON.parse(body), tools)
      if (!answer) return res.writeHead(202).end()
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(answer))
    } catch {
      res.writeHead(400).end()
    }
  })
  await new Promise<void>((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve))
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  return { server, config: JSON.stringify({ mcpServers: { [SERVER]: { type: "http", url, headers: { Authorization: authorization } } } }) }
}

/** Without API keys, so it can only run on the plan, and without what a Claude Code session this was started from has set. */
const environment = () => ({
  ...(Object.fromEntries(
    Object.entries(process.env).filter(([name]) => name === "CLAUDE_CONFIG_DIR" || !/^(ANTHROPIC|CLAUDE)|_KEY$/i.test(name)),
  ) as NodeJS.ProcessEnv),
  MAX_THINKING_TOKENS: "0",
  // All six tools from the start. Otherwise it has to search for them first.
  ENABLE_TOOL_SEARCH: "false",
  CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1",
})

const options = (config: string, model: string) => [
  "-p",
  ...["--model", model, "--effort", EFFORT],
  ...["--output-format", "json"],
  ...["--system-prompt", readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), "voice/prompt.md"), "utf8")],
  // Only the six tools: none of Claude Code's own, and none of the owner's settings, instructions or connected accounts.
  ...["--tools", "", "--strict-mcp-config", "--mcp-config", config, "--allowedTools", `mcp__${SERVER}`, "--permission-mode", "dontAsk"],
  ...["--setting-sources", "", "--max-turns", String(MAX_TURNS), "--no-session-persistence"],
]

/** What Claude Code printed: one JSON object, or nothing yet. */
function read(out: string): { is_error?: boolean; result?: string; api_error_status?: number } {
  try {
    return JSON.parse(out)
  } catch {
    return {}
  }
}

function answerIn(out: string) {
  const { is_error, result } = read(out)
  return is_error ? undefined : result?.trim()
}

interface Question {
  question: string
  history?: Exchange[]
  tools: Tools
  /** Stops Claude when nobody is waiting for the answer any more. */
  signal?: AbortSignal
  /** Another one, to compare them. */
  model?: string
  /** The program to run and what comes before its options. Tests put a pretend one here. */
  claude?: string[]
}

/** Asks one question and gives back the answer. Fails with an AskError. */
export async function askClaude({ question, history, tools, signal, model = MODEL, claude = [command()] }: Question): Promise<string> {
  const { server, config } = await serve(tools)
  try {
    return await new Promise<string>((resolve, reject) => {
      const child = spawn(claude[0], [...claude.slice(1), ...options(config, model)], {
        // Outside the repo, so its instructions for coding agents don't end up in an answer.
        cwd: os.tmpdir(),
        env: environment(),
        windowsHide: true,
        signal: AbortSignal.any([AbortSignal.timeout(TOO_LONG_MS), ...(signal ? [signal] : [])]),
      })
      let out = ""
      child.stdout.setEncoding("utf8").on("data", (text) => {
        out += text
        // It takes another half a second to close. Nobody has to wait for that.
        const answer = answerIn(out)
        if (answer) resolve(answer)
      })
      child.stderr.resume()
      child.on("error", (error: NodeJS.ErrnoException) =>
        reject(new AskError(error.code === "ENOENT" ? "not-configured" : "unavailable", `Claude Code didn't run: ${error.message}`)),
      )
      child.on("close", (code) => {
        const { result = "", api_error_status } = read(out)
        const problem = isLimit(result, api_error_status) ? "limit" : /not logged in|\/login/i.test(result) ? "not-configured" : "unavailable"
        reject(new AskError(problem, `Claude Code gave no answer (exit ${code}): ${result.slice(0, 200)}`))
      })
      child.stdin.on("error", () => {}).end(promptFor(question, history))
    })
  } finally {
    server.close()
    server.closeAllConnections()
  }
}
