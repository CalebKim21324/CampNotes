// What a player's games have in common: the habits on their page. Only counting, no Claude, so it costs nothing and can run
// after every review. It looks at the last 50 ranked jungle games, reviewed or not.
//
//   pnpm coach:habits           count again, write .coach/profile.json, and show what was left out and why
//   pnpm coach:habits --more    first download the ranked jungle games of the last 90 days that aren't here yet
//
// Environment: RIOT_ID ("Name#Tag", default Caleb's), for --more.
//
// Every habit is a plain count in each game: how many times out of how many, or how much in how many minutes. The same is
// counted in the studied Challenger games, and only a gap that chance hardly explains is shown. What's usual for them is
// kept in .coach/typical.json, and never written down here: this file is public, and the study isn't.
import { createHash } from "node:crypto"
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { champion } from "./digest.mjs"
import { dayOf } from "./lock.mjs"
import { readFor } from "./read.mjs"
import { COACH_DIR, findAccount, hasGame, loadGame, readGame, soloIds } from "./riot.mjs"
import { studiedReads } from "./score.mjs"
import { bar } from "./trust.mjs"

/** Shorter games were over before most of this could happen. */
const SHORTEST = 900
/** Below this there's nothing to say about a habit yet, whatever the numbers are. */
const MOMENTS = 10
const GAMES = 5
/** The player's games that count, the newest ones, and how far back to look for them. */
const LAST = 50
const DAYS = 90
/** Studied games before they can say what's usual. */
const STUDIED = 100
/** A habit never shows when chance alone gives a gap this big more often than this. */
const SURE = 0.05
/** With hundreds of games even a tiny gap isn't chance, so it also has to be this big a part of what's usual. */
const WORTH = 0.1
/** Shown at most, for each of the two lists. */
const MOST = 3
/** A champion is named from this many of the moments, when it also has this much of all of them. */
const NAMED = 5
const NAMED_SHARE = 2 / 3
/** What's usual hardly moves in a week. The daily learning renews it anyway. */
const OLD = 7 * 24 * 60 * 60e3

/** The ones worth planning a game around. Whether grubs and Herald are worth it depends on the game, so nobody is told off for leaving them. */
const isBig = (kind) => kind === "drake" || kind === "baron"
const myDeaths = (r) => r.fights.flatMap((f) => f.order.filter((o) => o.who === "ME").map((o) => o.t))

/**
 * The catalogue. `count` gives [how many, out of how many] in one game, from what readFor returns. `better` says which way
 * is good, and `label` names it in the list of everything counted. The evidence is `share` (its sentence, before the percentages) or `rate` (decimals, what, and per what). `fix` is
 * for the bad side and `keep` for the good one. `read` is a section of /fundamentals, by its id and exact title.
 */
