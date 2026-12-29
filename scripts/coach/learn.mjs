// Keeps the coach learning: new games in, numbers rebuilt, and what it believes about jungling tested against games it
// hasn't read yet. Run with: pnpm coach:learn. Made to be started several times a day: once a day's games are read it
// does nothing, and a run that was cut short is picked up by the next start.
//
// What it believes lives in .coach/principles.json. The work is split so it can't flatter itself: Claude reads a game and
// only says where each principle's situation came up and whether the player followed it. How that went is worked out from
// the odds of winning by grade.mjs, and trust.mjs decides which principles get into reviews. A quarter of the games never
// suggest anything and only confirm, and the moments that count most are marked a second time without the ending
// (blind.mjs). choose.mjs picks the games that can settle the most.
//
// Environment: READ (games Claude reads play by play a day, default 40, or "all" to catch up on every unread one; asking
// for more than was read today starts a finished day again), NO_FETCH ("true" skips the download).
import { execFileSync } from "node:child_process"
import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import path from "node:path"
import { ask } from "./ask.mjs"
import { judgeBlind, pick } from "./blind.mjs"
import { TOPICS, WHEN, WHEN_TEXT, batches, choose, thinnest } from "./choose.mjs"
import { changes, diary, entry, guideIdeas } from "./diary.mjs"
import { digest } from "./digest.mjs"
import { grader } from "./grade.mjs"
import { updateHabits } from "./habits.mjs"
import { dayOf, stillToRead, takeLock } from "./lock.mjs"
import { PRINCIPLES, isTrusted, loadPrinciples, recordText, savePrinciples, trusted, verdicts } from "./principles.mjs"
import { COACH_DIR, readGame } from "./riot.mjs"
import { readFor } from "./read.mjs"
import { studiedReads } from "./score.mjs"
import { styleLines } from "./style.mjs"
import { count, edge, isSetAside } from "./trust.mjs"

const DAILY = 40
/** Older games aren't read anymore: they're from patches that no longer count. */
const TOO_OLD = 45 * 24 * 60 * 60e3
/** Games per question: enough to compare, few enough that each one is read closely. */
const BATCH = 4
const AT_ONCE = 3
/** Questions a run that also ask for a new principle. Every idea tried raises the bar for all, so more isn't better. */
const IDEAS = 3
/** Moments per blind question, and blind questions a day. */
const BLIND = 30
const BLIND_ASKS = 6

const WANT = process.env.READ === "all" ? Infinity : Number(process.env.READ) || DAILY
const RUNS = path.join(COACH_DIR, "runs.json")
const run = (script) => execFileSync(process.execPath, [path.join(import.meta.dirname, script)], { stdio: "inherit", windowsHide: true })
const started = new Date()
console.log(`\n${started.toLocaleString()}`)

const lock = await takeLock(COACH_DIR)
if (!lock) {
  console.log("Another learning run is still going, so this one stops here.")
  process.exit()
}
/** What each day's runs did, and the diary's entries. */
const runs = existsSync(RUNS) ? JSON.parse(readFileSync(RUNS, "utf8")) : { days: {}, entries: [] }
const day = (runs.days[dayOf(started)] ??= { fetched: false, read: 0, looks: 0, questions: 0, seconds: 0, input: 0, output: 0, cost: 0, finished: null })
const left = stillToRead(day, WANT, Boolean(process.env.READ))
if (left === null) {
  console.log(`Today's learning finished at ${day.finished}: ${day.read} games read. Nothing to do.`)
  process.exit()
}
const saveRuns = () => {
  writeFileSync(`${RUNS}.new`, JSON.stringify(runs, null, 1))
  renameSync(`${RUNS}.new`, RUNS)
}
day.finished = null

if (process.env.NO_FETCH !== "true" && !day.fetched) {
  try {
    run("fetch.mjs")
    day.fetched = true
  } catch {
    console.error("Downloading stopped early. Learning from the games already here.")
  }
}
run("study.mjs")

