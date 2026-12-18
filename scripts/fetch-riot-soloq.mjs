// Builds the North America solo queue jungle tier list from the Riot API, modeled on LOL.PS's statistics page.
// Run with: pnpm data:soloq (needs RIOT_API_KEY in .env.local or the environment). GitHub Actions runs it every 6 hours.
//
// Each run:
//  1. Loads the Emerald-and-above ladder (LEAGUE-V4). It stays in memory and is never written anywhere.
//  2. Samples ranked solo games (MATCH-V5) that started since the last run's window ended, so no game is counted twice.
//  3. Keeps games where at least half the players are Emerald or above, and adds each jungler's games and wins,
//     and every champion's bans, to data/soloq-counts.json. That file holds per-champion totals only.
//  4. Rebuilds data/soloq.json, the tier list the site reads.
//
// Environment: RUN_MINUTES (how long to sample, default 10), DATA_DIR (default "data"),
// SUMMARY_FILE (where to write a commit message), LADDER_PAGES (pages per division, for quick tests only),
// MIN_MATCHES (games a patch needs before it is shown, for tests only).
import { existsSync, readFileSync } from "node:fs"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"

const PLATFORM = "https://na1.api.riotgames.com"
const REGIONAL = "https://americas.api.riotgames.com"
const QUEUE = "RANKED_SOLO_5x5"
const QUEUE_ID = 420
const APEX = ["challenger", "grandmaster", "master"]
const DIVISIONS = ["DIAMOND", "EMERALD"].flatMap((tier) => ["I", "II", "III", "IV"].map((division) => ({ tier, division })))

/** A game counts as Emerald and above when at least this many of its 10 players are. */
const MIN_RANKED_PLAYERS = 5
/** Most games taken from one player's history per run, so no single champion pool dominates the sample. */
const GAMES_PER_PLAYER = 3
/** Only games that started at least this long ago, so they are over. */
const SETTLE_HOURS = 2
/** How far back the very first run looks. */
const FIRST_WINDOW_DAYS = 7
const KEEP_PATCHES = 2

// What gets shown, following LOL.PS.
/** LOL.PS lists a champion in a lane from a 0.5% pick rate. */
const MIN_PICK_RATE = 0.5
/** A patch is shown once it has this many games; until then the patch before stays up. */
const MIN_MATCHES = Number(process.env.MIN_MATCHES) || 10_000
/** In the score only, win rate is pulled toward 50% as if there were this many extra even games. */
const PRIOR_GAMES = 50
/**
 * LOL.PS doesn't publish its PS Score formula. This one is fitted to their own NA Emerald+ jungle numbers
 * (patches 26.23 and 26.24, R² 0.92): win rate leads, popularity adds a little, bans barely count.
 */
const psScore = (winRate, pickRate, banRate) => -32.8 + 1.58 * winRate + 3.22 * Math.log(pickRate) + 0.05 * banRate
/**
 * Tiers 1 to 5 by how far a score sits from the average listed jungler, in standard deviations.
 * These cuts reproduce LOL.PS's own tiers from their scores for 85-95% of junglers.
 */
const TIER_CUTS = [1.3, 0.5, -0.1, -1.25]

const RUN_MINUTES = Number(process.env.RUN_MINUTES) || 10
const DATA_DIR = process.env.DATA_DIR || "data"
const LADDER_PAGES = Number(process.env.LADDER_PAGES) || Infinity
const COUNTS_FILE = path.join(DATA_DIR, "soloq-counts.json")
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
    throw new Error(`${label}: Riot API answered ${res.status}`)
  }
}

