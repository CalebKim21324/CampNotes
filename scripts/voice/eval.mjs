// Asks the live agent every question of a set as text, marks the answers and saves the lot.
// Run with: node --experimental-strip-types --no-warnings --env-file=.env.local scripts/voice/eval.mjs --label first
//
// --set ask (the default) is Ask Camp Notes, with the questions in voice/eval/ask.json and ELEVENLABS_ASK_AGENT_ID.
// --set voice is the voice agent, with voice/eval/questions.json and ELEVENLABS_AGENT_ID.
// --only id,id asks just those, --repeat n asks each one n times, --force allows replacing a saved run. --extra also asks
// a set's "extra" questions, which are scored apart from the twenty.
// --questions and --out take paths, for a set and its results that have to stay out of git. The set still says which agent.
// --no-lessons leaves out the owner's private study of Challenger games, like a computer without it. Answers that may hold
// any of it are only saved where git ignores them.
// Text only, so it uses no voice minutes. Each question gets its own conversation, and when the agent calls a tool it is
// answered by the site's real one. Also needs ELEVENLABS_API_KEY. Neither it nor an agent's id is printed or saved, and nor
// are signed URLs, which let anyone holding one talk to the agent.
import "./alias.mjs"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import { scorer } from "./score.mjs"
import { lessonsIn, staleQuestions } from "./score-lessons.mjs"

const ROOT = fileURLToPath(new URL("../../", import.meta.url))
const API = "https://api.elevenlabs.io/v1"
const SETS = {
  ask: { file: "voice/eval/ask.json", agent: "ELEVENLABS_ASK_AGENT_ID", prefix: "ask-" },
  voice: { file: "voice/eval/questions.json", agent: "ELEVENLABS_AGENT_ID", prefix: "" },
}
const AT_ONCE = 5
/** `answer`: the longest a conversation may take. `quiet`: how long a silence ends a turn if the agent never says it's done. */
const WAITS = { answer: 45_000, greeting: 3_000, quiet: 8_000 }

/** From the repo's root, unless the path is a full one. */
const json = (file) => JSON.parse(readFileSync(path.resolve(ROOT, file), "utf8"))
const parsed = (text) => { try { return JSON.parse(text) } catch { return text } }

/** What the page tells a new conversation about the last one: background() in components/voice/session.tsx, word for word. */
export const background = ({ ask, answer }) => `The player's last question was: "${ask}" Your answer was: "${answer}"`

/**
 * One question over an open or opening socket, after what came before it if it has a `before`. Always resolves: whatever
 * goes wrong comes back as `error`, next to anything the agent had said by then. Frames are the ones @elevenlabs/client
 * sends and reads, except agent_response_complete, which only the docs describe.
 */
