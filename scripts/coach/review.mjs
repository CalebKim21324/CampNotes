// Reviews one of your own ranked games and writes .coach/reviews/<match>.json, which /review shows in `pnpm dev`.
//
//   pnpm coach:review                          your newest ranked jungle game that has a recording
//   pnpm coach:review "C:\path\to\game.mp4"    the ranked game in that recording
//   pnpm coach:review NA1_123                  that match (with its recording if there is one)
//
// Three questions go to Claude, in this order on purpose:
//  1. From the comps alone, how should this game go? Asked before it sees what happened, so it can't argue backwards.
//  2. With the game's log, what was done well, what could have been better, and why?
//  3. Does every point hold up against the log, and stay within jungle macro? Anything that doesn't is dropped.
// Then score.mjs scores the game from its numbers alone, and fights.mjs reads the fights that went badly off the recording.
//
// Environment: RIOT_ID ("Name#Tag", default Caleb's), RECORDINGS (folder of mp4s, default Medal's), OFFSET (seconds into the
// recording when the game clock reads 0:00, for files whose name doesn't hold their start time).
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs"
import path from "node:path"
import { ask } from "./ask.mjs"
import { readBuild } from "./build.mjs"
import { champion, clock, digest, knowledge } from "./digest.mjs"
import { readFights } from "./fights.mjs"
import { MEASURES } from "./measures.mjs"
import { loadPrinciples, principlesText } from "./principles.mjs"
import { COACH_DIR, findAccount, loadGame, soloIds } from "./riot.mjs"
import { readFor } from "./read.mjs"
import { scoreGame } from "./score.mjs"

const [NAME, TAG] = (process.env.RIOT_ID || "Klove#Caleb").split("#")
const RECORDINGS = process.env.RECORDINGS || "C:/Medal/Clips/League of Legends"
const target = process.argv[2]
const log = (text) => console.log(text)
const here = import.meta.dirname
const text = (file) => (existsSync(file) ? readFileSync(file, "utf8") : null)

// ---- Which game, and its recording ----
/** Medal names files by when recording began: ...20261216004242959.mp4 is Dec 16, 2026, 00:42:42.959, local time. */
function recordedAt(file) {
  const m = path.basename(file).match(/(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)(\d{3})\.mp4$/)
  return m ? +new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6], +m[7]) : null
}
const recordings = existsSync(RECORDINGS)
  ? readdirSync(RECORDINGS).map((f) => path.join(RECORDINGS, f)).map((file) => ({ file, from: recordedAt(file), to: +statSync(file).mtime })).filter((r) => r.from)
  : []
/** The recording has to cover most of the game: a short clip from the middle of it doesn't count. */
const covers = (game) => (r) => r.from < game.start + 180e3 && r.to > game.end - 180e3
const account = await findAccount(NAME, TAG)
if (!account) throw new Error(`No Riot account ${NAME}#${TAG}`)
const mine = (game) => game?.participants.find((p) => p.puuid === account.puuid)

let game = null
let video = null
if (target?.startsWith("NA1_")) game = await loadGame(target)
else {
  const wanted = target && { file: path.resolve(target), from: recordedAt(target), to: existsSync(target) ? +statSync(target).mtime : null }
  if (wanted && !wanted.to) throw new Error(`No file at ${target}`)
  for (const id of (await soloIds(account.puuid, 90)) ?? []) {
    const g = await loadGame(id)
    if (!g || mine(g)?.teamPosition !== "JUNGLE") continue
    if (wanted ? wanted.to > g.start + 300e3 && (wanted.from ?? wanted.to - g.duration * 1000) < g.end - 300e3 : recordings.some(covers(g))) {
      game = g
      if (wanted) video = { file: wanted.file, offset: wanted.from ? (g.start - wanted.from) / 1000 : Number(process.env.OFFSET) || 0 }
      break
    }
  }
}
if (!game) throw new Error("No ranked solo queue game found for that. Arena, Mayhem and other modes are left out on purpose.")
if (game.queue !== 420) throw new Error("Only ranked solo queue games are reviewed.")
const me = mine(game)
if (me?.teamPosition !== "JUNGLE") throw new Error("You weren't the jungler in that game.")
if (!video) {
  const r = recordings.find(covers(game))
  if (r) video = { file: r.file, offset: (game.start - r.from) / 1000 }
}
if (video) video.offset = +video.offset.toFixed(1)

