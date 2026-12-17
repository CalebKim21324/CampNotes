// Compares the Riot API tier list (data/soloq.json) with LOL.PS's (data/lolps.json, from pnpm data:lolps).
// Run with: pnpm compare:lolps. Local only: LOL.PS's numbers are never committed or shown on the site.
import { existsSync, readFileSync } from "node:fs"

for (const file of ["data/soloq.json", "data/lolps.json"])
  if (!existsSync(file)) throw new Error(`${file} is missing. Run pnpm data:soloq and pnpm data:lolps first.`)
const ours = JSON.parse(readFileSync("data/soloq.json", "utf8"))
const theirs = JSON.parse(readFileSync("data/lolps.json", "utf8"))
const byId = new Map(theirs.champions.map((c) => [c.id, c]))

console.log(`Ours: patch ${ours.patch}, ${ours.games.toLocaleString("en-US")} games. LOL.PS: patch ${theirs.patch}, ${theirs.games.toLocaleString("en-US")} games.\n`)
console.log("champion        tier   win rate        pick rate       ban rate")
const both = ours.champions.filter((c) => byId.has(c.id))
for (const c of both) {
  const t = byId.get(c.id)
  const pair = (a, b) => `${a.toFixed(1).padStart(5)} ${b.toFixed(1).padStart(5)}`.padEnd(16)
  console.log(`${c.name.padEnd(15)} ${c.tier} ${t.tier}${c.tier === t.tier ? " " : "*"}  ${pair(c.winRate, t.winRate)}${pair(c.pickRate, t.pickRate)}${pair(c.banRate, t.banRate)}`)
}

const mean = (f) => both.reduce((a, c) => a + Math.abs(f(c, byId.get(c.id))), 0) / both.length
const onlyOurs = ours.champions.filter((c) => !byId.has(c.id)).map((c) => c.name)
const onlyTheirs = theirs.champions.filter((t) => !ours.champions.some((c) => c.id === t.id)).map((t) => t.name)
console.log(`
Same tier: ${both.filter((c) => c.tier === byId.get(c.id).tier).length} of ${both.length}, within one tier: ${both.filter((c) => Math.abs(c.tier - byId.get(c.id).tier) <= 1).length}
Average gap: win rate ${mean((c, t) => c.winRate - t.winRate).toFixed(2)}, pick rate ${mean((c, t) => c.pickRate - t.pickRate).toFixed(2)}, ban rate ${mean((c, t) => c.banRate - t.banRate).toFixed(2)} points
Only in ours: ${onlyOurs.join(", ") || "none"}. Only in LOL.PS: ${onlyTheirs.join(", ") || "none"}.`)
