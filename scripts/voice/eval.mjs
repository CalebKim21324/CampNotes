// Asks Claude every question in voice/eval/ask.json the way the page does, marks the answers and saves the lot.
// Run with: node --experimental-strip-types --no-warnings scripts/voice/eval.mjs --label first
//
// --only id,id asks just those, --repeat n asks each one n times, --force allows replacing a saved run. --extra also asks
// a file's "extra" questions, which are scored apart from the twenty.
// --model asks another Claude model than the page does, to compare them.
// --questions and --out take paths, for questions and results that have to stay out of git.
// --no-lessons leaves out the owner's private study of Challenger games, like a computer without it. Answers that may hold
// any of it are only saved where git ignores them.
// --api asks through the Claude API instead, exactly like the public page: without the private study, on the key in
// ASK_ANTHROPIC_KEY (or .env.local), and paid by the question. The 20 questions cost about 10 cents.
// Each question is asked on its own, with the site's real tools. Without --api it uses the Claude plan that's signed in on
// this computer.
import "./alias.mjs"
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"
import { scorer } from "./score.mjs"
import { lessonsIn, staleQuestions } from "./score-lessons.mjs"

const ROOT = fileURLToPath(new URL("../../", import.meta.url))
/** Few enough that they don't slow each other down, since the time is measured too. */
const AT_ONCE = 3
/** From the repo's root, unless the path is a full one. */
const json = (file) => JSON.parse(readFileSync(path.resolve(ROOT, file), "utf8"))
const parsed = (text) => { try { return JSON.parse(text) } catch { return text } }

/**
 * One question, asked with `askClaude`, after what came before it if it has a `before`. Always resolves: whatever goes wrong
 * comes back as `error`. Only the finished answer is kept, as on the page, so it always comes after the last tool call.
 */
export async function answerTo({ ask, before }, tools, askClaude) {
  const calls = []
  const recorded = Object.fromEntries(Object.entries(tools).map(([name, run]) => [name, async (params) => {
    const call = { name, params }
    calls.push(call)
    const result = await run(params)
    call.result = parsed(result)
    return result
  }]))
  const start = performance.now()
  const got = await askClaude({ question: ask, history: before && [before], tools: recorded }).then((text) => ({ messages: [{ text, after: calls.length }] }), (e) => ({ messages: [], error: e.message }))
  return { ...got, calls, ms: Math.round(performance.now() - start) }
}

