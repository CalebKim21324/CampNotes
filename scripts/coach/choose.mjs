// Picks the games worth reading next: the ones where the principles with the least behind them are likely to come up.
//
// Reading is the slow part, and code can tell a lot about a game without it. Each principle has a `when`: the minutes and
// the signals below that its situation needs. Claude fills it in once, and code then looks for it in every unread game.
//
// The two focus players lead: their new games are always read first. The rest of the day goes to the wider pool, spread
// over players and champions, so the coach also learns whether something is general or their style.
import { isSetAside } from "./trust.mjs"
import { untilSpawn } from "./read.mjs"

const SOON = 75
const recent = (list, t, within = 60) => list.filter((x) => x.t <= t && x.t > t - within)
const ahead = (list, t, within = 60) => list.some((x) => x.t > t && x.t <= t + within)
const spawns = (kind) => (r, t) => { const s = untilSpawn(r.objectives, kind, t); return s !== null && s <= SOON }
/** Kills for us minus deaths in the last minute. */
const swing = (r, t) => recent(r.kills, t).reduce((n, k) => n + (k.ours ? 1 : -1), 0)
const lead = (r, t) => r.lead[Math.min(r.lead.length - 1, Math.floor(t / 60))]
/** The lanes are read from 3:00 to 14:00. Later on, the last known state has to do. */
const lane = (name, test) => (r, t) => { const l = r.lanes.findLast((x) => x.lane === name && x.at <= t); return Boolean(l && test(l)) }

/** What code can see at any second of a game, and how it's explained to Claude. */
export const SIGNALS = {
  drake: ["drake is up, or spawns within 75 seconds", spawns("drake")],
  grubs: ["grubs are up, or spawn within 75 seconds", spawns("grubs")],
  herald: ["Rift Herald is up, or spawns within 75 seconds", spawns("herald")],
  baron: ["Baron is up, or spawns within 75 seconds", spawns("baron")],
  "won-fight": ["our team got more kills than it lost in the last minute", (r, t) => swing(r, t) > 0],
  "lost-fight": ["our team lost more than it killed in the last minute", (r, t) => swing(r, t) < 0],
  "i-died": ["I died in the last minute", (r, t) => recent(r.kills, t).some((k) => !k.ours && k.victim === r.champion)],
  "their-jungler-dead": ["their jungler died in the last 40 seconds", (r, t) => recent(r.kills, t, 40).some((k) => k.ours && k.victim === r.foe)],
  "we-took-objective": ["our team took drake, grubs, Herald or Baron in the last minute", (r, t) => recent(r.objectives, t).some((o) => o.ours)],
  "they-took-objective": ["their team took one in the last minute", (r, t) => recent(r.objectives, t).some((o) => !o.ours)],
  "team-ahead": ["our team is 1,500 gold or more ahead", (r, t) => lead(r, t) >= 1500],
  "team-behind": ["our team is 1,500 gold or more behind", (r, t) => lead(r, t) <= -1500],
  "unspent-gold": ["I hold 1,400 gold or more", (r, t) => r.curve[Math.floor(t / 60)]?.held >= 1400],
  "level-6": ["I reached level 6 in the last 75 seconds", (r, t) => r.clear.level6 !== null && t >= r.clear.level6 && t - r.clear.level6 < SOON],
  "in-their-jungle": ["I'm in their jungle", (r, t) => r.minutes.some((m) => m.invading && Math.abs(m.m * 60 + 60 - t) <= 30)],
  "fight-in-our-jungle": ["a fight breaks out in our jungle within a minute", (r, t) => ahead(r.fights.filter((f) => f.type === "fight in our jungle"), t)],
  "fight-top": ["I join a kill in top lane within a minute", (r, t) => ahead(r.fights.filter((f) => f.lane === "top"), t)],
  "fight-mid": ["I join a kill in mid lane within a minute", (r, t) => ahead(r.fights.filter((f) => f.lane === "mid"), t)],
  "fight-bot": ["I join a kill in bot lane within a minute", (r, t) => ahead(r.fights.filter((f) => f.lane === "bot"), t)],
  "fight-river": ["I join a fight in the river or a pit within a minute", (r, t) => ahead(r.fights.filter((f) => f.type === "river fight"), t)],
  fight: ["I join any kill within a minute", (r, t) => ahead(r.fights, t)],
  shop: ["I shop within a minute", (r, t) => ahead(r.resets, t)],
  "top-ahead": ["our top is 300 gold or more ahead", lane("top", (l) => l.gold > 300)],
  "top-behind": ["our top is 300 gold or more behind", lane("top", (l) => l.gold < -300)],
  "mid-ahead": ["our mid is 300 gold or more ahead", lane("mid", (l) => l.gold > 300)],
  "mid-behind": ["our mid is 300 gold or more behind", lane("mid", (l) => l.gold < -300)],
  "bot-ahead": ["our bot lane is 300 gold or more ahead", lane("bot", (l) => l.gold > 300)],
  "bot-behind": ["our bot lane is 300 gold or more behind", lane("bot", (l) => l.gold < -300)],
  "mid-pushed": ["mid wave is pushed to their side", lane("mid", (l) => l.state === "theirs")],
  "bot-pushed": ["bot wave is pushed to their side", lane("bot", (l) => l.state === "theirs")],
  "top-wave-ours": ["top wave is on our side", lane("top", (l) => l.state === "ours")],
  "bot-wave-ours": ["bot wave is on our side", lane("bot", (l) => l.state === "ours")],
}