export const HABITS = [
  {
    id: "alone",
    label: "Deaths alone against two or more",
    better: "less",
    // Nobody on the team in the kills around it, and nobody a screen away either.
    count: (r) => [r.fights.filter((f) => f.us === 1 && f.them >= 2).reduce((n, f) => n + f.order.filter((o) => o.who === "ME" && !o.near).length, 0), myDeaths(r).length],
    share: (n, of, on) => `**${n} of ${of}** deaths came alone against two or more${on}.`,
    fix: { title: "Dying with nobody there", instead: "**Count who can get there** before you walk in. If nobody can, farm or recall." },
    keep: { title: "Rarely caught alone" },
    read: ["trading", "Trade across the map"],
  },
  {
    id: "after-a-won-fight",
    label: "Won fights that turned into drake or Baron",
    better: "more",
    count: (r) => {
      const chances = r.fights.filter((f) => f.killed.length > f.lost.length && !f.died)
        .map((f) => ({ up: Object.keys(f.context.next).filter((kind) => isBig(kind) && f.context.next[kind] <= 20), got: f.after.ours })).filter((x) => x.up.length)
      return [chances.filter((x) => x.up.some((kind) => x.got.includes(kind))).length, chances.length]
    },
    share: (n, of, on) => `With drake or Baron up, **${n} of ${of}** won fights turned into it${on}.`,
    fix: { title: "Leaving after a won fight", instead: "**Ask what's up** before you go back to your camps." },
    keep: { title: "Won fights become objectives" },
    read: ["baron", "Start Baron when they're down a player"],
  },
  {
    id: "dead-when-it-falls",
    label: "Their drakes and Barons right after a death",
    better: "less",
    count: (r) => {
      const theirs = r.objectives.filter((o) => isBig(o.kind) && !o.ours)
      return [theirs.filter((o) => myDeaths(r).some((t) => o.t >= t && o.t <= t + 60)).length, theirs.length]
    },
    share: (n, of, on) => `**${n} of ${of}** drakes and Barons they took came within a minute after a death${on}.`,
    fix: { title: "Dead when an objective falls", instead: "While one is up, **go in with your team** or not at all." },
    keep: { title: "Alive when objectives are up" },
    read: ["baron", "Start Baron when they're down a player"],
  },
  {
    id: "late-farm",
    label: "Jungle CS a minute after 14:00",
    better: "more",
    count: (r) => {
      const [at, last] = [r.curve[14], r.curve.at(-1)]
      return at && last.m > 15 ? [last.cs - at.cs, last.m - 14] : [0, 0]
    },
    rate: [1, "jungle CS", "a minute after 14:00"],
    fix: { title: "Farm drops after 14 minutes", instead: "Clear what's up **between** fights." },
    keep: { title: "Keeps farming after 14 minutes" },
    read: ["farm", "Farm 70%, help 30%"],
  },
  {
    id: "early-farm",
    label: "Jungle CS at 14:00",
    better: "more",
    count: (r) => (r.curve[14] ? [r.curve[14].cs, 1] : [0, 0]),
    rate: [0, "jungle CS", "at 14:00"],
    fix: { title: "Slow farm early", instead: "**Put farm first**, and help a lane when it's close to your next camp." },
    keep: { title: "Fast farm early" },
    read: ["farm", "Farm 70%, help 30%"],
  },
  {
    id: "early-deaths",
    label: "Deaths a game before 14:00",
    better: "less",
    count: (r) => [myDeaths(r).filter((t) => t < 840).length, 1],
    rate: [1, "deaths", "a game before 14:00"],
    fix: { title: "Dying early", instead: "**Know where their jungler is** before you start a fight. If you don't, take your camps." },
    keep: { title: "Hard to kill early" },
    read: ["tracking", "Track the enemy jungler"],
  },
  {
    id: "drake-for-grubs",
    label: "Drake back when they take the grubs",
    better: "more",
    count: (r) => {
      const grubs = r.objectives.filter((o) => o.kind === "grubs" && !o.ours)
      // Three come at once. From a minute before the first falls to a minute and a half after the last.
      if (grubs.length < 3) return [0, 0]
      return [r.objectives.some((o) => o.kind === "drake" && o.ours && o.t >= grubs[0].t - 60 && o.t <= grubs.at(-1).t + 90) ? 1 : 0, 1]
    },
    share: (n, of, on) => `They took all three grubs in ${of} games, and drake went the other way in **${n} of them**${on}.`,
    fix: { title: "Nothing back for grubs", instead: "When they start grubs, **go to the other side**: drake, or their camps there." },
    keep: { title: "Trades grubs for drake" },
    read: ["trading", "Trade across the map"],
  },
  {
    id: "first-to-six",
    label: "Level 6 before their jungler",
    better: "more",
    count: (r) => (r.clear.level6 && r.clear.foeLevel6 ? [r.clear.level6 < r.clear.foeLevel6 ? 1 : 0, 1] : [0, 0]),
    share: (n, of, on) => `First to level 6 in **${n} of ${of}** games${on}.`,
    fix: { title: "Level 6 after their jungler", instead: "**Set up for the second crab** as your second clear ends." },
    keep: { title: "Level 6 before their jungler" },
    read: ["second-crab", "Win the second crab"],
  },
  {
    id: "lane-fights",
    label: "Early lane fights won",
    better: "more",
    count: (r) => {
      const fights = r.fights.filter((f) => f.lane && f.t < 840)
      return [fights.filter((f) => f.killed.length > f.lost.length).length, fights.length]
    },
    share: (n, of, on) => `**${n} of ${of}** fights in a lane before 14:00 ended ahead on kills${on}.`,
    fix: { title: "Ganks that don't pay", instead: "Go when **the wave is on your side**. At their tower, wait for it to bounce back." },
    keep: { title: "Ganks that pay" },
    read: ["ganking", "Gank where the wave helps you"],
  },
  {
    id: "invades",
    label: "Invades that end in a death",
    better: "less",
    count: (r) => {
      // Seen once a minute, so minutes in a row are one trip.
      const trips = []
      for (const x of r.invades) {
        const last = trips.at(-1)
        if (last && x.t - last.t <= 60) Object.assign(last, { t: x.t, died: last.died || x.died })
        else trips.push({ t: x.t, died: x.died })
      }
      return [trips.filter((x) => x.died).length, trips.length]
    },
    share: (n, of, on) => `**${n} of ${of}** trips into their jungle before 20:00 ended in a death${on}.`,
    fix: { title: "Dying on invades", instead: "**Know where their jungler is** first, and that your lanes can move before theirs." },
    keep: { title: "Invades and gets out" },
    read: ["invading", "Invade with information"],
  },
]

