// Keeps the coach learning: new games in, numbers rebuilt, and what it believes about jungling tested against games it
// hasn't read yet. Run with: pnpm coach:learn (made to run once a day)
//
// What it believes lives in .coach/principles.json. The grading is split so it can't flatter itself: Claude reads a game
// and only says where each principle's situation came up and whether the player followed it. How that went is worked out
// from the odds of winning by grade.mjs. A principle gets into reviews only when following it went clearly better than not following
// it, in games it didn't come from, and it's dropped once it has had its chance and didn't.
//
// Environment: READ (games Claude reads play by play per run, default 12), NO_FETCH ("true" skips the download).
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { ask } from "./ask.mjs"
import { digest } from "./digest.mjs"
import { grader } from "./grade.mjs"
import { PRINCIPLES, edge, isBeaten, isTrusted, loadPrinciples, recordText, trusted } from "./principles.mjs"
import { COACH_DIR, hasGame, readGame } from "./riot.mjs"
import { readFor } from "./read.mjs"
import { studiedReads } from "./score.mjs"

const READ = Number(process.env.READ) || 12
/** Games per question: enough to compare, few enough that each one is read closely. */
const BATCH = 4
const AT_ONCE = 3
const run = (script) => execFileSync(process.execPath, [path.join(import.meta.dirname, script)], { stdio: "inherit" })

console.log(`\n${new Date().toLocaleString()}`)
if (process.env.NO_FETCH !== "true") {
  try {
    run("fetch.mjs")
  } catch {
    console.error("Downloading stopped early. Learning from the games already here.")
  }
}
run("study.mjs")

const players = JSON.parse(readFileSync(path.join(COACH_DIR, "players.json"), "utf8"))
const book = loadPrinciples()
const done = new Set(book.read)
// Two focus games for each one by the rest, newest first, so their style leads without being the only voice.
const queue = (list) => list.flatMap((p) => p.games.map((id) => ({ id, p }))).filter(({ id, p }) => hasGame(id) && !done.has(`${id}:${p.name}`)).sort((a, b) => b.id.localeCompare(a.id))
const [focus, rest] = [queue(players.filter((p) => p.focus)), queue(players.filter((p) => !p.focus))]
const next = []
while (next.length < READ && (focus.length || rest.length)) next.push(...focus.splice(0, 2), ...rest.splice(0, 1))
next.length = Math.min(next.length, READ)
const reads = studiedReads()
const wentWell = grader(reads)

/** A principle's record, from the moments kept with it. */
function tally(p) {
  for (const [side, followed] of [["followed", true], ["ignored", false]]) {
    const l = p.cases.filter((c) => c.followed === followed)
    p[side] = { good: l.filter((c) => c.good).length, n: l.length }
  }
}
// The odds get sharper with every new game, so every moment so far is graded again. The ones dropped earlier too: they come
// back if the evidence turns.
const sideOf = new Map(reads.map((r) => [`${r.id}:${r.puuid}`, r]))
for (const p of [...book.principles, ...(book.retired ?? [])]) {
  for (const c of p.cases) { const r = sideOf.get(`${c.game}:${c.puuid}`); if (r) c.good = wentWell(r, c.t) ?? c.good }
  tally(p)
}
const back = (book.retired ?? []).filter(isTrusted)
book.retired = (book.retired ?? []).filter((p) => !back.includes(p))
book.principles.push(...back)

const str = { type: "string" }
const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false })
const list = (items) => ({ type: "array", items })
const ANSWER = object({
  cases: list(object({ id: str, game: { type: "integer" }, t: { type: "integer" }, followed: { type: "boolean" }, what: str })),
  ideas: list(object({ rule: str, why: str, unless: str, topic: { enum: ["clear", "path", "gank", "objective", "reset", "tempo", "invade", "tracking", "trade", "comp"] }, seen: str })),
})
const system = readFileSync(path.join(import.meta.dirname, "coach.md"), "utf8")