/** A principle's `when`, as Claude fills it in. */
export const WHEN = {
  type: "object", required: ["from", "to", "signals", "champions"], additionalProperties: false,
  properties: { from: { type: "integer" }, to: { type: "integer" }, signals: { type: "array", items: { enum: Object.keys(SIGNALS) } }, champions: { type: "array", items: { type: "string" } } },
}
export const WHEN_TEXT = `from and to: the minutes of the game it can come up in, 0 and 60 when it's any time. signals: 1 to 3 of the signals below that are nearly always true together when its situation comes up, whether or not the player then does what it says. This is used to pick games worth reading, so a signal that comes up in every game (drake, fight, shop, won-fight) says nothing alone: add what else has to be true, and keep the minutes as narrow as the principle allows. champions: only if the situation needs one of certain champions in the game, their names as in the logs; otherwise empty.\n${Object.entries(SIGNALS).map(([name, [text]]) => `- ${name}: ${text}`).join("\n")}`

const STEP = 30
/** More of the same in one game says little new. */
const MOST = 3
/** How many separate moments in this game look like the principle's situation, up to three. */
export function spotted(when, r) {
  if (when.champions?.length && ![...Object.values(r.comps.ours), ...Object.values(r.comps.theirs)].some((c) => when.champions.includes(c))) return 0
  let [moments, before] = [0, false]
  // The last two minutes can't be graded: there's no telling what a play led to.
  for (let t = Math.max(90, when.from * 60); t <= Math.min(when.to * 60, r.duration - 120); t += STEP) {
    const now = when.signals.every((s) => SIGNALS[s]?.[1](r, t))
    if (now && !before && ++moments === MOST) break
    before = now
  }
  return moments
}

const DAY = 24 * 60 * 60e3
/** A focus player's game counts as new for this long, so a PC that was off for some days still catches up on them. */
const NEW = 7 * DAY
/** With this many moments behind it, one more is worth half as much as the first. */
const HALF = 10

/**
 * Up to `want` games, best first. `sides` are the unread ones and `read` the ones read so far, both as
 * { id, puuid, focus, read }, where `read` is what readFor returned. Read ones come in the order they were read.
 */