const players = JSON.parse(readFileSync(path.join(COACH_DIR, "players.json"), "utf8"))
const playerOf = new Map(players.map((p) => [p.puuid, p]))
// Kept once, from before a quarter of the games was set aside.
const OLD = path.join(COACH_DIR, "principles-before-set-aside.json")
if (existsSync(PRINCIPLES) && !existsSync(OLD) && !JSON.parse(readFileSync(PRINCIPLES, "utf8")).trusted) copyFileSync(PRINCIPLES, OLD)
const book = loadPrinciples()
const before = book.trusted ?? []
const reads = studiedReads()
// Set-aside games don't shape the odds either, so they have no say in what they're used to confirm.
const wentWell = grader(reads.filter((r) => !isSetAside(r.id)))

// The odds get sharper with every new game, so every moment so far is graded again. The ones dropped earlier too: they come
// back if the evidence turns.
const sideOf = new Map(reads.map((r) => [`${r.id}:${r.puuid}`, r]))
for (const p of [...book.principles, ...book.retired]) for (const c of p.cases) { const r = sideOf.get(`${c.game}:${c.puuid}`); if (r) c.good = wentWell(r, c.t) ?? c.good }
/** Takes stock: every verdict anew, what earned a way back in, and what had its chance. */
function takeStock() {
  const judged = verdicts(book)
  const today = started.toISOString()
  const back = book.retired.filter(isTrusted)
  // What failed, or never comes up, makes room for new ideas. Kept aside, so the record shows what was tried.
  const out = book.principles.filter((p) => p.status === "beaten" || (p.games >= 80 && judged.get(p.id).all.all.followed.n < 5))
  for (const p of out) p.dropped = today
  for (const p of back) delete p.dropped
  book.retired = [...book.retired.filter((p) => !back.includes(p)), ...out]
  book.principles = [...book.principles.filter((p) => !out.includes(p)), ...back]
  for (const p of [...book.principles, ...book.retired]) Object.assign(p, count(p.cases))
  return judged
}
takeStock()

const str = { type: "string" }
const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false })
const list = (items) => ({ type: "array", items })
const CASES = list(object({ id: str, game: { type: "integer" }, t: { type: "integer" }, followed: { type: "boolean" }, what: str }))
const IDEA = list(object({ rule: str, why: str, unless: str, seen: str, when: WHEN }))
const system = readFileSync(path.join(import.meta.dirname, "coach.md"), "utf8")
/** Adds up what the questions took. */
const used = (u) => {
  day.questions++
  for (const k of ["seconds", "input", "output", "cost"]) day[k] += u[k]
}
/** Set once the plan's limit is reached. From then on nothing more is asked in this run. */
let limit = null
let failed = 0
/** Runs up to three at a time. What fails is only skipped: nothing is saved for it, so the next run takes it up again. */
async function each(jobs, what) {
  while (jobs.length && !limit) {
    const results = await Promise.allSettled(jobs.splice(0, AT_ONCE).map((job) => job()))
    for (const { reason } of results.filter((x) => x.status === "rejected")) {
      if (reason.limit) limit = reason.message
      else { failed++; console.error(`${what} was skipped and will be tried next time: ${reason.message}`) }
    }
  }
}

// ---- What to look for, for principles that don't say yet ----
const vague = book.principles.filter((p) => !p.when)
if (vague.length)
  await each([async () => {
    const { principles } = await ask({
      system, used, schema: object({ principles: list(object({ id: str, when: WHEN })) }),
      prompt: `Code will look through games for moments where these jungle principles could apply, before anyone reads them. For each principle, say what it should look for.\n${WHEN_TEXT}\n\nPRINCIPLES\n${vague.map((p) => `[${p.id}] ${p.rule} (unless: ${p.unless})`).join("\n")}`,
    })
    for (const { id, when } of principles) { const p = vague.find((x) => x.id === id); if (p) p.when = when }
    savePrinciples(book)
  }], "Working out what to look for")

