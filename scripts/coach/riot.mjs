// Riot API access and the local game store shared by the coach scripts. Everything lands in .coach/, which git ignores.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { gunzipSync, gzipSync } from "node:zlib"

export const PLATFORM = "https://na1.api.riotgames.com"
export const REGIONAL = "https://americas.api.riotgames.com"
export const COACH_DIR = process.env.COACH_DIR || ".coach"
export const GAMES_DIR = path.join(COACH_DIR, "games")
mkdirSync(GAMES_DIR, { recursive: true })

const KEY = process.env.RIOT_API_KEY || (existsSync(".env.local") && readFileSync(".env.local", "utf8").match(/^RIOT_API_KEY=(\S+)/m)?.[1])
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Leaves the last of the 100 requests per 2 minutes to the soloq-data workflow, which shares this key. */
const KEEP_FREE = 12
export const calls = { made: 0, limited: 0 }

/** GET a Riot endpoint, pacing itself under the key's limits. Returns null for a 404. `label` keeps ids out of errors. */
export async function riot(url, label) {
  if (!KEY) throw new Error("Set RIOT_API_KEY in .env.local or the environment")
  for (let attempt = 1; attempt <= 8; attempt++) {
    let res
    try {
      res = await fetch(url, { headers: { "X-Riot-Token": KEY } })
    } catch {
      await sleep(3000 * attempt)
      continue
    }
    calls.made++
    if (res.ok) {
      const body = await res.json()
      // "20:1,100:120" and "3:1,57:120": requests allowed and used, per window in seconds.
      const limit = res.headers.get("x-app-rate-limit")?.split(",").find((x) => x.endsWith(":120"))
      const used = res.headers.get("x-app-rate-limit-count")?.split(",").find((x) => x.endsWith(":120"))
      const left = limit && used ? parseInt(limit) - parseInt(used) : 50
      await sleep(left <= KEEP_FREE ? 6000 : 80)
      return body
    }
    if (res.status === 404) return null
    if (res.status === 429) {
      calls.limited++
      await sleep((Number(res.headers.get("retry-after")) || 10) * 1000 + 500)
    } else if (res.status >= 500) await sleep(3000 * attempt)
    else throw new Error(`${label}: HTTP ${res.status}`)
  }
  throw new Error(`${label}: gave up`)
}

const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]))

/** Only what a review needs, so a game takes a few dozen KB on disk instead of 600. */
export function slim(match, timeline) {
  const { info } = match
  return {
    id: match.metadata.matchId,
    version: info.gameVersion,
    start: info.gameStartTimestamp,
    end: info.gameEndTimestamp,
    duration: info.gameDuration,
    queue: info.queueId,
    participants: info.participants.map((p) => ({
      ...pick(p, [
        "participantId", "puuid", "teamId", "championId", "championName", "teamPosition", "win", "kills", "deaths", "assists",
        "summoner1Id", "summoner2Id", "neutralMinionsKilled", "totalMinionsKilled", "totalAllyJungleMinionsKilled",
        "totalEnemyJungleMinionsKilled", "goldEarned", "gameEndedInEarlySurrender",
      ]),
      challenges: pick(p.challenges ?? {}, [
        "killParticipation", "scuttleCrabKills", "buffsStolen", "initialCrabCount", "initialBuffCount", "jungleCsBefore10Minutes",
        "enemyJungleMonsterKills", "alliedJungleMonsterKills", "moreEnemyJungleThanOpponent", "epicMonsterSteals",
        "killsOnLanersEarlyJungleAsJungler", "junglerKillsEarlyJungle", "dragonTakedowns", "baronTakedowns", "riftHeraldTakedowns", "voidMonsterKill",
      ]),
    })),
    teams: info.teams.map((t) => ({ teamId: t.teamId, win: t.win, objectives: t.objectives })),
    frames: timeline.info.frames.map((f) => ({
      t: f.timestamp,
      p: Object.fromEntries(
        Object.entries(f.participantFrames ?? {}).map(([id, x]) => [
          id,
          [x.position?.x ?? null, x.position?.y ?? null, x.level, x.xp, x.jungleMinionsKilled, x.minionsKilled, x.totalGold, x.currentGold],
        ]),
      ),
      e: f.events
        .filter((e) => !["WARD_PLACED", "WARD_KILL", "ITEM_DESTROYED"].includes(e.type))
        .map(({ victimDamageDealt, victimDamageReceived, victimTeamfightDamageDealt, victimTeamfightDamageReceived, realTimestamp, ...e }) => e),
    })),
  }
}

const file = (id) => path.join(GAMES_DIR, `${id}.json.gz`)
export const hasGame = (id) => existsSync(file(id))
export const readGame = (id) => JSON.parse(gunzipSync(readFileSync(file(id))))
export const saveGame = (game) => writeFileSync(file(game.id), gzipSync(JSON.stringify(game)))

/** A game with its timeline, from disk when it is there. `keep` can turn it down before the timeline is fetched. */
export async function loadGame(id, keep = () => true) {
  if (hasGame(id)) return readGame(id)
  const match = await riot(`${REGIONAL}/lol/match/v5/matches/${id}`, "match")
  if (!match || match.info.gameDuration < 600 || match.info.participants.some((p) => p.gameEndedInEarlySurrender) || !keep(match)) return null
  const timeline = await riot(`${REGIONAL}/lol/match/v5/matches/${id}/timeline`, "timeline")
  if (!timeline) return null
  const game = slim(match, timeline)
  saveGame(game)
  return game
}

export const soloIds = (puuid, days, count = 100) =>
  riot(
    `${REGIONAL}/lol/match/v5/matches/by-puuid/${puuid}/ids?queue=420&type=ranked&startTime=${Math.floor(Date.now() / 1000) - days * 86400}&count=${count}`,
    "match ids",
  )

export const findAccount = (name, tag) =>
  riot(`${REGIONAL}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`, "account")