const read = readFor(game, me.participantId)
const study = JSON.parse(text(path.join(COACH_DIR, "study.json")) ?? "null")
if (!study) throw new Error("Run pnpm coach:fetch and pnpm coach:study first.")
log(`${read.champion} vs ${read.foe}, ${read.win ? "won" : "lost"} ${read.kda.join("/")} on ${new Date(game.start).toLocaleString()}. Recording: ${video ? path.basename(video.file) : "none"}`)

// ---- Against Challenger junglers ----
/** The same champion once there are enough of its games to mean something, everyone's otherwise. */
const same = study.champions[read.champion]?.games >= 12 ? study.champions[read.champion] : null
const base = same?.measures ?? study.measures
const SHOWN = [
  ["level4", "Level 4", "time", "lower"], ["cs530", "Jungle CS at 5:30", "CS", "higher"], ["smite", "44 CS, for 1,000 Smite", "time", "lower"],
  ["level6", "Level 6", "time", "lower"], ["cs10", "Jungle CS at 10:00", "CS", "higher"], ["cs14", "Jungle CS at 14:00", "CS", "higher"],
  ["lead14", "CS ahead of their jungler at 14:00", "CS", "higher"], ["gold14", "Gold ahead of their jungler at 14:00", "gold", "higher"],
  ["deathsBy14", "Deaths by 14:00", "count", "lower"],
]
// Left out on purpose: time between shops, unspent gold, and level 6 to the next fight. In the studied games those don't
// separate wins from losses once gold leads are equal, so calling them "behind" would claim more than the data does.
const measures = SHOWN.flatMap(([key, label, unit, better]) => {
  const you = MEASURES[key](read)
  const b = base[key]
  if (you === null || !b?.n) return []
  const [good, bad] = better === "higher" ? [you >= b.high, you < b.low] : [you <= b.low, you > b.high]
  return [{ label, you: Math.round(you), typical: Math.round(b.mid), low: Math.round(b.low), high: Math.round(b.high), unit, better, tone: good ? "good" : bad ? "behind" : "even", note: "" }]
})
const typical = same?.curve ?? study.curve
const curve = read.curve.filter((x) => x.m <= 30 && x.m * 60 <= read.duration).map((x) => ({ m: x.m, cs: x.cs, typical: typical[x.m]?.cs ?? null, foe: x.foeCs, level: x.level, foeLevel: x.foeLevel, gold: x.gold, typicalGold: typical[x.m]?.gold ?? null, foeGold: x.foeGold }))

