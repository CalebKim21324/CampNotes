// Builds the North America solo queue jungle tier list from the Riot API, modeled on LOL.PS's statistics page.
// Run with: pnpm data:soloq (needs RIOT_API_KEY in .env.local or the environment). GitHub Actions starts it every 6 hours
// and pushes its counts every 80 minutes (see .github/workflows/soloq-data.yml).
//
// Each run:
//  1. Loads the Emerald-and-above ladder (LEAGUE-V4). It stays in memory and is never written anywhere.
//  2. Samples ranked solo games (MATCH-V5) that started since the last run's window ended, so no game is counted twice.
//  3. Keeps games where at least half the players are Emerald or above, and adds each jungler's games and wins,
//     and every champion's bans, to data/soloq-counts.json. That file holds per-champion totals only.
//  4. Adds each jungler's runes, summoner spells and final items to data/soloq-builds.json, for the champion
//     pages. For every game that counts it also reads the timeline (one more request), for starting items, the
//     order of the first items, and skill order. Like LOL.PS, every option is counted with its games and wins.
//  5. Rebuilds data/soloq.json, the tier list the site reads.
//
// A run lasts hours, so it is built not to lose them. A request that keeps failing is skipped rather than ending the
// run. Games are counted into the files at every checkpoint push, at the end, and if the run crashes or is stopped
// (SIGINT or SIGTERM, as GitHub Actions sends on a cancel or timeout), so the workflow can still push what was counted.
//
// Environment: RUN_MINUTES (how long to sample, default 10), DATA_DIR (default "data"),
// SUMMARY_FILE (where to write a commit message), LADDER_PAGES (pages per division, for quick tests only),
// MIN_MATCHES (games a patch needs before it is shown, for tests only), MIN_RANKED_PLAYERS (for tests with a short
// ladder only), TIMELINE_SHARE (0 to 1, default 1),
// REBUILD_ONLY ("true" remakes the tier list from the saved totals without sampling, and leaves the window alone),
// PUSH_EVERY_MINUTES (GitHub Actions only: also push the counts this often with scripts/push-data.sh; off by default,
// since local runs must never commit the data files), FIRST_PUSH_MINUTES (when the first of those pushes may come,
// default PUSH_EVERY_MINUTES; it still waits for the ladder to load, about 35 minutes into a run).
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

const PLATFORM = "https://na1.api.riotgames.com"
const REGIONAL = "https://americas.api.riotgames.com"
const QUEUE = "RANKED_SOLO_5x5"
const QUEUE_ID = 420
const APEX = ["challenger", "grandmaster", "master"]
const DIVISIONS = ["DIAMOND", "EMERALD"].flatMap((tier) => ["I", "II", "III", "IV"].map((division) => ({ tier, division })))

/** A game counts as Emerald and above when at least this many of its 10 players are. */
const MIN_RANKED_PLAYERS = process.env.MIN_RANKED_PLAYERS ? Number(process.env.MIN_RANKED_PLAYERS) : 5
/** Most games taken from one player's history per run, so no single champion pool dominates the sample. */
const GAMES_PER_PLAYER = 3
/** Only games that started at least this long ago, so they are over. */
const SETTLE_HOURS = 2
/** How far back the very first run looks. */
const FIRST_WINDOW_DAYS = 7
/**
 * Patches sampled before the first and last game times were recorded started at the first run's window, which opened
 * on Dec 10, 2026. Their newest game is no later than the end of the last window.
 */
const UNTRACKED_FIRST = 1796944699
const KEEP_PATCHES = 2
/**
 * Share of kept games whose timeline is read too. Each one costs a request that could have read another game, so
 * reading all of them samples about 13% fewer games. Worth it: core builds, starting items, first items and skill
 * orders all come from timelines, and core builds need the most (three items in order split into many combinations).
 * At 0.3 (until Dec 18, 2026) a day of games gave 9 of 62 junglers a core build; reading every timeline makes that
 * about 31, with the rest filling in over the following days.
 */