// ---- Ladder ----
const ladder = { puuids: new Set(), players: [], maxWeight: 1, done: false, error: null }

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
    const league = await riot(`${PLATFORM}/lol/league/v4/${tier}leagues/by-queue/${QUEUE}`, `${tier} league`)
    league?.entries.forEach(addToLadder)
  }
  // Page through the divisions in turn, so the players known early in a run come from every rank.
  let open = DIVISIONS.map((d) => ({ ...d, page: 1 }))
  while (open.length) {
    for (const d of open) {
      const entries = await riot(`${PLATFORM}/lol/league/v4/entries/${QUEUE}/${d.tier}/${d.division}?page=${d.page}`, `${d.tier} ${d.division} page ${d.page}`)
      if (!entries?.length || d.page >= LADDER_PAGES) d.done = true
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
/** The parts of a game this script uses, or null for remakes and other queues. */
function extract({ info }) {
  if (info.queueId !== QUEUE_ID || info.gameDuration < 300 || info.participants.some((p) => p.gameEndedInEarlySurrender)) return null
  const junglers = info.participants.filter((p) => p.teamPosition === "JUNGLE")
  if (junglers.length !== 2) return null
  const [major, minor] = info.gameVersion.split(".").map(Number)
  return {
    // Riot's game version 16.24 is patch 26.24.
    patch: `${major + 10}.${minor}`,
    players: info.participants.map((p) => p.puuid),
    junglers: junglers.map((p) => ({ champion: p.championId, win: p.win })),
    bans: [...new Set(info.teams.flatMap((t) => t.bans.map((b) => b.championId)))].filter((id) => id > 0),
  }
}

async function sample(window, deadline) {
  const taken = new Set()
  const queue = []
  const games = []
  let polls = 0
  let last = Date.now()
  while (Date.now() < deadline) {
    if (ladder.error) throw ladder.error
    if (Date.now() - last > 10 * 60_000) {
      last = Date.now()
      log(`${count(ladder.players.length)} players known${ladder.done ? "" : " so far"}, ${count(polls)} histories read, ${count(games.length)} games`)
    }
    if (!queue.length) {
      const player = ladder.players.length ? pickPlayer() : null
      if (!player) {
        if (ladder.done) break
        await sleep(2_000)
        continue
      }
      polls++
      const ids = await riot(
        `${REGIONAL}/lol/match/v5/matches/by-puuid/${player.puuid}/ids?queue=${QUEUE_ID}&type=ranked&startTime=${window.start}&endTime=${window.end}&count=100`,
        "match history",
      )
      const fresh = shuffle((ids ?? []).filter((id) => !taken.has(id))).slice(0, GAMES_PER_PLAYER)
      fresh.forEach((id) => taken.add(id))
      queue.push(...fresh)
      continue
    }
    const match = await riot(`${REGIONAL}/lol/match/v5/matches/${queue.pop()}`, "match")
    const game = match && extract(match)
    if (game) games.push(game)
  }
  return { games, polls, fetched: taken.size - queue.length }
}

// ---- Tier list ----
const byPatch = (a, b) => {
  const [a1, a2] = a.split(".").map(Number)
  const [b1, b2] = b.split(".").map(Number)
  return b1 - a1 || b2 - a2
}
const rate = (n, of) => Math.round((n / of) * 10_000) / 100

function tierList(state, names) {
  const patches = Object.keys(state.patches).sort(byPatch)
  const shown = patches.find((p) => state.patches[p].matches >= MIN_MATCHES)
  if (!shown) return null
  const bucket = state.patches[shown]
  const before = patches[patches.indexOf(shown) + 1]
  const last = before && state.patches[before].matches >= MIN_MATCHES ? state.patches[before] : null

  const champions = Object.entries(bucket.champions)
    .filter(([id, c]) => names.has(id) && rate(c.games, bucket.matches) >= MIN_PICK_RATE)
    .map(([id, c]) => {
      const pickRate = rate(c.games, bucket.matches)
      const banRate = rate(c.bans, bucket.matches)
      const steady = ((c.wins + PRIOR_GAMES / 2) / (c.games + PRIOR_GAMES)) * 100
      const lastPick = last?.champions[id] ? rate(last.champions[id].games, last.matches) : 0
      return {
        id,
        name: names.get(id),
        score: Math.round(psScore(steady, pickRate, banRate) * 100) / 100,
        games: c.games,
        winRate: rate(c.wins, c.games),
        pickRate,
        lastPickRate: last && lastPick >= MIN_PICK_RATE ? lastPick : null,
        banRate,
      }
    })
    .sort((a, b) => b.score - a.score)
  if (champions.length < 2) return null

  const scores = champions.map((c) => c.score)
  const mean = scores.reduce((a, b) => a + b) / scores.length
  const sd = Math.sqrt(scores.reduce((a, s) => a + (s - mean) ** 2, 0) / scores.length) || 1
  return {
    source: "https://developer.riotgames.com/apis#match-v5",
    region: "North America",
    rank: "Emerald and above",
    patch: shown,
    ...(last && { lastPatch: before }),
    updated: new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }),
    games: bucket.matches,
    champions: champions.map((c, i) => {
      const z = (c.score - mean) / sd
      const cut = TIER_CUTS.findIndex((t) => z >= t)
      const { id, name, ...stats } = c
      return { id, name, tier: cut < 0 ? 5 : cut + 1, rank: i + 1, ...stats }
    }),
  }
}

