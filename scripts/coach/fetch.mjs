// Downloads recent solo queue games by NA's best junglers, for scripts/coach/study.mjs to learn from.
// Run with: pnpm coach:fetch (needs RIOT_API_KEY). Safe to stop and rerun: games on disk are never fetched twice.
//
// Environment: PLAYERS (junglers to study, default 20), GAMES (most games each, default 60), DAYS (how far back, default 30).
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import path from "node:path"
import { COACH_DIR, PLATFORM, REGIONAL, calls, findAccount, hasGame, loadGame, riot, soloIds } from "./riot.mjs"

const PLAYERS = Number(process.env.PLAYERS) || 20
const GAMES = Number(process.env.GAMES) || 60
const DAYS = Number(process.env.DAYS) || 30
/** Studied first, and with every game in the window: both power farm into objectives, the style Caleb wants to learn. */
const FOCUS = [["NattyNatt", "Lion"], ["NAgurin", "EU1"]]

const log = (text) => console.log(`${new Date().toISOString().slice(11, 19)} ${text}`)

const focus = []
for (const [name, tag] of FOCUS) {
  const account = await findAccount(name, tag)
  if (account) focus.push({ puuid: account.puuid, name, focus: true })
  else log(`${name}#${tag} not found`)
}
const league = await riot(`${PLATFORM}/lol/league/v4/challengerleagues/by-queue/RANKED_SOLO_5x5`, "challenger ladder")
const ladder = league.entries.sort((a, b) => b.leaguePoints - a.leaguePoints)
const lp = new Map(ladder.map((e, i) => [e.puuid, { lp: e.leaguePoints, place: i + 1 }]))
const candidates = [...focus, ...ladder.filter((e) => !focus.some((f) => f.puuid === e.puuid)).map((e) => ({ puuid: e.puuid }))]

const jungling = (puuid) => (match) => match.info.participants.find((p) => p.puuid === puuid)?.teamPosition === "JUNGLE"
/** Everyone studied before stays, with all their games: a new run only ever adds, even if it stops halfway. */
const FILE = path.join(COACH_DIR, "players.json")
const before = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : []
const save = () => {
  const now = players.map(({ queue, ...p }) => ({ ...p, games: [...new Set([...p.games, ...(before.find((b) => b.puuid === p.puuid)?.games ?? [])])] }))
  const rest = before.filter((b) => !now.some((p) => p.puuid === b.puuid))
  // Written beside it and swapped in, so a crash can't leave half a file.
  writeFileSync(`${FILE}.new`, JSON.stringify([...now, ...rest], null, 1))
  renameSync(`${FILE}.new`, FILE)
}

// The ladder doesn't say who jungles, so look at each player's last few games until there are enough junglers.
const players = []
for (const c of candidates) {
  if (players.length >= PLAYERS) break
  const ids = (await soloIds(c.puuid, DAYS)) ?? []
  if (ids.length < 10) continue
  let jungle = 0
  for (const id of ids.slice(0, 3)) if (await loadGame(id, jungling(c.puuid))) jungle++
  if (jungle < 2 && !c.focus) continue
  const account = c.name ? null : await riot(`${REGIONAL}/riot/account/v1/accounts/by-puuid/${c.puuid}`, "account")
  players.push({ ...c, ...lp.get(c.puuid), name: c.name ?? account?.gameName ?? `Challenger #${lp.get(c.puuid)?.place}`, queue: ids.slice(0, c.focus ? 100 : GAMES), games: [] })
  log(`${players.at(-1).name}: ${ids.length} games in ${DAYS} days`)
  save()
}

// A game each in turn, and three for the focus players, so stopping early still leaves an even sample.
let saved = 0
while (players.some((p) => p.queue.length)) {
  for (const p of players)
    for (const id of p.queue.splice(0, p.focus ? 3 : 1)) {
      try {
        const fresh = !hasGame(id)
        const game = await loadGame(id, jungling(p.puuid))
        if (game?.participants.find((x) => x.puuid === p.puuid)?.teamPosition !== "JUNGLE") continue
        p.games.push(id)
        if (fresh && ++saved % 25 === 0) log(`${saved} new games (${calls.made} requests, ${calls.limited} rate limited)`)
      } catch (error) {
        log(`skipped a game: ${error.message}`)
      }
    }
  save()
}
log(`Done: ${players.reduce((n, p) => n + p.games.length, 0)} games by ${players.length} junglers, ${saved} new, ${calls.made} requests`)