const TIMELINE_SHARE = process.env.TIMELINE_SHARE ? Number(process.env.TIMELINE_SHARE) : 1
/** Items bought in the first 90 seconds are the starting items. */
const START_MS = 90_000
/** Skill orders are compared over the first 15 levels. */
const SKILL_LEVELS = 15
/** Most options kept per champion, per kind; rarer ones are dropped so the file stays small. */
const KEEP_OPTIONS = { runes: 30, shards: 12, spells: 8, items: 40, boots: 10, starts: 12, first: 15, core: 30, skills: 6, levels: 15 }

// What gets shown, following LOL.PS.
/** LOL.PS lists a champion in a lane from a 0.5% pick rate. */
const MIN_PICK_RATE = 0.5
/**
 * A patch is shown once it has this many games; until then the patch before stays up. At 5,000 games a jungler at the
 * 0.5% pick rate floor has about 25, so the rarest picks' win rates are rough; common picks have hundreds.
 */
const MIN_MATCHES = Number(process.env.MIN_MATCHES) || 5_000
/**
 * In the score only, win rate is pulled toward 50% as if there were this many extra even games. Junglers' real win
 * rates only spread about 1.5 points around 50%, while chance alone moves a 200-game win rate by 3.5, so a small
 * sample mostly measures luck. 0.25 / 0.015² ≈ 1,000 is the standard (empirical Bayes) weight for that spread, and
 * both our first 8,000 games and LOL.PS's far larger sample give about 1,000. As a patch's games pile up, the pull
 * fades for every champion.
 */
const PRIOR_GAMES = 1_000
/**
 * LOL.PS doesn't publish its PS Score formula. This one is fitted to their own NA Emerald+ jungle numbers
 * (patches 26.23 and 26.24, R² 0.92): across junglers, pick rate moves it at least as much as win rate, and bans barely count.
 */
const psScore = (winRate, pickRate, banRate) => -32.8 + 1.58 * winRate + 3.22 * Math.log(pickRate) + 0.05 * banRate
/**
 * Tiers 1 to 5 by how far a score sits from the average listed jungler, in standard deviations.
 * These cuts reproduce LOL.PS's own tiers from their scores for 85-95% of junglers.
 */
const TIER_CUTS = [1.3, 0.5, -0.1, -1.25]

const RUN_MINUTES = Number(process.env.RUN_MINUTES) || 10
const PUSH_EVERY_MINUTES = Number(process.env.PUSH_EVERY_MINUTES) || 0
const FIRST_PUSH_MINUTES = Number(process.env.FIRST_PUSH_MINUTES) || PUSH_EVERY_MINUTES
const DATA_DIR = process.env.DATA_DIR || "data"
const LADDER_PAGES = Number(process.env.LADDER_PAGES) || Infinity
const COUNTS_FILE = path.join(DATA_DIR, "soloq-counts.json")
const BUILDS_FILE = path.join(DATA_DIR, "soloq-builds.json")
const OUT_FILE = path.join(DATA_DIR, "soloq.json")