/** One game's counts, or null when it was too short to say anything. */
export const counts = (read) => (read.duration < SHORTEST ? null : { champion: read.champion, habits: Object.fromEntries(HABITS.map((h) => [h.id, h.count(read)])) })

/** One habit over many games. `games` are the ones where it could happen at all. */
function total(games, id) {
  const all = games.map((g) => g.habits[id]).filter(([, of]) => of > 0)
  return { n: all.reduce((sum, [n]) => sum + n, 0), of: all.reduce((sum, [, of]) => sum + of, 0), games: all.length }
}

/**
 * What's usual, from the studied games. `spread` is how far single games are from it, for each moment. Taken over whole
 * games, because moments in the same game go together: one bad game can hold five deaths of the same kind.
 */
export function typicalOf(games) {
  const habits = HABITS.map(({ id }) => {
    const { n, of } = total(games, id)
    const off = games.reduce((sum, g) => sum + (g.habits[id][0] - (n / of) * g.habits[id][1]) ** 2, 0)
    return [id, { n, of, spread: of ? off / of : 0 }]
  })
  return { games: games.length, habits: Object.fromEntries(habits) }
}

/**
 * The chance of a gap at least this big, either way, between two groups that do the same thing equally often. The gap is
 * measured in what luck usually gives: the more moments on both sides, the less that is.
 */
export function chance(a, b, spread) {
  const luck = Math.sqrt(spread * (1 / a.of + 1 / b.of))
  if (!(luck > 0)) return 1
  const x = Math.abs(a.n / a.of - b.n / b.of) / luck / Math.SQRT2
  // The tail of the normal curve (Abramowitz and Stegun 7.1.26).
  const t = 1 / (1 + 0.3275911 * x)
  return ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
}

/** ", 9 of them on Vi" when one champion clearly makes up most of it, and does it more than the others do. Else nothing. */
function mostlyOn(games, id, spread) {
  const all = total(games, id)
  for (const name of new Set(games.map((g) => g.champion))) {
    const [on, rest] = [total(games.filter((g) => g.champion === name), id), total(games.filter((g) => g.champion !== name), id)]
    if (!rest.of || on.n < NAMED || on.n < NAMED_SHARE * all.n || on.n / on.of <= rest.n / rest.of || chance(on, rest, spread) > SURE) continue
    return `, ${on.n === all.n ? "all" : on.n} of them on ${champion(name)?.name ?? name}`
  }
  return ""
}

