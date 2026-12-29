// Decides which principles have earned trust. Only counting, no Claude and no files, so it can be tested on made-up games.
//
// Three things keep it honest:
//  1. A quarter of all games is set aside, picked by a hash of the game's id. They never suggest a principle or make one
//     look good. They only confirm it.
//  2. On the other games a principle has to beat chance with whole games drawn again and again, and the more principles
//     were tried, the higher the bar.
//  3. Then the set-aside games have to point the same way.
//
// The two focus players lead what the coach learns, so everything is counted for them, for the others, and together. What
// holds only for the two is kept as their style.
import { createHash } from "node:crypto"

/** One game in four. By the id alone, so a game never changes sides, whoever's view it's read from. */
export const isSetAside = (game) => createHash("sha256").update(game).digest()[0] % 4 === 0

/** Followed this often in the games that aren't set aside, before a principle can be trusted at all. */
const ENOUGH = 12
/** How much better it has to go when it's followed than when it isn't. */
const EDGE = 0.05
/** Of each kind, followed and not, before the set-aside games have a say. */
const ENOUGH_ASIDE = 3
/** Of the principles that pass, how many may be luck. Luck also has to get past the set-aside games, which stops half of it. */
const LUCKY = 0.2
/** At this chance of being luck a principle is close, so its moments are worth a careful second look. */
const CLOSE = 0.1
const DRAWS = 4000

/** Was it followed? The blind mark wins when there is one. Null when it turned out the principle didn't apply. */
export const mark = (c) => (c.blind === undefined ? c.followed : c.blind)

/** How often it went well when followed and when not. */
export function count(cases) {
  const out = { followed: { good: 0, n: 0 }, ignored: { good: 0, n: 0 } }
  for (const c of cases) {
    if (mark(c) === null) continue
    const x = mark(c) ? out.followed : out.ignored
    x.n++
    if (c.good) x.good++
  }
  return out
}
/** Pulled toward 50% by 20 imagined coin flips, so five lucky games can't prove anything. */
const rate = ({ good, n }) => (good + 10) / (n + 20)
/** How much following it beat not following it, from -1 to 1. */
export const edge = (p) => rate(p.followed) - rate(p.ignored)
/** The same without the coin flips. Null until both have been seen. */
export const plainEdge = ({ followed: f, ignored: i }) => (f.n && i.n ? f.good / f.n - i.good / i.n : null)

/** Random numbers that come out the same every time, so the same games always give the same verdict. */
export function dice(seed = 1) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

/** The chance that a principle this good is luck: how often it does no good when whole games are drawn again at random. */
export function luck(cases) {
  const games = new Map()
  for (const c of cases) {
    if (mark(c) === null) continue
    if (!games.has(c.game)) games.set(c.game, [0, 0, 0, 0])
    const g = games.get(c.game)
    const i = mark(c) ? 0 : 2
    g[i] += c.good ? 1 : 0
    g[i + 1]++
  }
  const list = [...games.values()]
  const all = count(cases)
  if (!all.followed.n || !all.ignored.n) return 1
  const roll = dice()
  let noGood = 0
  for (let d = 0; d < DRAWS; d++) {
    let [a, b, c, e] = [0, 0, 0, 0]
    for (let i = 0; i < list.length; i++) {
      const g = list[Math.floor(roll() * list.length)]
      a += g[0]; b += g[1]; c += g[2]; e += g[3]
    }
    if (!b || !e || a / b <= c / e) noGood++
  }
  return noGood / DRAWS
}

/** The highest chance of luck that still passes, given every test made: the more misses among them, the lower it gets. */
export function bar(chances, lucky = LUCKY) {
  const sorted = [...chances].sort((a, b) => a - b)
  return sorted.findLast((p, i) => p <= (lucky * (i + 1)) / sorted.length) ?? -1
}

/** One group's evidence: the games that choose, the ones that confirm, and what both together say. */
function evidence(cases) {
  const rest = cases.filter((c) => !isSetAside(c.game))
  const aside = count(cases.filter((c) => isSetAside(c.game)))
  const [chosen, all] = [count(rest), count(cases)]
  const agree = aside.followed.n < ENOUGH_ASIDE || aside.ignored.n < ENOUGH_ASIDE ? null : plainEdge(aside) > 0
  return { rest: chosen, aside, all, agree, luck: luck(rest) }
}
/** Does it hold for this group, as far as all its moments can say? "No" takes enough of both kinds, or a few games decide it. */
function holds(cases) {
  const all = count(cases)
  if (edge(all) >= EDGE && luck(cases) <= CLOSE) return "yes"
  return all.followed.n >= ENOUGH && all.ignored.n >= ENOUGH && plainEdge(all) <= 0 ? "no" : "open"
}

/**
 * Every principle's verdict, by id. `focus` holds the puuids of the two focus players. Dropped principles are judged too:
 * they were tried, so they count toward the bar, and they come back if the evidence turns.
 *
 *  trusted   passed on the games that choose, and the set-aside games agree
 *  waiting   passed, but too few set-aside moments yet
 *  disputed  passed, but the set-aside games point the other way
 *  held      would be trusted, but a check by hand (`doubt`) keeps it out
 *  close     not there yet, but not far
 *  beaten    had its chance and did no good, for the two either
 *  open      anything else
 */
export function judge(principles, focus = []) {
  const two = new Set(focus)
  const rows = principles.map((p) => {
    const [theirs, rest] = [p.cases.filter((c) => two.has(c.puuid)), p.cases.filter((c) => !two.has(c.puuid))]
    return { p, all: evidence(p.cases), two: evidence(theirs), others: evidence(rest), holds: { two: holds(theirs), others: holds(rest) } }
  })
  const line = bar(rows.flatMap((r) => [r.all.luck, r.two.luck]))
  const passes = (e) => e.luck <= line && e.rest.followed.n >= ENOUGH && edge(e.rest) >= EDGE
  return new Map(
    rows.map(({ p, ...r }) => {
      const passed = [r.all, r.two].filter(passes)
      const good = passed.find((e) => e.agree)
      /** The group the verdict rests on. */
      const by = (good ?? passed[0]) === r.two ? "two" : "all"
      const status =
        good ? (p.doubt ? "held" : "trusted")
        : passed.length ? (passed.some((e) => e.agree === null) ? "waiting" : "disputed")
        : r.all.rest.followed.n >= 30 && edge(r.all.rest) <= 0 && edge(r.two.rest) < EDGE ? "beaten"
        : Math.min(r.all.luck, r.two.luck) <= CLOSE ? "close" : "open"
      // Theirs alone: the two gain from it, and the others had their chance to and didn't.
      const style = Boolean(good) && r.holds.others === "no" && (by === "two" || r.holds.two === "yes")
      return [p.id, { ...r, status, style, by }]
    }),
  )
}