const KEY = process.env.RIOT_API_KEY || (existsSync(".env.local") && readFileSync(".env.local", "utf8").match(/^RIOT_API_KEY=(\S+)/m)?.[1])
if (!KEY) throw new Error("Set RIOT_API_KEY in .env.local or the environment")

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const shuffle = (list) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
const log = (message) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${message}`)
const count = (n) => n.toLocaleString("en-US")

// ---- Rate limits ----
// Riot counts each routing value (na1, americas) separately, so each host gets its own limiter.
// Personal and development keys allow 20 requests a second and 100 every 2 minutes. Use at most 85 of those 100,
// so the same key still works for local lookups while this runs.
class Limiter {
  times = []
  async take() {
    for (;;) {
      const now = Date.now()
      this.times = this.times.filter((t) => t > now - 120_000)
      const wait = Math.max(
        this.times.length >= 85 ? this.times[this.times.length - 85] + 120_000 - now : 0,
        this.times.length >= 19 ? this.times[this.times.length - 19] + 1_000 - now : 0,
      )
      if (wait <= 0) return void this.times.push(now)
      await sleep(wait + 10)
    }
  }
}
const limiters = new Map()

/** Set when the Riot API refuses the key itself: nothing more can be read, so the run saves what it has and stops. */
let stopReason = null

/** GET from the Riot API. Returns null for 404. `label` is what gets logged, so player ids never reach the logs. */
async function riot(url, label) {
  const host = new URL(url).host
  if (!limiters.has(host)) limiters.set(host, new Limiter())
  for (let attempt = 1; ; attempt++) {
    await limiters.get(host).take()
    let res
    try {
      res = await fetch(url, { headers: { "X-Riot-Token": KEY } })
    } catch (error) {
      if (attempt < 5) {
        await sleep(5_000 * attempt)
        continue
      }
      throw new Error(`${label}: ${error.message}`)
    }
    if (res.ok) return res.json()
    if (res.status === 404) return null
    if (res.status === 429) {
      await sleep((Number(res.headers.get("retry-after")) || 10) * 1_000 + 500)
      continue
    }
    if (res.status >= 500 && attempt < 5) {
      await sleep(5_000 * attempt)
      continue
    }
    if (res.status === 401 || res.status === 403) stopReason ??= `Riot API refused the key (${res.status})`
    throw new Error(`${label}: Riot API answered ${res.status}`)
  }
}

// ---- Ladder ----
const ladder = { puuids: new Set(), players: [], maxWeight: 1, done: false, stop: false }

/**
 * A ladder request that keeps failing is tried again each minute for a few minutes (Riot's outages are usually short),
 * then skipped. Returns undefined when skipped: missing one page only leaves out a few hundred players' games.
 */
async function ladderRequest(url, label) {
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      return await riot(url, label)
    } catch (error) {
      if (stopReason || ladder.stop) throw error
      log(`${error.message}${attempt < 5 ? ", trying again in a minute" : ", skipped"}`)
      if (attempt < 5) await sleep(60_000)
    }
  }
  return undefined
}

function addToLadder(entry) {
  if (!entry.puuid || ladder.puuids.has(entry.puuid)) return
  ladder.puuids.add(entry.puuid)
  if (entry.inactive) return
  // Weighting by games played samples each game about equally, since every game has 10 players.
  const weight = entry.wins + entry.losses
  ladder.players.push({ puuid: entry.puuid, weight })
  ladder.maxWeight = Math.max(ladder.maxWeight, weight)
}

async function loadLadder() {
  for (const tier of APEX) {
    if (ladder.stop) return
    const league = await ladderRequest(`${PLATFORM}/lol/league/v4/${tier}leagues/by-queue/${QUEUE}`, `${tier} league`)
    league?.entries.forEach(addToLadder)
  }
  // Page through the divisions in turn, so the players known early in a run come from every rank.
  let open = DIVISIONS.map((d) => ({ ...d, page: 1 }))
  while (open.length) {
    for (const d of open) {
      if (ladder.stop) return
      const entries = await ladderRequest(`${PLATFORM}/lol/league/v4/entries/${QUEUE}/${d.tier}/${d.division}?page=${d.page}`, `${d.tier} ${d.division} page ${d.page}`)
      // A skipped page (undefined) moves on to the next one; an empty page is the end of the division.
      if (entries !== undefined && (!entries?.length || d.page >= LADDER_PAGES)) d.done = true
      entries?.forEach(addToLadder)
      d.page++
    }
    open = open.filter((d) => !d.done)
  }
  ladder.done = true
}

const polled = new Set()
function pickPlayer() {
  for (let tries = 0; tries < 100_000; tries++) {
    const p = ladder.players[Math.floor(Math.random() * ladder.players.length)]
    if (p && !polled.has(p.puuid) && Math.random() * ladder.maxWeight < p.weight) {
      polled.add(p.puuid)
      return p
    }
  }
  return null
}

// ---- Games ----
/** A rune page as "8000:8010,9111,9104,8014|8100:8143,8135": each tree, then its runes in slot order. */
function runePage(perks) {
  const tree = (kind) => perks?.styles?.find((s) => s.description === kind)
  const primary = tree("primaryStyle")
  const secondary = tree("subStyle")
  if (!primary || !secondary) return null
  const part = (s) => `${s.style}:${s.selections.map((x) => x.perk).join(",")}`
  return `${part(primary)}|${part(secondary)}`
}

/** The parts of a game this script uses, or null for remakes and other queues. */
function extract({ info }) {
  if (info.queueId !== QUEUE_ID || info.gameDuration < 300 || info.participants.some((p) => p.gameEndedInEarlySurrender)) return null
  const junglers = info.participants.filter((p) => p.teamPosition === "JUNGLE")
  if (junglers.length !== 2) return null
  const [major, minor] = info.gameVersion.split(".").map(Number)
  return {
    // Riot's game version 16.24 is patch 26.24.
    patch: `${major + 10}.${minor}`,
    start: Math.floor((info.gameStartTimestamp ?? info.gameCreation) / 1000),
    players: info.participants.map((p) => p.puuid),
    junglers: junglers.map((p) => ({
      participantId: p.participantId,
      champion: p.championId,
      win: p.win,
      runes: runePage(p.perks),
      shards: p.perks?.statPerks ? [p.perks.statPerks.offense, p.perks.statPerks.flex, p.perks.statPerks.defense].join(",") : null,
      spells: [p.summoner1Id, p.summoner2Id].sort((a, b) => a - b).join(","),
      items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].filter(Boolean),
    })),
    bans: [...new Set(info.teams.flatMap((t) => t.bans.map((b) => b.championId)))].filter((id) => id > 0),
  }
}

/** Each jungler's skill order (like "QEWQQRQ...") and purchases in order, with undone purchases taken back out. */
function readTimeline(timeline, junglers) {
  const out = new Map(junglers.map((j) => [j.participantId, { skills: "", purchases: [] }]))
  for (const frame of timeline.info.frames) {
    for (const e of frame.events) {
      const j = out.get(e.participantId)
      if (!j) continue
      if (e.type === "SKILL_LEVEL_UP" && e.levelUpType === "NORMAL") j.skills += "QWER"[e.skillSlot - 1] ?? ""
      else if (e.type === "ITEM_PURCHASED") j.purchases.push({ id: e.itemId, at: e.timestamp })
      else if (e.type === "ITEM_UNDO" && e.beforeId) {
        const i = j.purchases.findLastIndex((p) => p.id === e.beforeId)
        if (i >= 0) j.purchases.splice(i, 1)
      }
    }
  }
  return out
}

/** Games sampled but not yet counted into the totals; checkpoint() and the end of the run count them. */
const pending = []
const stats = { polls: 0, fetched: 0, games: 0, timelines: 0, skipped: 0 }

/** Reads a game's timeline and keeps each jungler's skill order and purchases on the game. */
async function addTimeline(id, game) {
  const timeline = await riot(`${REGIONAL}/lol/match/v5/matches/${id}/timeline`, "timeline")
  if (timeline) {
    game.timeline = readTimeline(timeline, game.junglers)
    stats.timelines++
  }
}

async function sample(window, deadline, checkpoint) {
  const taken = new Set()
  const queue = []
  // Games sampled while the ladder was still loading (the first half hour or so of a run), that can't be told to
  // count yet. Their timelines are read once the ladder is known, so those games get builds too.
  const later = []
  let last = Date.now()
  let nextPush = PUSH_EVERY_MINUTES ? Date.now() + FIRST_PUSH_MINUTES * 60_000 : Infinity
  while (Date.now() < deadline && !stopReason) {
    if (Date.now() - last > 10 * 60_000) {
      last = Date.now()
      log(`${count(ladder.players.length)} players known${ladder.done ? "" : " so far"}, ${count(stats.polls)} histories read, ${count(stats.games)} games, ${count(stats.timelines)} timelines`)
    }
    // Games can only be counted once the whole ladder is known, and their late timelines read. Skip a push that would
    // come just before the last one.
    if (Date.now() >= nextPush && ladder.done && !later.length) {
      if (deadline - Date.now() > (PUSH_EVERY_MINUTES * 60_000) / 4) checkpoint()
      nextPush = Date.now() + PUSH_EVERY_MINUTES * 60_000
    }
    try {
      if (ladder.done && later.length) {
        if (!stats.later) log(`Ladder loaded: reading timelines for ${count(later.length)} games sampled before it was`)
        stats.later = (stats.later ?? 0) + 1
        const { id, game } = later.pop()
        if (rankedPlayers(game) >= MIN_RANKED_PLAYERS) await addTimeline(id, game)
        continue
      }
      if (!queue.length) {
        const player = ladder.players.length ? pickPlayer() : null
        if (!player) {
          if (ladder.done) break
          await sleep(2_000)
          continue
        }
        stats.polls++
        const ids = await riot(
          `${REGIONAL}/lol/match/v5/matches/by-puuid/${player.puuid}/ids?queue=${QUEUE_ID}&type=ranked&startTime=${window.start}&endTime=${window.end}&count=100`,
          "match history",
        )
        const fresh = shuffle((ids ?? []).filter((id) => !taken.has(id))).slice(0, GAMES_PER_PLAYER)
        fresh.forEach((id) => taken.add(id))
        queue.push(...fresh)
        continue
      }
      const id = queue.pop()
      const match = await riot(`${REGIONAL}/lol/match/v5/matches/${id}`, "match")
      if (match) stats.fetched++
      const game = match && extract(match)
      if (!game) continue
      pending.push(game)
      stats.games++
      // Only for games already known to count: the ladder only grows, so they can't drop out later.
      if (Math.random() < TIMELINE_SHARE) {
        if (rankedPlayers(game) >= MIN_RANKED_PLAYERS) await addTimeline(id, game)
        else if (!ladder.done) later.push({ id, game })
      }
    } catch (error) {
      // riot() has already retried. Skip this one request (a timeline lost is only a game without one).
      if (stopReason) break
      stats.skipped++
      if (stats.skipped <= 20 || stats.skipped % 100 === 0) log(`Skipped ${error.message}; ${count(stats.skipped)} skipped so far`)
    }
  }
}

const rankedPlayers = (game) => game.players.filter((p) => ladder.puuids.has(p)).length

// ---- Builds ----
// Per patch and champion, each kind of choice is { games, by: { option: [games, wins] } }. `games` counts the games
// where that kind was seen, so rates stay right when, say, only some games had a timeline.
function tally(kinds, kind, options, win) {
  const list = [...new Set(options.filter((o) => o != null && o !== ""))]
  if (!list.length) return
  const k = (kinds[kind] ??= { games: 0, by: {} })
  k.games++
  for (const option of list) {
    const e = (k.by[option] ??= [0, 0])
    e[0]++
    if (win) e[1]++
  }
}

/** The order Q, W and E were maxed in, like "QEW", or null if the game ended before any reached 5 points. */
function maxOrder(skills) {
  const fifth = (key) => {
    let n = 0
    for (let i = 0; i < skills.length; i++) if (skills[i] === key && ++n === 5) return i
    return Infinity
  }
  const points = (key) => [...skills].filter((s) => s === key).length
  const keys = ["Q", "W", "E"]
  if (keys.every((k) => fifth(k) === Infinity)) return null
  return keys.sort((a, b) => fifth(a) - fifth(b) || points(b) - points(a)).join("")
}

function addBuild(kinds, j, timeline, item) {
  tally(kinds, "runes", [j.runes], j.win)
  tally(kinds, "shards", [j.shards], j.win)
  tally(kinds, "spells", [j.spells], j.win)
  tally(kinds, "items", j.items.filter(item.legendary).map(String), j.win)
  tally(kinds, "boots", j.items.filter(item.boots).slice(0, 1).map(String), j.win)
  if (!timeline) return
  // Everyone gets a free ward trinket, so it isn't part of a start.
  const start = timeline.purchases.filter((p) => p.at < START_MS && !item.trinket(p.id)).map((p) => p.id).sort((a, b) => a - b)
  tally(kinds, "starts", [start.join(",")], j.win)
  const legendaries = [...new Set(timeline.purchases.map((p) => p.id).filter(item.legendary))]
  tally(kinds, "first", legendaries.slice(0, 1).map(String), j.win)
  if (legendaries.length >= 3) tally(kinds, "core", [legendaries.slice(0, 3).join(",")], j.win)
  tally(kinds, "skills", [maxOrder(timeline.skills)], j.win)
  if (timeline.skills.length >= SKILL_LEVELS) tally(kinds, "levels", [timeline.skills.slice(0, SKILL_LEVELS)], j.win)
}

/** Keeps the most-played options of each kind. */
function trimBuilds(builds) {
  for (const patch of Object.values(builds.patches)) {
    for (const kinds of Object.values(patch.champions)) {
      for (const [kind, k] of Object.entries(kinds)) {
        if (!k.by) continue
        k.by = Object.fromEntries(Object.entries(k.by).sort((a, b) => b[1][0] - a[1][0]).slice(0, KEEP_OPTIONS[kind] ?? 20))
      }
    }
  }
}

// ---- Tier list ----
const byPatch = (a, b) => {
  const [a1, a2] = a.split(".").map(Number)
  const [b1, b2] = b.split(".").map(Number)
  return b1 - a1 || b2 - a2
}
const rate = (n, of) => Math.round((n / of) * 10_000) / 100

const easternDay = (seconds) => new Date(seconds * 1000).toLocaleDateString("en-CA", { timeZone: "America/New_York" })

/** The junglers listed on one patch, best first, with their rating, tier (1 best to 5) and rank. */
function rankPatch(bucket, names) {
  const champions = Object.entries(bucket.champions)
    .filter(([id, c]) => names.has(id) && rate(c.games, bucket.matches) >= MIN_PICK_RATE)
    .map(([id, c]) => {
      const pickRate = rate(c.games, bucket.matches)
      const banRate = rate(c.bans, bucket.matches)
      const steady = ((c.wins + PRIOR_GAMES / 2) / (c.games + PRIOR_GAMES)) * 100
      return {
        id,
        name: names.get(id),
        score: Math.round(psScore(steady, pickRate, banRate) * 100) / 100,
        games: c.games,
        winRate: rate(c.wins, c.games),
        pickRate,
        banRate,
      }
    })
    .sort((a, b) => b.score - a.score)
  if (champions.length < 2) return null

  const scores = champions.map((c) => c.score)
  const mean = scores.reduce((a, b) => a + b) / scores.length
  const sd = Math.sqrt(scores.reduce((a, s) => a + (s - mean) ** 2, 0) / scores.length) || 1
  return champions.map((c, i) => {
    const cut = TIER_CUTS.findIndex((t) => (c.score - mean) / sd >= t)
    return { ...c, tier: cut < 0 ? 5 : cut + 1, rank: i + 1 }
  })
}

function tierList(state, names) {
  const patches = Object.keys(state.patches).sort(byPatch)
  const shown = patches.find((p) => state.patches[p].matches >= MIN_MATCHES)
  if (!shown) return null
  const bucket = state.patches[shown]
  const before = patches[patches.indexOf(shown) + 1]
  const last = before && state.patches[before].matches >= MIN_MATCHES ? state.patches[before] : null
  const champions = rankPatch(bucket, names)
  if (!champions) return null
  // Where each jungler stood on the patch before, for the movement arrows. Null for one that wasn't listed then.
  const lastStanding = new Map((last && rankPatch(last, names))?.map((c) => [c.id, c]) ?? [])
  return {
    source: "https://developer.riotgames.com/apis#match-v5",
    region: "North America",
    rank: "Emerald and above",
    patch: shown,
    ...(last && { lastPatch: before }),
    updated: new Date().toISOString(),
    // The days its games were played, in North American (Eastern) time.
    from: easternDay(bucket.first ?? UNTRACKED_FIRST),
    to: easternDay(bucket.last ?? state.windowEnd),
    games: bucket.matches,
    champions: champions.map(({ id, name, tier, rank, score, games, winRate, pickRate, banRate }) => {
      const then = lastStanding.get(id)
      return {
        id,
        name,
        tier,
        rank,
        score,
        games,
        winRate,
        pickRate,
        lastPickRate: last ? (then?.pickRate ?? null) : null,
        ...(last && { lastTier: then?.tier ?? null, lastRank: then?.rank ?? null, lastWinRate: then?.winRate ?? null }),
        banRate,
      }
    }),
  }
}

// ---- Run ----
const state = existsSync(COUNTS_FILE) ? JSON.parse(readFileSync(COUNTS_FILE, "utf8")) : { windowEnd: null, patches: {} }
// Start the time range of patches saved before it was recorded, so their first game isn't mistaken for a new one.
for (const bucket of Object.values(state.patches)) {
  if (bucket.matches && bucket.first == null) {
    bucket.first = UNTRACKED_FIRST
    bucket.last = state.windowEnd
  }
}
/** Data Dragon JSON, tried a few times: a hiccup there shouldn't cost a whole run. */
async function getJson(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url)
      if (res.ok) return await res.json()
      throw new Error(`${url} answered ${res.status}`)
    } catch (error) {
      if (attempt >= 4) throw error
      await sleep(15_000 * attempt)
    }
  }
}
const versions = await getJson("https://ddragon.leagueoflegends.com/api/versions.json")
const dd = await getJson(`https://ddragon.leagueoflegends.com/cdn/${versions[0]}/data/en_US/champion.json`)
const idByKey = new Map(Object.values(dd.data).map((c) => [Number(c.key), c.id]))
const names = new Map(Object.values(dd.data).map((c) => [c.id, c.name]))