/**
 * Every habit against what's usual, the ones furthest from chance first. `verdict` is "fix" or "keep" when it's worth
 * showing, and otherwise why it isn't: "few" (not enough moments yet), "chance", or "small" (real, but too small to matter).
 */
export function compare(mine, typical) {
  const rows = HABITS.map((habit) => {
    const [me, usual] = [total(mine, habit.id), typical.habits[habit.id]]
    const enough = me.of >= MOMENTS && me.games >= GAMES && typical.games >= STUDIED && usual.of > 0
    const [value, normal] = [me.n / me.of, usual.n / usual.of]
    return { habit, me, value, normal, spread: usual.spread, enough, chance: enough ? chance(me, usual, usual.spread) : null }
  })
  // Look at ten things and one of them stands out by luck, so the bar rises with the number that don't stand out.
  const line = Math.min(SURE, bar(rows.filter((r) => r.enough).map((r) => r.chance)))
  return rows
    .map((r) => {
      const good = r.value > r.normal === (r.habit.better === "more")
      const verdict = !r.enough ? "few" : r.chance > line ? "chance" : Math.abs(r.value - r.normal) < WORTH * r.normal ? "small" : good ? "keep" : "fix"
      return { ...r, verdict }
    })
    .sort((a, b) => (a.chance ?? 2) - (b.chance ?? 2))
}

const percent = (x) => `${Math.round(100 * x)}%`
const number = (habit, x) => (habit.share ? percent(x) : x.toFixed(habit.rate[0]))
/** What a player's page shows for a habit: `Habit` in lib/lookup/types.ts. */
function written({ habit, me, value, normal, spread, verdict }, mine) {
  const [id, label] = habit.read
  // Only when the moments themselves are the point: the deaths to stop, or the trades to keep making.
  const on = (verdict === "fix") === (habit.better === "less") ? mostlyOn(mine, habit.id, spread) : ""
  const evidence = habit.share
    ? `${habit.share(me.n, me.of, on)} That's ${percent(value)}, against ${percent(normal)} for Challenger junglers.`
    : (([decimals, what, per]) => `**${value.toFixed(decimals)} ${what}** ${per}, against ${normal.toFixed(decimals)} for Challenger junglers.`)(habit.rate)
  return { title: habit[verdict].title, evidence, ...(verdict === "fix" && { instead: habit.fix.instead }), read: { href: `/fundamentals#${id}`, label } }
}

/** What to work on and what to keep doing, the clearest first, and everything that was compared. Empty lists when nothing stands out. */
export function choose(mine, typical) {
  const rows = compare(mine, typical)
  const list = (verdict) => rows.filter((r) => r.verdict === verdict).slice(0, MOST).map((r) => written(r, mine))
  // Everything there were enough moments for, in the order of the catalogue, whether it stands out or not.
  const compared = HABITS.flatMap((h) => rows.filter((r) => r.habit === h && r.enough))
  return { better: list("fix"), good: list("keep"), compared: compared.map((r) => ({ label: r.habit.label, mine: number(r.habit, r.value), usual: number(r.habit, r.normal) })) }
}

// ---- The files ----
const TYPICAL = path.join(COACH_DIR, "typical.json")
const PROFILE = path.join(COACH_DIR, "profile.json")
/** The player's own games that were downloaded to be counted. They have no review, and never get one from being here. */
const OWN = path.join(COACH_DIR, "own-games.json")
/** Changes when something is counted in another way, and then the old numbers don't compare anymore. */
const COUNTED = createHash("sha256").update(HABITS.map((h) => `${h.id}${h.count}`).join()).digest("hex").slice(0, 12)
/** The page may be reading it, so it's never there half written. */
function save(file, content) {
  writeFileSync(`${file}.new`, JSON.stringify(content, null, 1))
  renameSync(`${file}.new`, file)
}

