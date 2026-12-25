// One game's score out of 100, for the review page: where it would rank among the studied Challenger jungle games.
// 50 is a typical Challenger game, 80 beats 80% of them. Winning isn't counted by itself, and no part of it comes from
// Claude, so the same game always gets the same score.
//
// Every number below was kept because it separates wins from losses in those games. Time between shops, unspent gold and
// how soon the first ultimate is used were tried too, and don't.
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { COACH_DIR, GAMES_DIR, readGame } from "./riot.mjs"
import { readFor } from "./read.mjs"

const minutes = (r) => r.duration / 60
const at14 = (r, mine, theirs) => (r.curve[14] && r.duration >= 840 ? r.curve[14][mine] - r.curve[14][theirs] : null)
const share = (list, test) => (list.length ? list.filter(test).length / list.length : null)
const kills = (r) => r.kills.filter((k) => k.ours).length
const signed = (n, unit) => `${n >= 0 ? "+" : "-"}${Math.abs(Math.round(n)).toLocaleString("en-US")}${unit}`

/** Each part's weight, and its numbers: how to read one from a game, and whether more is better (1) or worse (-1). */
export const PARTS = [
  { key: "early", label: "Early game", weight: 25, numbers: [[(r) => at14(r, "gold", "foeGold"), 1], [(r) => at14(r, "level", "foeLevel"), 1], [(r) => r.fights.filter((f) => f.t < 840).reduce((n, f) => n + f.killed.length - f.lost.length, 0), 1]],
    detail: (r) => (r.curve[14] ? `${signed(at14(r, "gold", "foeGold"), " gold")} and ${signed(at14(r, "level", "foeLevel"), Math.abs(at14(r, "level", "foeLevel")) === 1 ? " level" : " levels")} on ${r.foe} at 14:00` : "Over before 14:00") },
  { key: "farm", label: "Farming", weight: 20, numbers: [[(r) => r.clear.cs[600], 1], [(r) => r.clear.cs[840], 1], [(r) => r.curve.at(-1).cs / minutes(r), 1]],
    detail: (r) => `${Math.round(r.clear.cs[600] ?? 0)} jungle CS at 10:00, ${(r.curve.at(-1).cs / minutes(r)).toFixed(1)} a minute` },
  { key: "fights", label: "Fights", weight: 20, numbers: [[(r) => share(r.fights, (f) => f.killed.length > f.lost.length), 1], [(r) => (r.kda[0] + r.kda[2]) / minutes(r), 1], [(r) => (kills(r) ? (r.kda[0] + r.kda[2]) / kills(r) : null), 1]],
    detail: (r) => `Won ${r.fights.filter((f) => f.killed.length > f.lost.length).length} of ${r.fights.length}, in on ${Math.round((100 * (r.kda[0] + r.kda[2])) / Math.max(1, kills(r)))}% of kills` },
  { key: "objectives", label: "Objectives", weight: 20, numbers: [[(r) => share(r.objectives, (o) => o.ours), 1], [(r) => r.objectives.filter((o) => o.ours && o.me).length / minutes(r), 1]],
    detail: (r) => `Your team took ${r.objectives.filter((o) => o.ours).length} of ${r.objectives.length}` },
  { key: "survival", label: "Staying alive", weight: 15, numbers: [[(r) => r.kda[1] / minutes(r), -1], [(r) => (r.duration >= 840 ? r.fights.filter((f) => f.t < 840 && f.died).length : null), -1]],
    detail: (r) => `${r.kda[1]} ${r.kda[1] === 1 ? "death" : "deaths"}, ${r.fights.filter((f) => f.t < 840 && f.died).length || "none"} before 14:00` },
]

/** The share of `sorted` below `x`, counting ties as half, from 0 to 1. */
const rank = (sorted, x) => {
  let [below, same] = [0, 0]
  for (const y of sorted) if (y < x) below++; else if (y === x) same++
  return (below + same / 2) / sorted.length
}
const mean = (list) => { const l = list.filter((x) => x !== null); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0.5 }

/** Builds the scorer from the studied games. `reads` are readFor results. */
export function scorer(reads) {
  const long = reads.filter((r) => r.duration >= 900)
  const sorted = PARTS.map((p) => p.numbers.map(([f, way]) => long.map(f).filter((x) => x !== null && Number.isFinite(x)).map((x) => x * way)))
  const raw = (r) => PARTS.map((p, i) => mean(p.numbers.map(([f, way], j) => { const x = f(r); return x === null || !Number.isFinite(x) ? null : rank(sorted[i][j], x * way) })))
  const total = (parts) => PARTS.reduce((n, p, i) => n + p.weight * parts[i], 0)
  const all = long.map((r) => { const parts = raw(r); return { parts, total: total(parts), win: r.win } })
  const partLists = PARTS.map((_, i) => all.map((x) => x.parts[i]))
  const totals = all.map((x) => x.total)
  // Never 0 or 100: there's always a worse or better game than any in the sample.
  const hundred = (x) => Math.min(99, Math.max(1, Math.round(100 * x)))
  const score = (r) => { const parts = raw(r); return { total: hundred(rank(totals, total(parts))), parts: parts.map((x, i) => hundred(rank(partLists[i], x))) } }
  const middle = (win) => { const l = all.filter((x) => x.win === win).map((x) => rank(totals, x.total)).sort((a, b) => a - b); return hundred(l[Math.floor(l.length / 2)]) }
  return { score, games: long.length, typicalWin: middle(true), typicalLoss: middle(false), all: all.map((x, i) => ({ ...x, r: long[i] })) }
}

/** Every studied jungler's side of every ranked game on disk. */
export function studiedReads(without = null) {
  const studied = new Set(JSON.parse(readFileSync(path.join(COACH_DIR, "players.json"), "utf8")).map((p) => p.puuid))
  return readdirSync(GAMES_DIR).map((f) => readGame(f.replace(".json.gz", ""))).filter((g) => g.queue === 420 && g.id !== without)
    .flatMap((g) => g.participants.filter((p) => p.teamPosition === "JUNGLE" && studied.has(p.puuid)).flatMap((p) => { try { return [readFor(g, p.participantId)] } catch { return [] } }))
}

/** The page's score block: yours, their jungler's by the same measure, and what a typical win and loss look like. */
export function scoreGame(game, participantId) {
  const s = scorer(studiedReads(game.id))
  const me = readFor(game, participantId)
  const foe = readFor(game, game.participants.find((p) => p.teamPosition === "JUNGLE" && p.participantId !== participantId).participantId)
  const [mine, theirs] = [s.score(me), s.score(foe)]
  return {
    total: mine.total, foe: theirs.total, typicalWin: s.typicalWin, typicalLoss: s.typicalLoss, games: s.games,
    parts: PARTS.map((p, i) => ({ key: p.key, label: p.label, weight: p.weight, score: mine.parts[i], foe: theirs.parts[i], detail: p.detail(me) })),
  }
}

// On its own: score a game already reviewed, and put it in that review.
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = path.join(COACH_DIR, "reviews", `${process.argv[2]}.json`)
  const review = JSON.parse(readFileSync(file, "utf8"))
  const game = readGame(review.id)
  const me = game.participants.find((p) => p.teamPosition === "JUNGLE" && p.championName === review.champion && p.win === review.win)
  review.score = scoreGame(game, me.participantId)
  writeFileSync(file, JSON.stringify(review, null, 1))
  console.log(JSON.stringify(review.score, null, 1))
}