if (process.env.REBUILD_ONLY === "true") {
  const list = tierList(state, names)
  const line = list ? `Showing patch ${list.patch}: ${list.champions.length} junglers from ${count(list.games)} games` : `No patch has ${count(MIN_MATCHES)} games yet`
  log(`Rebuilt from saved totals. ${line}`)
  if (list) {
    mkdirSync(DATA_DIR, { recursive: true })
    writeFileSync(OUT_FILE, JSON.stringify(list, null, 1) + "\n")
    if (process.env.SUMMARY_FILE) {
      writeFileSync(process.env.SUMMARY_FILE, `data: rebuild NA solo queue tier list for patch ${list.patch}\n\n- Rebuilt from the saved totals; no new games sampled\n- ${line}\n`)
    }
  }
  process.exit(0)
}

const now = Math.floor(Date.now() / 1000)
const window = { start: state.windowEnd ?? now - FIRST_WINDOW_DAYS * 86_400, end: now - SETTLE_HOURS * 3_600 }
if (window.end <= window.start) {
  log("No new games to sample yet")
  process.exit(0)
}
// Finished items for Summoner's Rift: nothing builds out of them and they cost 2,200 gold or more. Boots apart.
const itemData = (await getJson(`https://ddragon.leagueoflegends.com/cdn/${versions[0]}/data/en_US/item.json`)).data
const isBoots = (id) => id !== 1001 && !!itemData[id]?.tags?.includes("Boots")
const item = {
  boots: isBoots,
  trinket: (id) => !!itemData[id]?.tags?.includes("Trinket"),
  legendary: (id) => {
    const it = itemData[id]
    return !!it && !it.into?.length && (it.gold?.total ?? 0) >= 2200 && it.maps?.["11"] !== false && !isBoots(id) && !it.tags?.includes("Consumable")
  },
}
const builds = existsSync(BUILDS_FILE) ? JSON.parse(readFileSync(BUILDS_FILE, "utf8")) : { patches: {} }
/** Games counted this run, and how many of them the last push didn't include (for the commit message). */
const run = { added: 0, addedByPatch: {}, unpushed: 0 }