/** Can these still be compared with? */
export const isFresh = (typical, now = Date.now()) => typical?.counted === COUNTED && now - typical.at < OLD

/** What's usual, from disk while it's fresh. `reads` are the studied games, for a run that has them open anyway. */
function usual(reads) {
  const saved = existsSync(TYPICAL) ? JSON.parse(readFileSync(TYPICAL, "utf8")) : null
  if (!reads && isFresh(saved)) return saved
  const typical = { at: Date.now(), counted: COUNTED, ...typicalOf((reads ?? studiedReads()).map(counts).filter(Boolean)) }
  save(TYPICAL, typical)
  return typical
}

/** Downloads the player's ranked jungle games of the last months, newest first. Games on disk aren't asked for again. */
async function fetchMore() {
  const [name, tag] = (process.env.RIOT_ID || "Klove#Caleb").split("#")
  const account = await findAccount(name, tag)
  if (!account) throw new Error(`No Riot account ${name}#${tag}`)
  const jungled = (players) => players.find((p) => p.puuid === account.puuid)?.teamPosition === "JUNGLE"
  const listed = (await soloIds(account.puuid, DAYS)) ?? []
  const ids = []
  let fresh = 0
  for (const id of listed) {
    if (ids.length >= LAST) break
    const here = hasGame(id)
    const game = await loadGame(id, (match) => jungled(match.info.participants))
    if (!game || !jungled(game.participants)) continue
    ids.push(id)
    if (!here) fresh++
  }
  save(OWN, { puuid: account.puuid, fetched: dayOf(), ids })
  console.log(`${ids.length} ranked jungle games from the last ${DAYS} days, ${fresh} of them new here`)
}

/** The player's last games, newest first: the reviewed ones, and the ones downloaded only to be counted. */
function lastGames() {
  const folder = path.join(COACH_DIR, "reviews")
  const reviews = (existsSync(folder) ? readdirSync(folder) : []).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(path.join(folder, f), "utf8")))
  const own = existsSync(OWN) ? JSON.parse(readFileSync(OWN, "utf8")) : { puuid: null, ids: [] }
  const isPlayer = new Map([
    ...own.ids.map((id) => [id, (p) => p.puuid === own.puuid]),
    // A champion is only once in a ranked game.
    ...reviews.map((r) => [r.id, (p) => p.teamPosition === "JUNGLE" && p.championName === r.champion]),
  ])
  return [...isPlayer]
    .map(([id, mine]) => { const game = readGame(id); return { start: game.start, counts: counts(readFor(game, game.participants.find(mine).participantId)) } })
    .filter((g) => g.counts)
    .sort((a, b) => b.start - a.start)
    .slice(0, LAST)
    .map((g) => g.counts)
}

/** Counts again and writes .coach/profile.json. Returns every habit with its verdict, or null when there are no games yet. */
export function updateHabits(reads = null) {
  const mine = lastGames()
  if (!mine.length) return null
  const typical = usual(reads)
  save(PROFILE, { games: mine.length, written: dayOf(), habits: choose(mine, typical) })
  return compare(mine, typical)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const WHY = { fix: "work on", keep: "keep", few: "too few", chance: "chance", small: "too small" }
  if (process.argv.includes("--more")) await fetchMore()
  const rows = updateHabits()
  console.log(rows ? `${JSON.parse(readFileSync(PROFILE, "utf8")).games} games counted` : "No games yet. Start with pnpm coach:review, or pnpm coach:habits --more.")
  for (const { habit, me, value, normal, chance: luck, verdict } of rows ?? []) {
    const show = (x) => number(habit, x)
    console.log(`${WHY[verdict].padEnd(10)}${habit.id.padEnd(20)}${(me.of ? `${show(value)} against ${show(normal)}` : "never came up").padEnd(18)}${habit.share ? `${me.n} of ${me.of}` : `${me.games} games`}${luck === null ? "" : `, by chance ${luck < 0.01 ? "under 1%" : percent(luck)} of the time`}`)
  }
}