export function converse(socket, { ask, before }, tools, waits = {}) {
  const wait = { ...WAITS, ...waits }
  return new Promise((resolve) => {
    const messages = []
    const calls = []
    /** Tool calls made when each message began. Its full text only arrives later, by when there may be more. */
    const began = new Map()
    let [ready, asked, firstText, running, closed] = [false, null, null, 0, false]
    let quiet, greeting

    const send = (frame) => socket.send(JSON.stringify(frame))
    const since = () => (asked === null ? null : Math.round(performance.now() - asked))
    /** True once the agent has said something after its last tool call. */
    const answered = () => !running && messages.some((m) => m.after === calls.length)
    const finish = (error) => {
      if (closed) return
      closed = true
      for (const timer of [limit, quiet, greeting]) clearTimeout(timer)
      socket.close()
      resolve({ messages: messages.map(({ text, after }) => ({ text, after })), calls, connected: ready, ms: { firstText, end: since() }, ...(error && { error }) })
    }
    const limit = setTimeout(() => finish(`no finished answer in ${wait.answer / 1000} s`), wait.answer)
    const putQuestion = () => {
      if (asked !== null || closed) return
      clearTimeout(greeting)
      asked = performance.now()
      if (before) send({ type: "contextual_update", text: background(before) })
      send({ type: "user_message", text: ask })
    }

    async function runTool({ tool_name, tool_call_id, parameters }) {
      const call = { name: tool_name, params: parameters }
      calls.push(call)
      running++
      let result
      try {
        if (!Object.hasOwn(tools, tool_name)) throw new Error(`Client tool with name ${tool_name} is not defined on client`)
        result = await tools[tool_name](parameters)
      } catch (e) {
        call.error = true
        result = e.message
      }
      running--
      call.result = parsed(result)
      if (!closed) send({ type: "client_tool_result", tool_call_id, result, is_error: Boolean(call.error) })
    }

    function hear(e) {
      if (e.type === "ping") return send({ type: "pong", event_id: e.ping_event.event_id })
      if (e.type === "error") return finish(`agent error: ${e.error_event?.message ?? e.error_event?.reason ?? "unknown"}`)
      if (e.type === "conversation_initiation_metadata") {
        ready = true
        // The greeting comes by itself. Asking before it lands would mix it into the answer.
        greeting = setTimeout(putQuestion, wait.greeting)
        return
      }
      if (asked === null) return e.type === "agent_response" && putQuestion()

      clearTimeout(quiet)
      quiet = setTimeout(() => answered() && finish(), wait.quiet)
      if (e.type === "agent_chat_response_part") {
        const { response_id, text } = e.text_response_part
        if (!began.has(response_id)) began.set(response_id, calls.length)
        if (text.trim()) firstText ??= since()
      } else if (e.type === "agent_response") {
        const { agent_response: text, response_id, event_id } = e.agent_response_event
        if (!text.trim()) return
        firstText ??= since()
        messages.push({ text: text.trim(), after: began.get(response_id) ?? calls.length, response_id, event_id })
      } else if (e.type === "agent_response_correction") {
        const c = e.agent_response_correction_event
        const m = messages.findLast((m) => (c.response_id ? m.response_id === c.response_id : m.text === c.original_agent_response.trim()))
        if (m) m.text = c.corrected_agent_response.trim()
      } else if (e.type === "client_tool_call") {
        runTool(e.client_tool_call)
      } else if (e.type === "agent_response_complete" && answered()) {
        // One that comes before any answer is the greeting's.
        finish()
      }
    }

    socket.addEventListener("open", () => send({ type: "conversation_initiation_client_data", conversation_config_override: { conversation: { text_only: true } } }))
    socket.addEventListener("message", (m) => hear(JSON.parse(m.data)))
    // A close event says why, so it gets a moment to arrive. After a refused connection Node only sends the error.
    socket.addEventListener("error", () => setTimeout(() => finish("connection failed"), 100))
    socket.addEventListener("close", ({ code, reason }) => finish(code === 1000 && answered() ? undefined : `connection closed (${code}${reason ? `: ${reason}` : ""})`))
  })
}

/** What the scorer looks answers up in for Ask Camp Notes, besides the tier list: straight from the site's own sources. */
export async function askSources(patch) {
  const { archetypeOf } = await import("@/lib/archetypes")
  const { getDdragon } = await import("@/lib/ddragon")
  const dd = await getDdragon()
  if (!dd) throw new Error("Data Dragon can't be reached, and without its item and rune names an answer can't be checked")
  const names = (list) => Object.fromEntries(Object.entries(list).map(([id, { name }]) => [id, name]))
  const classOf = (id) => { const { kind, damage } = archetypeOf(id); return damage ? `${damage.toUpperCase()} ${kind}` : kind }
  return {
    builds: json("data/soloq-builds.json").patches[patch].champions, items: names(dd.items), runes: names(dd.perks), spells: names(dd.summoners),
    classOf: Object.fromEntries(Object.keys(json("data/champions.json").champions).map((id) => [id, classOf(id)])),
  }
}

/**
 * What the private questions are marked against: each finding by its lesson's id, the names nobody may be told, and the
 * site's own pages. Only findings that a tool hands out, since the agent can't be blamed for the others.
 */