/** Counts the pending games into the totals and builds, each checked against the ladder as far as it is known. */
function merge() {
  for (const game of pending.splice(0)) {
    if (rankedPlayers(game) < MIN_RANKED_PLAYERS) continue
    const bucket = (state.patches[game.patch] ??= { matches: 0, champions: {} })
    const champion = (key) => {
      const id = idByKey.get(key)
      return id && (bucket.champions[id] ??= { games: 0, wins: 0, bans: 0 })
    }
    bucket.matches++
    bucket.first = Math.min(bucket.first ?? game.start, game.start)
    bucket.last = Math.max(bucket.last ?? game.start, game.start)
    run.added++
    run.unpushed++
    run.addedByPatch[game.patch] = (run.addedByPatch[game.patch] ?? 0) + 1
    const buildBucket = (builds.patches[game.patch] ??= { champions: {} })
    for (const j of game.junglers) {
      const c = champion(j.champion)
      if (c) {
        c.games++
        if (j.win) c.wins++
        addBuild((buildBucket.champions[idByKey.get(j.champion)] ??= {}), j, game.timeline?.get(j.participantId), item)
      }
    }
    for (const key of game.bans) {
      const c = champion(key)
      if (c) c.bans++
    }
  }
}

/**
 * Counts the pending games and writes the three data files and the commit message. Synchronous, so it also works in a
 * signal handler. Returns null, writing nothing, while no game has been counted: then the window stays where it was
 * and the next run samples it. Once games are counted the window has to move on with them, or a later run could
 * count the same games again.
 */
