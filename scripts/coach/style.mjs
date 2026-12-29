// What the two focus players do differently from the other Challengers. Two kinds of evidence, both only counted:
//  1. Numbers from every studied game (first reset, camps, fights joined). Each game of theirs is compared with the other
//     Challengers on the same champion, or the difference would just be who plays what.
//  2. How often they follow a principle when its situation comes up, against how often the others do.
// Many things are compared, so the bar rises with the number of comparisons, like in trust.mjs.
import { clock } from "./digest.mjs"
import { MEASURES, quantile } from "./measures.mjs"
import { bar, dice, mark } from "./trust.mjs"

const HABITS = {
  level4: ["reach level 4", "time"], cs530: ["jungle CS at 5:30", "CS"], level6: ["reach level 6", "time"], cs10: ["jungle CS at 10:00", "CS"], cs14: ["jungle CS at 14:00", "CS"],
  firstReset: ["first recall", "time"], resetGold: ["gold in hand at a recall", "gold"], resetsBy14: ["recalls by 14:00", "count"], longestOut: ["longest stretch without a shop", "span"],
  quietBy14: ["quiet minutes by 14:00", "count"], fightsBy14: ["fights joined by 14:00", "count"], deathsBy14: ["deaths by 14:00", "count"], invadesBy14: ["minutes in their jungle by 14:00", "count"],
  firstGank: ["first kill or death in a lane", "time"], firstDrake: ["first drake", "time"],
}
/** Games by the others on a champion before they say what's usual on it. */
const USUAL = 8
/** Games of theirs, and moments of each group, before a difference is worth looking at. */
const GAMES = 20
const MOMENTS = 15
/** How many of the differences listed may be chance. */
const LUCKY = 0.05
const DRAWS = 2000

const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length
/** Two-sided: how often drawing whole games again turns the difference around. `draw` returns one difference, or null. */
function chance(draw) {
  let [up, down] = [0, 0]
  for (let i = 0; i < DRAWS; i++) { const d = draw(); if (d === null || d >= 0) up++; if (d === null || d <= 0) down++ }
  return Math.min(1, (2 * Math.min(up, down)) / DRAWS)
}
const again = (list, roll) => Array.from(list, () => list[Math.floor(roll() * list.length)])

/** `reads` are readFor results, `focus` the puuids of the two. Only differences that chance hardly explains are returned. */
export function habits(reads, focus) {
  const two = new Set(focus)
  const others = Object.groupBy(reads.filter((r) => !two.has(r.puuid)), (r) => r.champion)
  const theirs = reads.filter((r) => two.has(r.puuid))
  const roll = dice(2)
  const rows = Object.entries(HABITS).flatMap(([key, [label, unit]]) => {
    const usual = Object.fromEntries(Object.entries(others).map(([c, l]) => [c, l.map(MEASURES[key]).filter((x) => x !== null && Number.isFinite(x))]).filter(([, l]) => l.length >= USUAL).map(([c, l]) => [c, mean(l)]))
    const games = theirs.map((r) => ({ who: r.puuid, value: MEASURES[key](r), usual: usual[r.champion] })).filter((x) => x.value !== null && Number.isFinite(x.value) && x.usual !== undefined)
    if (games.length < GAMES) return []
    const off = (l) => mean(l.map((x) => x.value - x.usual))
    const each = focus.map((id) => { const l = games.filter((x) => x.who === id); return { id, games: l.length, by: l.length ? off(l) : null } })
    return [{ label, unit, games: games.length, by: off(games), usual: mean(games.map((x) => x.usual)), each, chance: chance(() => off(again(games, roll))) }]
  })
  const line = bar(rows.map((r) => r.chance), LUCKY)
  return rows.filter((r) => r.chance <= line).sort((a, b) => a.chance - b.chance || Math.abs(b.by / b.usual) - Math.abs(a.by / a.usual))
}

/** Principles the two follow clearly more or less often than the others. */
export function choices(principles, focus) {
  const two = new Set(focus)
  const roll = dice(3)
  const rows = principles.flatMap((p) => {
    const marked = p.cases.filter((c) => mark(c) !== null)
    const groups = [marked.filter((c) => two.has(c.puuid)), marked.filter((c) => !two.has(c.puuid))]
    if (groups.some((g) => g.length < MOMENTS)) return []
    const share = (l) => l.filter(mark).length / l.length
    const games = groups.map((g) => Object.values(Object.groupBy(g, (c) => c.game)))
    return [{ p, two: { share: share(groups[0]), n: groups[0].length }, others: { share: share(groups[1]), n: groups[1].length }, chance: chance(() => share(again(games[0], roll).flat()) - share(again(games[1], roll).flat())) }]
  })
  const line = bar(rows.map((r) => r.chance), LUCKY)
  return rows.filter((r) => r.chance <= line).sort((a, b) => a.chance - b.chance)
}

const WORDS = { time: ["earlier", "later"], span: ["shorter", "longer"] }
const amount = (n, unit) => (unit in WORDS ? clock(Math.round(Math.abs(n))) : `${+Math.abs(n).toFixed(unit === "gold" ? 0 : 1)}${unit === "count" ? "" : ` ${unit}`}`)
const more = (n, unit) => `${amount(n, unit)} ${(WORDS[unit] ?? ["fewer", "more"])[n < 0 ? 0 : 1]}`
/** The diary's part on the two, as lines. `names` maps a puuid to a name. */
export function styleLines({ reads, principles, judged, focus, names }) {
  const known = habits(reads, focus).map((h) => `- **${h.label[0].toUpperCase()}${h.label.slice(1)}:** ${more(h.by, h.unit)} than other Challengers on the same champions, who average ${amount(h.usual, h.unit)} (${h.each.filter((e) => e.games).map((e) => `${names.get(e.id)} ${more(e.by, h.unit)} in ${e.games} games`).join(", ")}).`)
  const pct = (x) => `${Math.round(100 * x)}%`
  const play = choices(principles, focus).map(({ p, two, others }) => `- **They do this ${two.share > others.share ? "more" : "less"} often** (${pct(two.share)} of ${two.n} times, the others ${pct(others.share)} of ${others.n}): ${p.rule}`)
  const own = principles.filter((p) => p.style && p.status === "trusted").map((p) => {
    const { two, others } = judged.get(p.id)
    const well = ({ good, n }) => (n ? `${Math.round((100 * good) / n)}% of ${n}` : "never")
    return `- **Works for them, not for the others:** ${p.rule} (them: went well ${well(two.all.followed)} when followed, ${well(two.all.ignored)} when not; the others: ${well(others.all.followed)} and ${well(others.all.ignored)})`
  })
  return [...own, ...play, ...known]
}
