// Learns what good jungling looks like from the games scripts/coach/fetch.mjs saved, and writes .coach/study.json.
// Run with: pnpm coach:study
//
// Three things come out of it:
//  1. measures: what's normal for Challenger junglers (clear, level 6, resets, quiet minutes), overall and per champion.
//  2. why: which map states their ganks, invades and objectives came from. Each is compared with how common that state
//     is on an ordinary minute, since "the wave was on our side" means nothing if it's on our side half the time anyway.
//     Challengers misplay too, so results are kept beside choices: how it went with that state, and without it.
//  3. champions: lane priority and roaming as they really happened, to check scripts/coach/champions.json against.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { COACH_DIR, GAMES_DIR, readGame } from "./riot.mjs"
import { readFor } from "./read.mjs"
import { MEASURES, quantile } from "./measures.mjs"
import { reasons } from "./reasons.mjs"

const players = existsSync(path.join(COACH_DIR, "players.json")) ? JSON.parse(readFileSync(path.join(COACH_DIR, "players.json"), "utf8")) : []
const studied = new Map(players.map((p) => [p.puuid, p]))

const spread = (list) => ({ n: list.filter((x) => x !== null && Number.isFinite(x)).length, low: quantile(list, 0.25), mid: quantile(list, 0.5), high: quantile(list, 0.75) })
const share = (list, test) => (list.length ? +((100 * list.filter(test).length) / list.length).toFixed(1) : null)

// Only the two newest patches, like the tier list: camps, timers and champions change, and old habits with them.
const all = readdirSync(GAMES_DIR).map((f) => readGame(f.replace(".json.gz", ""))).filter((g) => g.queue === 420)
const patchOf = (g) => g.version.split(".").slice(0, 2).map(Number)
const patches = [...new Set(all.map((g) => patchOf(g).join(".")))].sort((a, b) => { const [x, y] = [a.split("."), b.split(".")]; return y[0] - x[0] || y[1] - x[1] }).slice(0, 2)
const reads = []
for (const game of all.filter((g) => patches.includes(patchOf(g).join(".")))) {
  for (const p of game.participants) {
    if (p.teamPosition !== "JUNGLE" || !studied.has(p.puuid)) continue
    try {
      reads.push({ ...readFor(game, p.participantId), player: studied.get(p.puuid).name, focus: !!studied.get(p.puuid).focus })
    } catch (error) {
      console.error(`${game.id}: ${error.message}`)
    }
  }
}
// Two studied junglers often meet, so one game can be read from both sides.
const unique = new Set(reads.map((r) => r.id)).size
console.log(`${unique} games by ${new Set(reads.map((r) => r.player)).size} junglers, read from ${reads.length} sides`)

// Kills are how a gank shows up in the data, so one that only burned a Flash or gave up is invisible here. Rates below
// are "of ganks that ended in a kill for someone", not of every try.

const measure = (list) => Object.fromEntries(Object.entries(MEASURES).map(([k, f]) => [k, spread(list.map(f))]))
const curve = (list) =>
  Array.from({ length: 31 }, (_, m) => {
    const at = list.map((r) => r.curve[m]).filter((x, i) => x && list[i].duration >= m * 60)
    return { m, cs: quantile(at.map((x) => x.cs), 0.5), gold: quantile(at.map((x) => x.gold), 0.5), level: quantile(at.map((x) => x.level), 0.5) }
  })

const champions = {}
for (const c of new Set(reads.map((r) => r.champion))) {
  const list = reads.filter((r) => r.champion === c)
  if (list.length >= 5) champions[c] = { games: list.length, winRate: share(list, (r) => r.win), measures: measure(list), curve: curve(list) }
}

// ---- Why they moved ----
/** The states every ordinary minute was in: what a gank or invade has to beat to mean something. */
const ordinary = reads.flatMap((r) => r.lanes.map((l) => ({ ...l, r })))
const tally = (rows, ok) => {
  const names = [...new Set(rows.flatMap((x) => x.why))]
  const all = share(rows, ok)
  return {
    n: rows.length, worked: all,
    reasons: names
      .map((name) => {
        const [yes, no] = [rows.filter((x) => x.why.includes(name)), rows.filter((x) => !x.why.includes(name))]
        return { name, share: share(rows, (x) => x.why.includes(name)), worked: share(yes, ok), without: share(no, ok), n: yes.length }
      })
      .sort((a, b) => b.share - a.share),
  }
}
const early = (x) => x.t < 1200
const ganks = reads.flatMap((r) => r.fights.filter((f) => f.lane && early(f)).map((f) => ({ ...f, r, why: reasons("gank", f, r).map((x) => x.id) })))
const invades = reads.flatMap((r) => r.invades.map((v) => ({ ...v, r, why: reasons("invade", v, r).map((x) => x.id) })))
const drakes = reads.flatMap((r) => r.objectives.filter((o) => o.kind === "drake" && o.ours && early(o)).map((o) => ({ ...o, r, why: reasons("objective", o, r).map((x) => x.id) })))
const lostDrakes = reads.flatMap((r) => r.objectives.filter((o) => o.kind === "drake" && !o.ours && early(o)).map((o) => ({ ...o, r })))
const deaths = reads.flatMap((r) => r.fights.filter((f) => f.died && early(f)).map((f) => ({ ...f, r })))