function save() {
  merge()
  if (!run.added) return null
  for (const old of Object.keys(state.patches).sort(byPatch).slice(KEEP_PATCHES)) delete state.patches[old]
  for (const old of Object.keys(builds.patches)) if (!state.patches[old]) delete builds.patches[old]
  state.windowEnd = window.end
  mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(COUNTS_FILE, JSON.stringify(state) + "\n")
  // Trim a copy: the full counts stay in memory until the run ends, so a later checkpoint ranks options fairly.
  const trimmed = structuredClone(builds)
  trimBuilds(trimmed)
  writeFileSync(BUILDS_FILE, JSON.stringify(trimmed) + "\n")
  const list = tierList(state, names)
  if (list) writeFileSync(OUT_FILE, JSON.stringify(list, null, 1) + "\n")

  const totals = Object.keys(state.patches)
    .sort(byPatch)
    .map((p) => `${p}: ${count(state.patches[p].matches)} games`)
    .join(", ")
  const shownLine = list ? `Showing patch ${list.patch}: ${list.champions.length} junglers from ${count(list.games)} games` : `No patch has ${count(MIN_MATCHES)} games yet, so the tier list is unchanged`
  if (process.env.SUMMARY_FILE) {
    const subject = list ? `data: update NA solo queue stats for patch ${list.patch}` : "data: add NA solo queue games"
    const body = [`- ${count(run.unpushed)} new Emerald+ ranked games from the Riot API`, `- Totals ${totals}`, `- ${shownLine}`]
    writeFileSync(process.env.SUMMARY_FILE, `${subject}\n\n${body.join("\n")}\n`)
  }
  return { totals, shownLine }
}