/** What a turn cost in dollars, at Sonnet 5.6's prices per million tokens (platform.claude.com/docs/en/about-claude/pricing). */
const costOf = (u) => (u.input_tokens * 2 + (u.cache_creation_input_tokens ?? 0) * 2.5 + (u.cache_read_input_tokens ?? 0) * 0.1 + u.output_tokens * 10) / 1e6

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
  const { values: args } = parseArgs({ options: { label: { type: "string" }, questions: { type: "string" }, out: { type: "string" }, model: { type: "string" }, api: { type: "boolean", default: false }, only: { type: "string" }, repeat: { type: "string", default: "1" }, extra: { type: "boolean", default: false }, "no-lessons": { type: "boolean", default: false }, force: { type: "boolean", default: false } } })
  const stop = (why) => { console.error(why); process.exit(1) }
  // Or answers to questions kept out of git would be saved among the results that are in it.
  if (args.questions && !args.out) stop("--questions needs --out as well, to say where the results go")
  const label = args.label ?? (args.out && path.parse(args.out).name)
  if (!/^[\w-]+$/.test(label ?? "")) stop("Name this run with --label, for example --label first")
  const file = args.out ? path.resolve(args.out) : path.join(ROOT, "voice/eval/results", `ask-${label}.json`)
  // Checked before anything is asked, so an earlier run can't be lost.
  if (existsSync(file) && !args.force) stop(`${path.relative(ROOT, file)} is already there. Use another ${args.out ? "--out" : "--label"}, or --force to replace it.`)
  const { readLessons } = await import("@/lib/voice/lessons")
  const lessons = args["no-lessons"] || args.api ? undefined : readLessons()
  if (lessons && isPublic(file)) stop(`Answers could hold the private study, and ${path.relative(ROOT, file)} isn't ignored by git. Use --no-lessons, or an --out in .coach.`)
  if (args.api) process.env.ASK_ANTHROPIC_KEY ||= existsSync(path.join(ROOT, ".env.local")) ? readFileSync(path.join(ROOT, ".env.local"), "utf8").match(/^ASK_ANTHROPIC_KEY=(\S+)/m)?.[1] ?? "" : ""
  if (args.api && args.model) stop("--api only knows what the page's own model costs, so it can't be used with --model")
  if (args.api && !process.env.ASK_ANTHROPIC_KEY) stop("--api needs a Claude API key: put ASK_ANTHROPIC_KEY=... in .env.local")
  const repeat = Number(args.repeat)
  if (!Number.isInteger(repeat) || repeat < 1) stop("--repeat takes a whole number")
  const only = args.only?.split(",")
  const { questions: bank, extra: more = [] } = json(args.questions ? path.resolve(args.questions) : "voice/eval/ask.json")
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
  const { MODEL } = await import("@/lib/voice/ask")
  const { askClaude } = await import("@/lib/voice/claude")
  const { askApi } = await import("@/lib/voice/api")
  const model = args.model ?? MODEL
  const library = { ...(await getLibrary()), lessons }
  const tools = voiceClientTools(voiceData, async () => library)
  const soloq = json("data/soloq.json")
  const { expected, ready, score } = scorer(soloq, json("data/champions.json"), { ...(await askSources(soloq.patch)), ...(study && { study }) })
  const questions = asked.map(ready)

  const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim()

  async function askOne({ q, run }) {
    let cost = 0
    const got = await answerTo(q, tools, (question) => (args.api ? askApi({ ...question, model, study: !!lessons, used: (u) => (cost += costOf(u)) }) : askClaude({ ...question, model, study: !!lessons })))
    const { pass, checks } = score(q, got)
    console.log(`${pass ? "pass " : got.error ? "ERROR" : "FAIL "} ${q.id}`)
    return {
      id: q.id, ...(repeat > 1 && { run }), ...(q.before && { before: q.before }), ask: q.ask, covers: q.covers, expected: expected(q), pass, ...(got.error && { error: got.error }),
      answer: got.messages.map((m) => m.text).join(" "), checks, calls: got.calls, messages: got.messages, ms: got.ms, ...(args.api && { cost }),
    }
  }

  const queue = questions.flatMap((q) => Array.from({ length: repeat }, (_, i) => ({ q, run: i + 1 })))
  const results = new Array(queue.length)
  let next = 0
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (next < queue.length) { const i = next++; results[i] = await askOne(queue[i]) } }))

  const isExtra = (r) => more.some((q) => q.id === r.id)
  const main = results.filter((r) => !isExtra(r))
  const extra = results.filter(isExtra)
  const tally = (list) => ({ passed: list.filter((r) => r.pass).length, of: list.length, errors: list.filter((r) => r.error).length })
  const line = ({ passed, of, errors }) => `${passed} of ${of} passed${errors ? ` (${errors} got no answer)` : ""}`
  const summary = {
    set: "ask", label, date: new Date().toISOString(), patch: soloq.patch, dataUpdated: soloq.updated,
    commit: git("rev-parse", "--short", "HEAD"), uncommittedChanges: git("status", "--porcelain") !== "", model, ...(args.api && { through: "api", cost: results.reduce((sum, r) => sum + r.cost, 0) }),
    ...(only && { only }), ...(repeat > 1 && { repeat }), score: tally(main), ...(lessons && { withLessons: lessons.list.length }),
  }
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify({ ...summary, results: main, ...(extra.length && { extra: { score: tally(extra), results: extra } }) }, null, 1)}\n`)

  const width = Math.max(...questions.map((q) => q.id.length))
  const secs = (ms) => `${(ms / 1000).toFixed(1)}s`.padStart(6)
  console.log(`\n${"question".padEnd(width)}  result    time  why`)
  for (const r of results) {
    const why = r.checks.filter((c) => !c.pass).map((c) => `${c.name}: ${c.reason}`).join(" | ")
    console.log(`${r.id.padEnd(width)}  ${r.pass ? "pass  " : r.error ? "ERROR " : "FAIL  "} ${secs(r.ms)}  ${why}`)
  }
  for (const r of results.filter((r) => !r.pass && r.answer)) console.log(`\n${r.id}: ${r.ask}\n  ${r.answer}`)
  console.log(`\n${line(tally(main))}.${extra.length ? ` Extra, not in that score: ${line(tally(extra))}.` : ""} ${args.api ? `It cost $${summary.cost.toFixed(3)}, ${((summary.cost / results.length) * 100).toFixed(2)} cents a question. ` : ""}Saved to ${path.relative(ROOT, file)}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