const gankWorked = (f) => f.killed.length > f.lost.length
const lift = Object.fromEntries(
  ["ours", "middle", "theirs"].map((state) => [
    state,
    { ordinary: share(ordinary.filter((l) => l.state !== "empty"), (l) => l.state === state), ganks: share(ganks.filter((f) => f.context.lanes[f.lane].state !== "empty"), (f) => f.context.lanes[f.lane].state === state) },
  ]),
)
const near = (f, kinds) => kinds.some((k) => f.after.ours.includes(k))
const study = {
  updated: new Date().toISOString(),
  games: unique, reads: reads.length,
  players: players.map(({ puuid, ...p }) => ({ name: p.name, place: p.place, lp: p.lp, focus: !!p.focus, games: reads.filter((r) => r.player === p.name).length })).filter((p) => p.games),
  measures: measure(reads), wins: measure(reads.filter((r) => r.win)), losses: measure(reads.filter((r) => !r.win)), focus: measure(reads.filter((r) => r.focus)),
  curve: curve(reads), champions,
  ganks: {
    ...tally(ganks, gankWorked), waves: lift,
    lanes: Object.fromEntries(["top", "mid", "bot"].map((l) => [l, share(ganks, (f) => f.lane === l)])),
    byWave: Object.fromEntries(["ours", "middle", "theirs", "empty"].map((s) => { const list = ganks.filter((f) => f.context.lanes[f.lane].state === s); return [s, { n: list.length, worked: share(list, gankWorked) }] })),
    byLane: Object.fromEntries([["behind", (g) => g < -300], ["even", (g) => Math.abs(g) <= 300], ["ahead", (g) => g > 300]].map(([k, t]) => { const list = ganks.filter((f) => t(f.context.lanes[f.lane].gold)); return [k, { n: list.length, share: share(ganks, (f) => t(f.context.lanes[f.lane].gold)), worked: share(list, gankWorked) }] })),
    /** After a gank that worked: how often it became something on the map. */
    then: Object.fromEntries(["top", "mid", "bot"].map((l) => { const won = ganks.filter((f) => f.lane === l && gankWorked(f)); return [l, { n: won.length, drake: share(won, (f) => near(f, ["drake"])), topSide: share(won, (f) => near(f, ["grubs", "herald"])), turret: share(won, (f) => near(f, ["turret"])), plates: share(won, (f) => f.after.plates > 0), camps: quantile(won.map((f) => f.after.camps), 0.5) }] })),
  },
  invades: { ...tally(invades, (v) => !v.died), perGame: +(invades.length / reads.length).toFixed(2), camps: quantile(invades.map((v) => v.camps), 0.5) },
  drakes: { ...tally(drakes, () => true), first: spread(reads.map(MEASURES.firstDrake)), lost: lostDrakes.length, traded: share(lostDrakes, (o) => o.r.fights.some((f) => f.killed.length > f.lost.length && Math.abs(f.t - o.t) < 60) || (o.r.minutes.find((m) => m.m === Math.floor(o.t / 60))?.camps ?? 0) >= 2 || o.r.objectives.some((x) => x.ours && Math.abs(x.t - o.t) < 90)) },
  deaths: { n: deaths.length, perGame: +(deaths.length / reads.length).toFixed(2), gotSomething: share(deaths, (f) => f.killed.length > 0 || f.after.ours.length > 0), where: Object.fromEntries(Object.entries(deaths.reduce((n, f) => ({ ...n, [f.type]: (n[f.type] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])) },
  /** First objective kills seen, to check SPAWNS in read.mjs. */
  earliest: Object.fromEntries(["drake", "grubs", "herald", "baron"].map((k) => [k, Math.min(...reads.flatMap((r) => r.objectives.filter((o) => o.kind === k).map((o) => o.t)))])),
}

// ---- Champions in lane, as played ----
const lane = {}
for (const l of ordinary) {
  if (l.wave === null || l.at < 180 || l.at > 600) continue
  // The wave from each side's own view: over 0.5 means they're the one pushing.
  const add = (names, wave, gold) => names.forEach((n) => { const x = (lane[n] ??= { waves: [], gold: [], games: new Set(), lane: {} }); x.waves.push(wave); if (Math.round(l.at / 60) === 8) x.gold.push(gold); x.games.add(l.r.id); x.lane[l.lane] = (x.lane[l.lane] ?? 0) + 1 })
  add(l.ours, l.wave, l.gold)
  add(l.theirs, 1 - l.wave, -l.gold)
}
const roam = {}
for (const r of reads) {
  const role = { TOP: "top", MIDDLE: "mid", BOTTOM: "bot", UTILITY: "bot" }
  for (const [side, ours] of [["ours", true], ["theirs", false]])
    for (const [pos, c] of Object.entries(r.comps[side])) {
      if (!role[pos] || !c) continue
      const x = (roam[c] ??= { games: 0, away: 0 })
      x.games++
      x.away += r.kills.filter((k) => k.t < 840 && k.ours === ours && (k.killer === c || k.helpers.includes(c)) && !k.where.startsWith(role[pos])).length
    }
}
study.lanes = Object.fromEntries(
  Object.entries(lane)
    .filter(([, x]) => x.games.size >= 12)
    .map(([c, x]) => [c, { games: x.games.size, lane: Object.entries(x.lane).sort((a, b) => b[1] - a[1])[0][0], push: +(x.waves.reduce((a, b) => a + b, 0) / x.waves.length).toFixed(3), gold8: Math.round(x.gold.reduce((a, b) => a + b, 0) / (x.gold.length || 1)), roam: +(roam[c].away / roam[c].games).toFixed(2) }])
    .sort((a, b) => b[1].push - a[1].push),
)
writeFileSync(path.join(COACH_DIR, "study.json"), JSON.stringify(study, null, 1))