/** Saves and pushes what has been counted so far, so a run that dies later keeps it and the site shows it sooner. */
function checkpoint() {
  const saved = save()
  if (!saved) return
  log(`Checkpoint: ${count(run.added)} games counted so far. ${saved.shownLine}. Pushing.`)
  try {
    execFileSync("bash", [path.join("scripts", "push-data.sh"), process.env.SUMMARY_FILE ?? ""], { stdio: "inherit", timeout: 5 * 60_000 })
    run.unpushed = 0
  } catch (error) {
    log(`The checkpoint push failed (${error.message}); the next push will include these games`)
  }
}

// Cancelling a run in GitHub Actions, or hitting its time limit, sends SIGINT and then SIGTERM.
let stopping = false
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (stopping) return
    stopping = true
    log(`${signal}: saving the games counted so far, then stopping`)
    save()
    process.exit(1)
  })
}

log(`Sampling games from ${new Date(window.start * 1000).toISOString()} to ${new Date(window.end * 1000).toISOString()} for ${RUN_MINUTES} minutes`)
const ladderLoad = loadLadder().catch((error) => log(`The ladder stopped loading: ${error.message}`))
let failure = null
try {
  await sample(window, Date.now() + RUN_MINUTES * 60_000, checkpoint)
} catch (error) {
  // A bug, not a Riot API error (those are skipped): still count and save everything sampled until now.
  failure = error
  log(`Sampling stopped early: ${error.stack ?? error.message}`)
}
ladder.stop = true
await ladderLoad
if (stopReason) log(`Stopped early: ${stopReason}`)
log(
  `Ladder: ${count(ladder.puuids.size)} Emerald+ players${ladder.done ? "" : " (not fully loaded)"}. Read ${count(stats.polls)} histories, ${count(stats.fetched)} games and ${count(stats.timelines)} timelines` +
    (stats.skipped ? `; skipped ${count(stats.skipped)} requests that kept failing.` : "."),
)
const saved = save()
if (saved) {
  log(`Added ${count(run.added)} Emerald+ games (${Object.entries(run.addedByPatch).map(([p, n]) => `${p}: ${count(n)}`).join(", ")}). Totals ${saved.totals}.`)
  log(saved.shownLine)
} else {
  log("No Emerald+ games were counted, so the files and the sampling window are unchanged")
}
// The workflow still pushes what was saved; the failed status is there so someone looks.
if (failure || stopReason) process.exitCode = 1
