/**
 * Caleb's own solo queue rank, profile icon and most-played champions, for the About page. Writes data/owner.json.
 *
 * Four requests, so the soloq-data workflow runs it after sampling, every six hours. Locally: pnpm data:owner
 * (the key comes from RIOT_API_KEY or .env.local). The account id is looked up each run and never written down.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"

const GAME_NAME = "Klove"
const TAG_LINE = "Caleb"
// Highest LP before this file kept track (OP.GG, December 2026). After that, each run keeps the highest it has seen.
const PEAK_LP = 240
const APEX = ["MASTER", "GRANDMASTER", "CHALLENGER"]

const PLATFORM = "https://na1.api.riotgames.com"
const REGIONAL = "https://americas.api.riotgames.com"
const DATA_DIR = process.env.DATA_DIR || "data"
const OUT_FILE = path.join(DATA_DIR, "owner.json")
const KEY = process.env.RIOT_API_KEY || (existsSync(".env.local") && readFileSync(".env.local", "utf8").match(/^RIOT_API_KEY=(\S+)/m)?.[1])
if (!KEY) throw new Error("Set RIOT_API_KEY, or put it in .env.local")

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** GET a Riot endpoint, waiting out rate limits and retrying server errors. `label` keeps the account id out of errors. */
async function riot(url, label) {
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch(url, { headers: { "X-Riot-Token": KEY } })
    if (res.ok) return res.json()
    if (res.status === 429) {
      await sleep((Number(res.headers.get("retry-after")) || 10) * 1000 + 500)
      continue
    }
    if (res.status >= 500) {
      await sleep(5000 * attempt)
      continue
    }
    throw new Error(`${label}: HTTP ${res.status}`)
  }
  throw new Error(`${label}: gave up after 6 tries`)
}

const account = await riot(
  `${REGIONAL}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(GAME_NAME)}/${encodeURIComponent(TAG_LINE)}`,
  "account",
)
const summoner = await riot(`${PLATFORM}/lol/summoner/v4/summoners/by-puuid/${account.puuid}`, "summoner")
const entries = await riot(`${PLATFORM}/lol/league/v4/entries/by-puuid/${account.puuid}`, "rank")
const mastery = await riot(`${PLATFORM}/lol/champion-mastery/v4/champion-masteries/by-puuid/${account.puuid}/top?count=5`, "mastery")

// Mastery uses numeric champion ids; the site uses Data Dragon's ids, like "MonkeyKing".
const versions = await (await fetch("https://ddragon.leagueoflegends.com/api/versions.json")).json()
const dd = await (await fetch(`https://ddragon.leagueoflegends.com/cdn/${versions[0]}/data/en_US/champion.json`)).json()
const idByKey = Object.fromEntries(Object.values(dd.data).map((c) => [Number(c.key), c.id]))

const solo = entries.find((e) => e.queueType === "RANKED_SOLO_5x5")
const apex = solo && APEX.includes(solo.tier)
const previous = existsSync(OUT_FILE) ? JSON.parse(readFileSync(OUT_FILE, "utf8")) : {}

const owner = {
  riotId: `${GAME_NAME}#${TAG_LINE}`,
  region: "NA",
  profileIcon: summoner.profileIconId,
  updated: new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }),
  rank: solo
    ? { tier: solo.tier, division: apex ? null : solo.rank, lp: solo.leaguePoints, wins: solo.wins, losses: solo.losses }
    : null,
  peakLp: Math.max(previous.peakLp ?? PEAK_LP, apex ? solo.leaguePoints : 0),
  champions: mastery
    .filter((m) => idByKey[m.championId])
    .map((m) => ({ id: idByKey[m.championId], level: m.championLevel, points: m.championPoints })),
}

mkdirSync(DATA_DIR, { recursive: true })
writeFileSync(OUT_FILE, JSON.stringify(owner, null, 2) + "\n")
console.log(
  solo
    ? `${owner.riotId}: ${solo.tier} ${apex ? "" : solo.rank + " "}${solo.leaguePoints} LP, ${solo.wins}W ${solo.losses}L`
    : `${owner.riotId}: unranked in solo queue`,
)