// ---- What Claude gets to read ----
const lanePairs = [["top", "TOP"], ["mid", "MIDDLE"], ["bot", "BOTTOM"], ["bot", "UTILITY"], ["jungle", "JUNGLE"]]
const about = (id) => {
  const c = champion(id)
  const seen = study.lanes[id]
  return `${id}: ${c ? `prio ${c.prio}/5, roam ${c.roam}/5, early ${c.early}/5, late ${c.scale}/5, gank setup ${c.setup}/5, hard to gank ${c.escape}/5. ${c.note} Strong: ${c.strengths?.join(", ")}. Weak: ${c.weaknesses?.join(", ")}. Plan: ${c.gamePlan}${c.jungle ? ` Jungle: ${c.jungle.style}, early duel ${c.jungle.duel}/5, clear ${c.jungle.clear}/5. ${c.jungle.plan}` : ""}` : "no notes, use your own knowledge"}${seen ? ` In ${seen.games} studied games its lane sat ${seen.push > 0.53 ? "pushed forward" : seen.push < 0.47 ? "pushed back" : "about even"} from 3 to 10 min, with ${seen.roam} kills or assists outside its lane by 14:00.` : ""}`
}
const matchups = knowledge.lanes.filter((l) => lanePairs.some(([lane, role]) => l.lane === lane && [read.comps.ours[role], read.comps.theirs[role]].includes(l.a) && [read.comps.ours[role], read.comps.theirs[role]].includes(l.b)))
const comps = [
  `You play ${read.champion} jungle on ${read.team === 100 ? "blue side (base bottom left; drake is on your bot side's right)" : "red side (base top right)"}.`,
  "OUR TEAM", ...lanePairs.map(([, role]) => `- ${role.toLowerCase()} ${about(read.comps.ours[role])}`),
  "THEIR TEAM", ...lanePairs.map(([, role]) => `- ${role.toLowerCase()} ${about(read.comps.theirs[role])}`),
  matchups.length ? `KNOWN MATCHUPS\n${matchups.map((m) => `- ${m.lane}: ${m.a} vs ${m.b}, priority ${m.prio === "a" ? m.a : m.prio === "b" ? m.b : "even"}. ${m.why}${Object.values(read.comps.ours).includes(m.a) ? ` ${m.jungle ?? ""}` : ""}`).join("\n")}` : "",
].join("\n")
const guide = text(path.join("lib/written", `${{ MonkeyKing: "wukong" }[read.champion] ?? read.champion.toLowerCase()}.ts`))
const rules = `THE PLAYER'S OWN JUNGLE RULES (from their site):\n${text("lib/fundamentals.ts")}\n${guide ? `\nTHE PLAYER'S OWN ${read.champion.toUpperCase()} GUIDE:\n${guide}` : ""}`
const principles = principlesText(loadPrinciples())

const g = study.ganks
const learned = [
  `FROM ${study.games} RANKED GAMES BY ${study.players.length} NA CHALLENGER JUNGLERS IN THE LAST 30 DAYS (low / middle / high = the middle half of games)`,
  ...measures.map((m) => { const show = (n) => (m.unit === "time" ? clock(n) : n); return `- ${m.label}: you ${show(m.you)}; ${same ? `Challenger ${read.champion}` : "Challengers"} ${show(m.low)} / ${show(m.typical)} / ${show(m.high)}` }),
  `- Ganks that ended in a kill for someone worked ${g.worked}% of the time. By wave: ${Object.entries(g.byWave).map(([k, v]) => `${{ ours: "on our side", middle: "even", theirs: "pushed to them", empty: "lane not both there" }[k]} ${v.worked}% (${v.n})`).join(", ")}. By lane state: ${Object.entries(g.byLane).map(([k, v]) => `${k} ${v.worked}% (${v.share}% of ganks)`).join(", ")}.`,
  `- With these behind them, ganks worked: ${g.reasons.filter((x) => x.n >= 25).map((x) => `${x.name} ${x.worked}% (without: ${x.without}%)`).join(", ")}.`,
  `- After a bot gank that worked, drake followed within 100 s ${g.then.bot.drake}% of the time and a turret ${g.then.bot.turret}%. After top: grubs or Herald ${g.then.top.topSide}%, a turret ${g.then.top.turret}%.`,
  `- First drake for their team: ${clock(study.drakes.first.low)} / ${clock(study.drakes.first.mid)} / ${clock(study.drakes.first.high)}. When they lost an early drake, they took something elsewhere ${study.drakes.traded}% of the time.`,
  `- They also die: ${study.deaths.perGame} times a game before 20:00, and got something for it ${study.deaths.gotSomething}% of the time.`,
  `- Checked and NOT linked to losing in those games: holding a lot of unspent gold, a long time between shops, and a slow first ultimate. Mention them as habits when the player's own rules do, never as what cost the game. If a lesson below is about shopping, it only says how the next two minutes went.`,
  principles ? `\nWHAT THEIR GAMES TEACH (each tested on games it didn't come from: how often the odds of winning rose more than usual in the next two minutes, with and without following it)\n${principles}` : "",
].join("\n")
const notes = text(path.join(COACH_DIR, "notes", `${game.id}.json`))
const system = readFileSync(path.join(here, "coach.md"), "utf8")