export function choose({ sides, read, principles, want, now = Date.now() }) {
  const newest = (a, b) => b.read.start - a.read.start
  const first = sides.filter((s) => s.focus && now - s.read.start < NEW).sort(newest).slice(0, want)
  const picked = [...first]

  // How often each situation that code spotted really was one, going by the games already read.
  const open = principles.filter((p) => p.when).map((p) => {
    const looked = read.slice(-p.games || read.length).slice(0, p.games)
    const seen = looked.reduce((n, s) => n + spotted(p.when, s.read), 0)
    const moments = (focus) => p.cases.filter((c) => focus.has(c.puuid)).length
    const two = new Set(read.filter((s) => s.focus).map((s) => s.puuid))
    const theirs = moments(two)
    return { when: p.when, real: Math.min(1, (p.cases.length + 1) / (seen + 2)), have: { two: theirs, others: p.cases.length - theirs } }
  })
  const group = (s) => (s.focus ? "two" : "others")
  const taken = new Set([...read, ...picked].map((s) => s.id))
  // Two studied junglers often meet. One side of a game is enough, as the other says little that's new, except for theirs.
  const fresh = (s) => s.focus || !taken.has(s.id)
  const left = sides.filter((s) => !picked.includes(s) && fresh(s)).map((s) => ({ s, sees: open.map((p) => p.real * spotted(p.when, s.read)) }))
  const times = (list, key) => { const n = new Map(); for (const x of list) n.set(key(x), (n.get(key(x)) ?? 0) + 1); return n }
  const [players, champions] = [times([...read, ...picked], (s) => s.puuid), times([...read, ...picked], (s) => s.read.champion)]
  // A moment is worth more the fewer there are like it, and every game picked counts as read for the next pick.
  const worth = ({ s, sees }) => {
    const settles = open.reduce((n, p, i) => n + (sees[i] * HALF) / (p.have[group(s)] + HALF), 0)
    const familiar = (s.focus ? 0 : (players.get(s.puuid) ?? 0) / 5) + (champions.get(s.read.champion) ?? 0) / 20
    return (settles + 0.1) / (1 + familiar)
  }
  const add = ({ s, sees }) => {
    picked.push(s)
    taken.add(s.id)
    players.set(s.puuid, (players.get(s.puuid) ?? 0) + 1)
    champions.set(s.read.champion, (champions.get(s.read.champion) ?? 0) + 1)
    open.forEach((p, i) => (p.have[group(s)] += sees[i]))
  }
  while (picked.length < want && left.length) {
    let best = 0
    const scores = left.map(worth)
    for (let i = 1; i < left.length; i++) if (scores[i] > scores[best] || (scores[i] === scores[best] && left[i].s.read.start > left[best].s.read.start)) best = i
    const [x] = left.splice(best, 1)
    if (fresh(x.s)) add(x)
  }
  return picked
}

/**
 * Games in groups of about `size`, never mixing set-aside games with the ones that may suggest a principle. As even as they
 * come: a question about one leftover game costs nearly as much as one about four.
 */
export function batches(games, size) {
  const groups = [games.filter((g) => !isSetAside(g.id)), games.filter((g) => isSetAside(g.id))]
  return groups.flatMap((list, i) => {
    const many = list.length && Math.max(1, Math.round(list.length / size))
    return Array.from({ length: many }, (_, b) => ({ setAside: i === 1, games: list.slice(Math.round((b * list.length) / many), Math.round(((b + 1) * list.length) / many)) }))
  })
}

export const TOPICS = {
  clear: "the first clear and later full clears: where to start, which camps in which order, when to stop clearing",
  path: "pathing: which side to clear toward and why, and what to do on the way between two plays",
  tracking: "working out where their jungler is or will be, and acting on it",
  comp: "what the two team comps ask of the jungler: who to play around, which champions to leave alone, when we're strong",
  gank: "when and where to gank or countergank",
  invade: "going into their jungle, and answering when they come into ours",
  reset: "when to recall and shop",
  tempo: "what to do right after a play, and using time when nothing is up",
  trade: "what to take elsewhere when they take something",
  objective: "drake, grubs, Rift Herald and Baron",
}
/** The topics the coach knows least about, thinnest first. Ones already asked for wait their turn. */
export function thinnest(principles, asked = {}) {
  const have = (t) => principles.filter((p) => p.topic === t).length
  return Object.keys(TOPICS).sort((a, b) => have(a) - have(b) || (asked[a] ?? 0) - (asked[b] ?? 0))
}