// ---- Which games ----
const focus = new Set(book.focus)
const key = (r) => `${r.id}:${r.puuid}`
const sides = new Map(reads.map((r) => [key(r), { id: r.id, puuid: r.puuid, player: playerOf.get(r.puuid).name, focus: focus.has(r.puuid), read: r }]))
// Games used to be noted with the player's name, but names change, and then a game would be read and counted twice.
book.read = book.read.map((k) => (sides.has(k) ? k : ([...sides].find(([, s]) => k === `${s.id}:${s.player}`)?.[0] ?? k)))
const done = new Set(book.read)
const next = choose({ sides: [...sides].filter(([k, s]) => !done.has(k) && started - s.read.start < TOO_OLD).map(([, s]) => s), read: book.read.flatMap((k) => sides.get(k) ?? []), principles: book.principles, want: left })

// ---- Reading them ----
book.asked ??= {}
let moments = 0
const got = []
async function readBatch({ setAside, games }, topic) {
  const known = [...book.principles]
  const logs = games.map((s) => { const g = readGame(s.id); return readFor(g, g.participants.find((x) => x.puuid === s.puuid).participantId) })
  const answer = await ask({
    system, used, schema: object({ cases: CASES, ...(topic && { ideas: IDEA }) }),
    prompt: `You're studying how NA's best junglers make decisions, to coach others. Below are ${games.length} game logs you haven't seen ("me" and "you" are the player named above each log), and the principles being tested.\n\nPRINCIPLES\n${known.map((x) => `[${x.id}] ${x.rule} (unless: ${x.unless})`).join("\n") || "none yet"}\n\n${logs.map((r, i) => `GAME ${i + 1}, PLAYER: ${games[i].player}\n${digest(r, { minutes: true })}`).join("\n\n")}\n\n1. cases: go through each game and list every moment where a principle's situation came up. id: the principle. game: its number above. t: game clock in seconds when the player made that choice, before its result. followed: did they do what the principle says? what: a few words. Don't judge whether it worked; that's measured separately, and cases picked because of how they ended would spoil the test. Look just as hard for moments where the principle applied and the player did NOT follow it, and include every one, also the boring ones.${topic ? `\n2. ideas: at most 1 new principle about ${TOPICS[topic]}. The coach knows least about this, so look for it on purpose, but only for something these games suggest and the list doesn't cover. Look for why: comps, matchups, who has priority or roams, waves, struggling and winning lanes, where their jungler was, timers, and what each play set up. State when it applies and when it doesn't, so clearly that someone else could spot the situation in a log. Leave it empty unless it came up at least twice. The players misplay too, so don't turn a mistake into a rule. seen: where, in a few words. when: what code should look for to find it in other games.\n${WHEN_TEXT}${book.retired.length ? `\nTried before and dropped, so don't bring these back:\n${book.retired.map((p) => `- ${p.rule}`).join("\n")}` : ""}` : ""}`,
  })
  const seen = new Set()
  for (const c of answer.cases) {
    const p = known.find((x) => x.id === c.id)
    const r = logs[c.game - 1]
    // One moment counts once per principle, however often it's listed.
    const moment = `${c.id}:${c.game}:${Math.round(c.t / 45)}`
    const good = p && r && !seen.has(moment) ? wentWell(r, c.t) : null
    if (good === null) continue
    seen.add(moment)
    p.cases.push({ game: r.id, puuid: r.puuid, t: c.t, followed: c.followed, good, what: c.what })
  }
  for (const p of known) p.games += games.length
  // No credit from the games that suggested it.
  for (const { rule, why, unless, seen: from, when } of answer.ideas ?? [])
    book.principles.push({ id: `p${(book.lastId = (book.lastId ?? 0) + 1)}`, rule, why, unless, topic, from, when, followed: { good: 0, n: 0 }, ignored: { good: 0, n: 0 }, games: 0, cases: [], since: dayOf(started), added: started.toISOString() })
  if (topic) book.asked[topic] = (book.asked[topic] ?? 0) + 1
  book.read.push(...games.map((s) => key(s.read)))
  book.updated = new Date().toISOString()
  moments += seen.size
  got.push(...games)
  day.read += games.length
  // Saved after every batch, so stopping halfway loses nothing.
  savePrinciples(book)
  saveRuns()
  console.log(`Read ${games.length} ${setAside ? "set-aside " : ""}${games.length === 1 ? "game" : "games"}: ${seen.size} moments graded${topic ? `, ${answer.ideas.length ? "1 new idea" : "no new idea"} on ${topic}` : ""}`)
}
const topics = thinnest(book.principles, book.asked)
await each(batches(next, BATCH).map((b, i) => () => readBatch(b, !b.setAside && i < IDEAS ? topics[i] : null)), "A batch")

// ---- A second look without the ending, where it counts most ----
let judged = takeStock()
const looked = []
await each(
  Array.from({ length: Math.max(0, BLIND_ASKS - day.looks) }, () => async () => {
    const chosen = pick(book.principles, judged, BLIND, looked)
    if (!chosen.length) return
    looked.push(...chosen.map(({ c }) => c))
    const marks = await judgeBlind(chosen, { readGame, used })
    chosen.forEach(({ c }, i) => { if (marks[i] !== undefined) c.blind = marks[i] })
    day.looks++
    savePrinciples(book)
    console.log(`Judged ${chosen.length} moments without their ending: ${chosen.filter(({ c }) => c.blind === c.followed).length} marked the same`)
  }),
  "A look without the ending",
)
judged = takeStock()

// ---- What came of it ----
const good = trusted(book, judged)
book.trusted = good.map((p) => p.id)
book.updated = new Date().toISOString()
savePrinciples(book)
if (!limit && !failed && (day.fetched || process.env.NO_FETCH === "true")) day.finished = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
const changed = changes({ ...book, before, judged, since: started.toISOString() })
if (got.length || changed.confirmed.length || changed.doubt.length)
  runs.entries.unshift(entry({
    when: started.toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" }), changed, judged, moments,
    read: got.length, setAside: got.filter((s) => isSetAside(s.id)).length, theirs: got.filter((s) => s.focus).length, players: new Set(got.filter((s) => !s.focus).map((s) => s.puuid)).size,
    total: book.read.length, saved: sides.size, note: limit ? "Stopped early at the Claude plan's limit." : "",
  }))
saveRuns()
const names = new Map(players.map((p) => [p.puuid, p.name]))
writeFileSync(path.join(COACH_DIR, "learned.md"), diary({ ...book, judged, entries: runs.entries, style: styleLines({ reads, principles: book.principles, judged, focus: book.focus, names }) }))
writeFileSync(path.join(COACH_DIR, "guide-ideas.md"), guideIdeas({ ...book, judged, updated: started.toLocaleDateString("en-US", { dateStyle: "long" }) }))

// What Ask Camp Notes says about Challenger games, worked out again with today's. It has nothing to do with reviews, so it can't fail the run.
try {
  run("lessons.mjs")
} catch {
  console.error("The lessons for Ask Camp Notes couldn't be worked out again, so the last ones stay.")
}
// Habits on the player's page are held against what's usual in these games, so they move along with them.
try {
  updateHabits(reads)
} catch (error) {
  console.error(`The habits couldn't be counted again, so the last ones stay: ${error.message}`)
}

if (limit) console.log(`The Claude plan's limit was reached after ${got.length} of ${next.length} games. Everything read so far is saved, and the next start goes on from there. (${limit})`)
console.log(`\n${good.length} of ${book.principles.length} principles trusted enough for reviews, ${book.retired.length} dropped so far, ${book.read.length} games read play by play`)
for (const p of [...book.principles].sort((a, b) => edge(judged.get(b.id).all.all) - edge(judged.get(a.id).all.all))) console.log(`${isTrusted(p) ? "+" : " "} ${(100 * edge(judged.get(p.id).all.all)).toFixed(0).padStart(4)}  ${p.status.padEnd(8)} ${p.rule.slice(0, 95)}  [${recordText(judged.get(p.id).all.all)}]`)
console.log(`Today so far: ${day.read} games, ${day.questions} questions to Claude, ${Math.round(day.input / 1000)}k tokens read and ${Math.round(day.output / 1000)}k written, worth $${day.cost.toFixed(2)} at API prices`)
if (failed) process.exitCode = 1