async function studySources(lessons) {
  const { makeLibrary } = await import("@/lib/voice/library")
  const { voiceClientTools } = await import("@/lib/voice/tools")
  const { voiceData } = await import("@/lib/voice/data")
  const library = makeLibrary(null, lessons)
  const tools = voiceClientTools(voiceData, async () => library)
  const { topics, challenger_topics = [] } = parsed(await tools.get_fundamentals({}))
  const pages = await Promise.all([
    ...[...topics.map((t) => t.id), ...challenger_topics].map((topic) => tools.get_fundamentals({ topic })),
    ...Object.entries(library.guides).flatMap(([name, chapters]) => chapters.map((c) => tools.get_guide({ name, chapter: c.id }))),
  ])
  const given = new Set(lessonsIn(pages.map((p) => ({ result: parsed(p) }))).map((l) => l.finding))
  const read = (file) => json(path.join(process.env.COACH_DIR || ".coach", file))
  return {
    lessons: Object.fromEntries(read("lessons.json").lessons.filter((l) => given.has(l.rule)).map((l) => [l.id, { finding: l.rule }])),
    names: read("players.json").map((p) => p.name),
    // Some players are named after everyday words, which these show.
    pages: JSON.stringify([library.guides, library.fundamentals]),
  }
}

/** Whether git would track a file here. If git can't say, it counts as yes. */
function isPublic(file) {
  const away = path.relative(ROOT, file)
  return !away.startsWith("..") && !path.isAbsolute(away) && spawnSync("git", ["check-ignore", "-q", file], { cwd: ROOT }).status !== 0
}