// ---- The three questions ----
const str = { type: "string" }
const list = (items) => ({ type: "array", items })
const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false })
const PLAN = object({
  summary: str,
  lanes: list(object({ lane: { enum: ["top", "mid", "bot", "jungle"] }, call: str, prio: { enum: ["ours", "theirs", "even"] }, why: str })),
  points: list(str),
})
const maybe = { anyOf: [str, { type: "null" }] }
const MOMENT = object({
  t: { type: "number" }, end: { type: "number" }, tone: { enum: ["good", "better", "lesson", "note"] },
  topic: { enum: ["clear", "path", "gank", "objective", "reset", "tempo", "invade", "tracking", "trade"] },
  title: str, what: str, why: str, instead: maybe, next: maybe, evidence: list(str), sure: { enum: ["certain", "likely", "guess"] },
})
const REVIEW = object({ verdict: str, moments: list(MOMENT), takeaways: list(str), notes: list(object({ label: str, note: str })) })

log("1/3 Reading the comps, before looking at the game")
const plan = await ask({
  system, schema: PLAN,
  prompt: `${comps}\n\n${rules}\n\nYou haven't seen how this game went. From the two comps alone, using these notes and your own knowledge of each champion's strengths, weaknesses and game plan, say how this game should play out and what the jungler should do about it.\n- summary: 2 or 3 sentences, the jungler's game plan.\n- lanes: one entry each for top, jungle, mid and bot, in that order. call: who should be ahead early and what changes it, one sentence. prio: who pushes and moves first in the first 8 minutes. why: one sentence, what it means for the jungler.\n- points: 3 to 5 short plans, such as which side to path to, who to gank and who to leave alone, when we're strong, what their jungler wants.`,
})