// ---- Run ----
const state = existsSync(COUNTS_FILE) ? JSON.parse(readFileSync(COUNTS_FILE, "utf8")) : { windowEnd: null, patches: {} }
const now = Math.floor(Date.now() / 1000)
const window = { start: state.windowEnd ?? now - FIRST_WINDOW_DAYS * 86_400, end: now - SETTLE_HOURS * 3_600 }
if (window.end <= window.start) {
  log("No new games to sample yet")
  process.exit(0)
}

const versions = await (await fetch("https://ddragon.leagueoflegends.com/api/versions.json")).json()
const dd = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${versions[0]}/data/en_US/champion.json`)).json()
const idByKey = new Map(Object.values(dd.data).map((c) => [Number(c.key), c.id]))
const names = new Map(Object.values(dd.data).map((c) => [c.id, c.name]))

log(`Sampling games from ${new Date(window.start * 1000).toISOString()} to ${new Date(window.end * 1000).toISOString()} for ${RUN_MINUTES} minutes`)
const ladderLoad = loadLadder().catch((error) => (ladder.error = error))
const { games, polls, fetched } = await sample(window, Date.now() + RUN_MINUTES * 60_000)
await ladderLoad
if (ladder.error) throw ladder.error
log(`Ladder: ${count(ladder.puuids.size)} Emerald+ players. Read ${count(polls)} histories and ${count(fetched)} games.`)

let added = 0
const addedByPatch = {}
for (const game of games) {
  if (game.players.filter((p) => ladder.puuids.has(p)).length < MIN_RANKED_PLAYERS) continue
  const bucket = (state.patches[game.patch] ??= { matches: 0, champions: {} })
  const champion = (key) => {
    const id = idByKey.get(key)
    return id && (bucket.champions[id] ??= { games: 0, wins: 0, bans: 0 })
  }
  bucket.matches++
  added++
  addedByPatch[game.patch] = (addedByPatch[game.patch] ?? 0) + 1
  for (const j of game.junglers) {
    const c = champion(j.champion)
    if (c) {
      c.games++
      if (j.win) c.wins++
    }
  }
  for (const key of game.bans) {
    const c = champion(key)
    if (c) c.bans++
  }
}
for (const old of Object.keys(state.patches).sort(byPatch).slice(KEEP_PATCHES)) delete state.patches[old]
state.windowEnd = window.end

await mkdir(DATA_DIR, { recursive: true })
await writeFile(COUNTS_FILE, JSON.stringify(state) + "\n")
const list = tierList(state, names)
if (list) await writeFile(OUT_FILE, JSON.stringify(list, null, 1) + "\n")

const totals = Object.keys(state.patches)
  .sort(byPatch)
  .map((p) => `${p}: ${count(state.patches[p].matches)} games`)
  .join(", ")
const shownLine = list ? `Showing patch ${list.patch}: ${list.champions.length} junglers from ${count(list.games)} games` : `No patch has ${count(MIN_MATCHES)} games yet, so the tier list is unchanged`
log(`Added ${count(added)} Emerald+ games (${Object.entries(addedByPatch).map(([p, n]) => `${p}: ${count(n)}`).join(", ") || "none"}). Totals ${totals}.`)
log(shownLine)

if (process.env.SUMMARY_FILE) {
  const subject = list ? `data: update NA solo queue stats for patch ${list.patch}` : "data: add NA solo queue games"
  const body = [`- ${count(added)} new Emerald+ ranked games from the Riot API`, `- Totals ${totals}`, `- ${shownLine}`]
  await writeFile(process.env.SUMMARY_FILE, `${subject}\n\n${body.join("\n")}\n`)
}