async function readBatch(batch, known) {
  const logs = batch.map(({ id, p }) => { const g = readGame(id); return readFor(g, g.participants.find((x) => x.puuid === p.puuid).participantId) })
  const answer = await ask({
    system, schema: ANSWER,
    prompt: `You're studying how NA's best junglers make decisions, to coach others. Below are ${batch.length} game logs you haven't seen ("me" and "you" are the player named above each log), and the principles being tested.\n\nPRINCIPLES\n${known.map((x) => `[${x.id}] ${x.rule} (unless: ${x.unless})`).join("\n") || "none yet"}\n\n${logs.map((r, i) => `GAME ${i + 1}, PLAYER: ${batch[i].p.name}\n${digest(r)}`).join("\n\n")}\n\n1. cases: go through each game and list every moment where a principle's situation came up. id: the principle. game: its number above. t: game clock in seconds when the player made that choice, before its result. followed: did they do what the principle says? what: a few words. Don't judge whether it worked; that's measured separately, and cases picked because of how they ended would spoil the test. Look just as hard for moments where the principle applied and the player did NOT follow it, and include every one, also the boring ones.\n2. ideas: at most 1 new principle these games suggest and the list doesn't cover. Look for why: comps, matchups, who has priority or roams, waves, struggling and winning lanes, where their jungler was, timers, and what each play set up. State when it applies and when it doesn't, so clearly that someone else could spot the situation in a log. Leave it empty unless it came up at least twice. The players misplay too, so don't turn a mistake into a rule. seen: where, in a few words.`,
  })
  const used = new Set()
  for (const c of answer.cases) {
    const p = book.principles.find((x) => x.id === c.id)
    const r = logs[c.game - 1]
    // One moment counts once per principle, however often it's listed.
    const key = `${c.id}:${c.game}:${Math.round(c.t / 45)}`
    const good = p && r && !used.has(key) ? wentWell(r, c.t) : null
    if (good === null) continue
    used.add(key)
    p.cases.push({ game: r.id, puuid: r.puuid, t: c.t, followed: c.followed, good, what: c.what })
  }
  for (const p of known) tally(p)
  for (const p of known) p.games += batch.length
  for (const idea of answer.ideas) {
    const id = `p${(book.lastId = (book.lastId ?? 0) + 1)}`
    // No credit from the games that suggested it.
    book.principles.push({ id, rule: idea.rule, why: idea.why, unless: idea.unless, topic: idea.topic, from: idea.seen, followed: { good: 0, n: 0 }, ignored: { good: 0, n: 0 }, games: 0, cases: [], since: new Date().toISOString().slice(0, 10) })
  }
  book.read.push(...batch.map(({ id, p }) => `${id}:${p.name}`))
  // What failed, or never comes up, makes room for new ideas. Kept aside, so the record shows what was tried.
  const out = book.principles.filter((p) => isBeaten(p) || (p.games >= 80 && p.followed.n < 5))
  book.retired = [...(book.retired ?? []), ...out]
  book.principles = book.principles.filter((p) => !out.includes(p))
  book.updated = new Date().toISOString()
  // Saved after every batch, so stopping halfway loses nothing.
  writeFileSync(PRINCIPLES, JSON.stringify(book, null, 1))
  console.log(`Read ${batch.length} games: ${used.size} moments graded, ${answer.ideas.length} new idea${answer.ideas.length === 1 ? "" : "s"}${out.length ? `, dropped: ${out.map((p) => p.rule).join(" | ")}` : ""}`)
}

const batches = []
for (let i = 0; i < next.length; i += BATCH) batches.push(next.slice(i, i + BATCH))
let failed = 0
while (batches.length) {
  const known = [...book.principles]
  const results = await Promise.allSettled(batches.splice(0, AT_ONCE).map((b) => readBatch(b, known)))
  for (const x of results) if (x.status === "rejected") { failed++; console.error(`A batch was skipped and will be read next time: ${x.reason.message}`) }
}
console.log(`\n${trusted(book).length} of ${book.principles.length} principles trusted enough for reviews, ${book.retired?.length ?? 0} dropped so far, ${book.read.length} games read play by play`)
for (const p of [...book.principles].sort((a, b) => edge(b) - edge(a))) console.log(`${trusted(book).includes(p) ? "+" : " "} ${(100 * edge(p)).toFixed(0).padStart(4)}  ${p.rule.slice(0, 95)}  [${recordText(p)}]`)
if (failed) process.exitCode = 1
