// Creates the Ask Camp Notes agent and its tools on ElevenLabs, or updates them, from the files in voice/:
//   prompt.md   what the agent is told
//   agent.json  every other setting, in the API's own format
//   tools.json  the client tools (what they do is in lib/voice/tools.ts)
//
//   pnpm voice:push
//
// The first run creates the agent and saves its ID as ELEVENLABS_ASK_AGENT_ID in .env.local; later runs update that agent.
// These files are the source of truth: a push replaces changes made in the ElevenLabs dashboard.
import { appendFileSync, readFileSync } from "node:fs"

/** Its own agent: ELEVENLABS_AGENT_ID is the first voice prototype, which lives on the voice-agent branch. */
const AGENT = "ELEVENLABS_ASK_AGENT_ID"
const root = new URL("../../", import.meta.url)
const read = (file) => readFileSync(new URL(file, root), "utf8").replaceAll("\r\n", "\n")

const key = process.env.ELEVENLABS_API_KEY
if (!key) {
  console.error("ELEVENLABS_API_KEY is missing from .env.local.")
  process.exit(1)
}

async function api(method, path, body) {
  const res = await fetch(`https://api.elevenlabs.io/v1/convai/${path}`, {
    method,
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  })
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${(await res.text()).slice(0, 600)}`)
  return res.json()
}

const agent = JSON.parse(read("voice/agent.json"))
const tools = JSON.parse(read("voice/tools.json"))
let agentId = process.env[AGENT]

// Tool names aren't unique in an account, so only the tools this agent already uses count as the same tool.
const current = agentId ? await api("GET", `agents/${agentId}`) : null
const attached = await Promise.all((current?.conversation_config.agent.prompt.tool_ids ?? []).map((id) => api("GET", `tools/${id}`)))

const toolIds = []
for (const tool of tools) {
  const known = attached.find((t) => t.tool_config.name === tool.name)
  const saved = known
    ? await api("PATCH", `tools/${known.id}`, { tool_config: tool })
    : await api("POST", "tools", { tool_config: tool })
  toolIds.push(saved.id)
  console.log(`${known ? "Updated" : "Created"} tool ${tool.name}`)
}

agent.conversation_config.agent.prompt.prompt = read("voice/prompt.md").trim()
agent.conversation_config.agent.prompt.tool_ids = toolIds

if (agentId) {
  await api("PATCH", `agents/${agentId}`, agent)
  console.log(`Updated agent ${agent.name}`)
} else {
  agentId = (await api("POST", "agents/create", agent)).agent_id
  const env = read(".env.local")
  appendFileSync(new URL(".env.local", root), `${env.endsWith("\n") ? "" : "\n"}${AGENT}=${agentId}\n`)
  console.log(`Created agent ${agent.name} and saved its ID in .env.local`)
}

// Read it back: the settings that keep the agent private, short and honest have to have been accepted.
const live = await api("GET", `agents/${agentId}`)
const config = live.conversation_config
const liveTools = await Promise.all(config.agent.prompt.tool_ids.map((id) => api("GET", `tools/${id}`)))
const checks = {
  "needs a signed URL": live.platform_settings.auth.enable_auth === true,
  "ends after 2 minutes": config.conversation.max_duration_seconds === 120,
  "waits for every tool": liveTools.length === tools.length && liveTools.every((t) => t.tool_config.expects_response === true),
  "voice isn't recorded": live.platform_settings.privacy.record_voice === false,
  "runs the prompt in this repo": config.agent.prompt.prompt === agent.conversation_config.agent.prompt.prompt,
  [`uses ${agent.conversation_config.agent.prompt.llm}`]: config.agent.prompt.llm === agent.conversation_config.agent.prompt.llm,
}
for (const [what, ok] of Object.entries(checks)) console.log(`${ok ? "ok  " : "FAIL"} ${what}`)
if (Object.values(checks).includes(false)) process.exitCode = 1
