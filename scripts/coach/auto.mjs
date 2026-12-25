// Reviews your new ranked jungle games by itself. The Windows task "CampNotes auto review" runs this every 10 minutes, and
// most runs find nothing and say nothing.
//
// Only ranked solo queue games you jungled, played after this was first run. It never starts a review while you're in a
// game, so it can't slow one down, and it waits for the recording to be saved.
//
// Environment: RIOT_ID and RECORDINGS, as in review.mjs.
import { execFileSync, spawnSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { covers, recordings } from "./recordings.mjs"
import { COACH_DIR, findAccount, loadGame, soloIds } from "./riot.mjs"

const MINUTE = 60e3
/** How far back to look, so games from days when this PC was off still get their review. */
const DAYS = 14
/** Medal needs a moment to save. After this long without a recording, the game is reviewed without one. */
const WAIT_FOR_RECORDING = 20 * MINUTE
/** A recording that was written to this recently may still be growing. */
const SETTLED = 2 * MINUTE
/** An hour apart, so a used-up Claude limit has time to reset. */
const TRIES = 12
const TRY_AGAIN = 60 * MINUTE

const FILE = path.join(COACH_DIR, "auto.json")
const state = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { since: Date.now(), games: {}, trouble: null }
const save = () => writeFileSync(FILE, JSON.stringify(state, null, 1))
const log = (text) => console.log(`${new Date().toLocaleString()}  ${text}`)
const reviewed = (id) => existsSync(path.join(COACH_DIR, "reviews", `${id}.json`))
/** The game itself, not the client you queue in. */
const inGame = () =>
  process.platform === "win32" && execFileSync("tasklist", ["/FI", "IMAGENAME eq League of Legends.exe", "/FO", "CSV", "/NH"], { encoding: "utf8", windowsHide: true }).includes("League of Legends.exe")

/** The game if it's ready for a review, or null. Games that never will be are remembered, so they're only looked at once. */
async function ready(id, puuid) {
  const g = (state.games[id] ??= { looks: 0, tries: 0 })
  if (g.skip || Date.now() < (g.next ?? 0)) return null
  let role = null
  const game = await loadGame(id, (match) => (role = match.info.participants.find((p) => p.puuid === puuid)?.teamPosition) === "JUNGLE")
  if (!game) {
    // Riot can take a few minutes to have all of a new game, so only a remake is still missing after a few looks.
    if (role && role !== "JUNGLE") g.skip = `played ${role.toLowerCase()}`
    else if (++g.looks >= 3) g.skip = "a remake, or not available"
    return null
  }
  if (game.start < state.since) g.skip = "played before automatic reviews"
  else if (game.participants.find((p) => p.puuid === puuid)?.teamPosition !== "JUNGLE") g.skip = "not your jungle game"
  if (g.skip) return null
  const recording = recordings().find(covers(game))
  if (recording ? Date.now() - recording.to < SETTLED : Date.now() - game.end < WAIT_FOR_RECORDING) return null
  return game
}

async function main() {
  if (inGame()) return
  // Everything started from here inherits this, so nothing on the PC has to wait for a review.
  os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
  const [name, tag] = (process.env.RIOT_ID || "Klove#Caleb").split("#")
  const account = await findAccount(name, tag)
  if (!account) throw new Error(`No Riot account ${name}#${tag}`)
  // Oldest first, the order they were played in.
  for (const id of ((await soloIds(account.puuid, DAYS)) ?? []).reverse()) {
    if (reviewed(id)) continue
    const game = await ready(id, account.puuid)
    if (!game) continue
    if (inGame()) return
    const g = state.games[id]
    log(`Reviewing ${id}`)
    const { status } = spawnSync(process.execPath, [path.join(import.meta.dirname, "review.mjs"), id], { stdio: "inherit", windowsHide: true })
    if (status === 0 && reviewed(id)) {
      delete state.games[id]
      log(`${id} is ready`)
    } else if (++g.tries >= TRIES) {
      g.skip = `failed ${TRIES} times`
      log(`${id} failed ${TRIES} times, so it's left out. To try it yourself: pnpm coach:review ${id}`)
    } else {
      g.next = Date.now() + TRY_AGAIN
      log(`${id} failed. Trying again in an hour`)
    }
    save()
  }
}

try {
  await main()
  state.trouble = null
} catch (error) {
  // Said once, not every 10 minutes while the internet is down.
  if (state.trouble !== error.message) log(error.message)
  state.trouble = error.message
  process.exitCode = 1
}
save()