log("2/3 Going through the game")
const gameLog = `THE GAME LOG (exact times for kills, objectives, shops and level-ups; positions, waves, gold and CS from the nearest minute; "wave on our side" means nearer our turret)\n${digest(read)}${notes ? `\n\nRECORDING NOTES (what was visible on the player's screen; t is game clock in seconds)\n${notes}` : ""}`
const draft = await ask({
  system, schema: REVIEW,
  prompt: `${comps}\n\nTHE PLAN, WRITTEN FROM THE COMPS BEFORE THE GAME\n${JSON.stringify(plan)}\n\n${rules}\n\n${learned}\n\n${gameLog}\n\nReview this game.\n- moments: 10 to 16, in time order, spread over the game with more weight on the first 20 minutes. Include every good macro decision worth repeating and every moment with a clearly better option. t and end are game clock in seconds; t is when the decision was made.\n  tone: good (right call), better (fine, but a stronger option existed), lesson (cost something real), note (worth knowing, neutral).\n  title: under 8 words. what: what happened, 1 or 2 sentences. why: the read behind it, or what the map was offering, 1 to 3 sentences, tied to the comps, waves, lanes and timers. instead: for better and lesson, the exact better play; otherwise null. next: what it set up or led to, or null. evidence: 1 to 4 short facts from the material, with their times.\n- verdict: 2 or 3 sentences, starting with what decided the game from the jungle.\n- takeaways: exactly 3, the habits to keep or change, most valuable first. Each opens with its habit as one short **bold sentence**. The first one's is shown on its own in the list of games, so it has to make sense without the rest.\n- notes: for each measure listed under the Challenger numbers, one short sentence on what it means in this game. Use the measure's exact label.`,
})

log("3/3 Checking every point against the log")
const CHECK = object({ checks: list(object({ index: { type: "integer" }, verdict: { enum: ["keep", "fix", "drop"] }, reason: str, fixed: { anyOf: [MOMENT, { type: "null" }] } })), verdict: str, takeaways: list(str) })
const checked = await ask({
  system, schema: CHECK,
  prompt: `${comps}\n\n${rules}\n\n${learned}\n\n${gameLog}\n\nAnother coach wrote this review. Check it as a skeptic, point by point.\n${JSON.stringify({ verdict: draft.verdict, takeaways: draft.takeaways, moments: draft.moments.map((m, index) => ({ index, ...m })) }, null, 1)}\n\nFor each moment give one check:\n- drop it if it's about teamfight play, positioning in a fight, abilities, combos (fights are covered separately, from the recording) or ward placement; if its main claim isn't supported by the material; or if the "better play" wasn't realistic at that time.\n- fix it if a time, number, name or position is wrong, if it states as fact something that can only be inferred, or if it blames the player for something they couldn't have known. Put the whole corrected moment in fixed.\n- keep it otherwise, with fixed null.\nThen return the verdict and exactly 3 takeaways, corrected if needed, so they match the moments that are left, each still opening with its **bold sentence**.`,
})
const moments = draft.moments.flatMap((m, i) => {
  const c = checked.checks.find((x) => x.index === i)
  if (c?.verdict === "drop") return log(`  dropped "${m.title}": ${c.reason}`) ?? []
  if (c?.verdict === "fix" && c.fixed) return log(`  fixed "${m.title}": ${c.reason}`) ?? [c.fixed]
  return [m]
})

/** The map spot comes from the data, not from Claude: the fight or objective at that time, or where the jungler stood. */
function spot(t) {
  const event = game.frames.flatMap((f) => f.e).filter((e) => e.position && ["CHAMPION_KILL", "ELITE_MONSTER_KILL"].includes(e.type) && [e.killerId, e.victimId, ...(e.assistingParticipantIds ?? [])].includes(me.participantId)).find((e) => Math.abs(e.timestamp / 1000 - t) < 12)
  if (event) return [event.position.x, event.position.y]
  const f = game.frames[Math.round(t / 60)]
  return Math.abs(t - Math.round(t / 60) * 60) <= 15 && f ? f.p[me.participantId].slice(0, 2) : null
}
log("Scoring it, and reading the fights that went badly")
const score = scoreGame(game, me.participantId)
const fights = await readFights({ game, read, video, log })
// The review is worth keeping without it, and `node scripts/coach/build.mjs` can fill it in later.
const build = await readBuild(game, me.participantId).catch((error) => log(`Build left out: ${error.message}`) ?? null)
const review = {
  id: game.id, champion: read.champion, foe: read.foe, win: read.win, kda: read.kda, duration: read.duration,
  patch: (([major, minor]) => `${+major + 10}.${minor}`)(game.version.split(".")), start: game.start, video, comps: read.comps,
  verdict: checked.verdict, plan,
  measures: measures.map((m) => ({ ...m, note: draft.notes.find((n) => n.label === m.label)?.note ?? "" })),
  moments: moments.filter((m) => m.t >= 0 && m.t <= read.duration).sort((a, b) => a.t - b.t).map((m) => ({ ...m, end: Math.min(read.duration, Math.max(m.t, m.end)), spot: spot(m.t) })),
  curve, takeaways: checked.takeaways, score, fights, build,
  study: { games: study.games, players: study.players.length, sameChampion: study.champions[read.champion]?.games ?? 0, days: 30 },
}
mkdirSync(path.join(COACH_DIR, "reviews"), { recursive: true })
writeFileSync(path.join(COACH_DIR, "reviews", `${game.id}.json`), JSON.stringify(review, null, 1))
log(`Done: ${score.total} out of 100, ${review.moments.length} moments, ${fights.length} fights. Run pnpm coach:open, then go to http://localhost:3000/review/${game.id}`)