async function main() {
  const { values: args } = parseArgs({ options: { set: { type: "string", default: "ask" }, label: { type: "string" }, questions: { type: "string" }, out: { type: "string" }, only: { type: "string" }, repeat: { type: "string", default: "1" }, extra: { type: "boolean", default: false }, "no-lessons": { type: "boolean", default: false }, force: { type: "boolean", default: false } } })
  const stop = (why) => { console.error(why); process.exit(1) }
  if (!Object.hasOwn(SETS, args.set)) stop(`--set takes ${Object.keys(SETS).join(" or ")}`)
  const set = SETS[args.set]
  const { ELEVENLABS_API_KEY: key, [set.agent]: agent } = process.env
  if (!key || !agent) stop(`Missing ${[!key && "ELEVENLABS_API_KEY", !agent && set.agent].filter(Boolean).join(" and ")} in .env.local`)
  // Or answers to questions kept out of git would be saved among the results that are in it.
  if (args.questions && !args.out) stop("--questions needs --out as well, to say where the results go")
  const label = args.label ?? (args.out && path.parse(args.out).name)
  if (!/^[\w-]+$/.test(label ?? "")) stop("Name this run with --label, for example --label first")
  const file = args.out ? path.resolve(args.out) : path.join(ROOT, "voice/eval/results", `${set.prefix}${label}.json`)
  // Checked before anything is asked, so the first run can't be lost and no credits are spent finding out.
  if (existsSync(file) && !args.force) stop(`${path.relative(ROOT, file)} is already there. Use another ${args.out ? "--out" : "--label"}, or --force to replace it.`)
  const { readLessons } = await import("@/lib/voice/lessons")
  const lessons = args["no-lessons"] ? undefined : readLessons()
  if (lessons && isPublic(file)) stop(`Answers could hold the private study, and ${path.relative(ROOT, file)} isn't ignored by git. Use --no-lessons, or an --out in .coach.`)
  const repeat = Number(args.repeat)
  if (!Number.isInteger(repeat) || repeat < 1) stop("--repeat takes a whole number")
  const only = args.only?.split(",")
  const { questions: bank, extra: more = [] } = json(args.questions ? path.resolve(args.questions) : set.file)
  const all = [...bank, ...(args.extra ? more : [])]
  const unknown = only?.filter((id) => !all.some((q) => q.id === id)) ?? []
  if (unknown.length) stop(`No such question${more.length && !args.extra ? " (the extra ones need --extra)" : ""}: ${unknown.join(", ")}`)

  const asked = all.filter((q) => !only || only.includes(q.id))
  const study = lessons && (await studySources(lessons))
  const needStudy = asked.filter((q) => q.lessons || q.figure)
  if (needStudy.length && !study) stop(`These need the study of Challenger games: ${needStudy.map((q) => q.id).join(", ")}`)
  const stale = study ? staleQuestions(asked, study.lessons) : []
  if (stale.length) stop(`Questions that no longer fit the lessons:\n${stale.join("\n")}`)

  const { voiceData } = await import("@/lib/voice/data")
  const { voiceClientTools } = await import("@/lib/voice/tools")
  const { getLibrary } = await import("@/lib/voice/library")
  const tools = voiceClientTools(voiceData, async () => ({ ...(await getLibrary()), lessons }))
  const soloq = json("data/soloq.json")
  const { expected, ready, score } = scorer(soloq, json("data/champions.json"), args.set === "ask" ? { ...(await askSources(soloq.patch)), ...(study && { study }) } : undefined)
  const questions = asked.map(ready)

  const api = async (where) => {
    const res = await fetch(`${API}${where}`, { headers: { "xi-api-key": key } })
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${where.split("?")[0]}`)
    return res.json()
  }
  // Nice to have, so a key that isn't allowed to read them doesn't stop the run.
  const credits = () => api("/user/subscription").then((s) => s.character_count, () => null)
  const model = await api(`/convai/agents/${agent}`).then((a) => a.conversation_config?.agent?.prompt?.llm ?? null, () => null)
  const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim()

  async function attempt(q) {
    try {
      const { signed_url } = await api(`/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agent)}`)
      return await converse(new WebSocket(signed_url, ["convai"]), q, tools)
    } catch (e) {
      return { messages: [], calls: [], connected: false, ms: { firstText: null, end: null }, error: `couldn't connect: ${e.message}` }
    }
  }
  async function askOne({ q, run }) {
    let got = await attempt(q)
    // Only a failure to connect is worth another go: a bad or missing answer is a result.
    const retried = got.connected ? undefined : got.error
    if (retried) got = await attempt(q)
    const { pass, checks } = score(q, got)
    console.log(`${pass ? "pass " : got.error ? "ERROR" : "FAIL "} ${q.id}`)
    return {
      id: q.id, ...(repeat > 1 && { run }), ...(q.before && { before: q.before }), ask: q.ask, covers: q.covers, expected: expected(q), pass, ...(got.error && { error: got.error }), ...(retried && { retried }),
      answer: got.messages.map((m) => m.text).join(" "), checks, calls: got.calls, messages: got.messages, ms: got.ms,
    }
  }

  const before = await credits()
  const queue = questions.flatMap((q) => Array.from({ length: repeat }, (_, i) => ({ q, run: i + 1 })))
  const results = new Array(queue.length)
  let next = 0
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (next < queue.length) { const i = next++; results[i] = await askOne(queue[i]) } }))
  const after = await credits()

  const isExtra = (r) => more.some((q) => q.id === r.id)
  const main = results.filter((r) => !isExtra(r))
  const extra = results.filter(isExtra)
  const tally = (list) => ({ passed: list.filter((r) => r.pass).length, of: list.length, errors: list.filter((r) => r.error).length })
  const line = ({ passed, of, errors }) => `${passed} of ${of} passed${errors ? ` (${errors} got no answer)` : ""}`
  const summary = {
    set: args.set, label, date: new Date().toISOString(), patch: soloq.patch, dataUpdated: soloq.updated,
    commit: git("rev-parse", "--short", "HEAD"), uncommittedChanges: git("status", "--porcelain") !== "", model,
    ...(only && { only }), ...(repeat > 1 && { repeat }), score: tally(main), ...(lessons && { withLessons: lessons.list.length }),
    // The count can lag behind by a few minutes, so take a small number with care.
    creditsUsed: before === null || after === null ? null : after - before,
  }
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify({ ...summary, results: main, ...(extra.length && { extra: { score: tally(extra), results: extra } }) }, null, 1)}\n`)

  const width = Math.max(...questions.map((q) => q.id.length))
  const secs = (ms) => (ms === null ? "-" : `${(ms / 1000).toFixed(1)}s`).padStart(6)
  console.log(`\n${"question".padEnd(width)}  result   first    end  why`)
  for (const r of results) {
    const why = r.checks.filter((c) => !c.pass).map((c) => `${c.name}: ${c.reason}`).join(" | ")
    console.log(`${r.id.padEnd(width)}  ${r.pass ? "pass  " : r.error ? "ERROR " : "FAIL  "} ${secs(r.ms.firstText)} ${secs(r.ms.end)}  ${why}`)
  }
  for (const r of results.filter((r) => !r.pass && r.answer)) console.log(`\n${r.id}: ${r.ask}\n  ${r.answer}`)
  console.log(`\n${line(tally(main))}.${extra.length ? ` Extra, not in that score: ${line(tally(extra))}.` : ""} Credits used: ${summary.creditsUsed ?? "unknown"}. Saved to ${path.relative(ROOT, file)}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
