// Turns the study into lessons Ask Camp Notes could answer from, each with its evidence and how far to trust it.
// Run with: node scripts/coach/lessons.mjs (after pnpm coach:learn). Reads .coach/, writes .coach/lessons.json.
//
// The words are written by hand in .coach/lessons-wording.json. Everything else is counted again on every run, so a
// lesson that stops holding drops out by itself. No finding is written down in this file: it's public, and the study isn't.
//
// How a lesson is tested:
//  - It's counted from the saved games by code. Claude's own reading of a game knows how each play ended, which colors
//    what it marks as "followed". A principle's record is kept beside a lesson, never as its proof.
//  - The map is read at a full minute, when Riot gives every position, and the result comes after it. So a gank that
//    ended in nothing counts too, and "more people" means who stood there before the fight, not who got credit for a kill.
//  - Being ahead makes everything go better, so sides are compared at the same odds of winning and time in the game. Those
//    are always from before the choice. Gold from after it would cancel out whatever the choice itself paid.
//  - Moments in one game aren't independent, so whole games are left out in turn to see how much an answer moves.
//  - Every comparison tried counts, also the ones that found nothing (Benjamini-Hochberg).
//  - The owner picked two players to learn from most, so a lesson is worked out for them, for the other Challengers and
//    for both. One that only holds for the two is kept as "their style", and what they do differently is compared too.
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs"
import path from "node:path"
import { grader } from "./grade.mjs"
import { dist, onLane, zone } from "./map.mjs"
import { MEASURES, quantile } from "./measures.mjs"
import { loadPrinciples, trusted } from "./principles.mjs"
import { SPAWNS, readFor, untilSpawn } from "./read.mjs"
import { COACH_DIR, GAMES_DIR, readGame } from "./riot.mjs"
import { bar, mark } from "./trust.mjs"

/** Map units: about one screen, and about 15 seconds of walking. */
const SCREEN = 2500
const FAR = 6000
const DRAKE = [9866, 4414]
/** Grubs, Herald and Baron share one pit. */
const TOP_PIT = [5007, 10471]
const LANE_OF = { TOP: "top", MIDDLE: "mid", BOTTOM: "bot", UTILITY: "bot" }
/** Seconds dead by level, as in read.mjs. */
const RESPAWN = [10, 10, 12, 12, 14, 16, 20, 25, 28, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5]

/** One false alarm in twenty among the comparisons that pass, at most. */
const FALSE_ALARMS = 0.05
/** A smaller difference than this isn't worth a rule, however sure it is: points for a rate, a share of the usual number otherwise. */
const WORTH = { points: 0.05, share: 0.02 }
/** Moments needed on the smaller side. */
const ENOUGH = { likely: 40, strong: 80 }
const CHAMPION_GAMES = 20
/** A player needs this many games to be set beside the two. */
const PLAYER_GAMES = 15

// ---- The games ----
const players = new Map(JSON.parse(readFileSync(path.join(COACH_DIR, "players.json"), "utf8")).map((p) => [p.puuid, p]))
const patchOf = (g) => g.version.split(".").slice(0, 2).map(Number)
const newer = (a, b) => b[0] - a[0] || b[1] - a[1]

/** What was where at each full minute, seen from one jungler's side. */
function look(game, me) {
  const read = readFor(game, me.participantId)
  const { frames } = game
  const id = me.participantId
  const team = (p) => game.participants.find((x) => x.participantId === p).teamId
  const teams = Object.fromEntries(game.participants.map((p) => [p.participantId, team(p.participantId)]))
  const mine = (p) => teams[p] === me.teamId
  const all = game.participants.map((p) => p.participantId)
  const [ours, theirs] = [all.filter(mine), all.filter((p) => !mine(p))]
  const foe = game.participants.find((p) => !mine(p.participantId) && p.teamPosition === "JUNGLE").participantId
  const kills = frames.flatMap((f) => f.e).filter((e) => e.type === "CHAMPION_KILL").map((e) => {
    const helpers = e.assistingParticipantIds ?? []
    return { t: e.timestamp / 1000, killer: e.killerId, victim: e.victimId, helpers, spot: [e.position.x, e.position.y], gold: e.bounty + (e.shutdownBounty ?? 0) + (helpers.length ? Math.min(150, e.bounty / 2) : 0) }
  })
  const buildings = frames.flatMap((f) => f.e).filter((e) => e.type === "BUILDING_KILL" && e.teamId !== me.teamId).map((e) => e.timestamp / 1000)
  const at = (p, m) => frames[m].p[p].slice(0, 2)
  const level = (p, m) => frames[m].p[p][2]
  const alive = (p, m) => !kills.some((k) => k.victim === p && k.t <= m * 60 && m * 60 < k.t + RESPAWN[Math.min(17, level(p, Math.floor(k.t / 60)) - 1)])
  const near = (list, m, spot, within = SCREEN) => list.filter((p) => alive(p, m) && dist(at(p, m), spot) < within)
  const laners = (own, lane) => game.participants.filter((p) => LANE_OF[p.teamPosition] === lane && mine(p.participantId) === own).map((p) => p.participantId)
  /** 0 with the wave at our tower to 1 at theirs, read from where both laners stand. Null when either side isn't there. */
  function wave(lane, m) {
    const [us, them] = [true, false].map((own) => laners(own, lane).filter((p) => alive(p, m)).map((p) => onLane(lane, at(p, m))).filter((x) => x.off < 1500 && x.progress > -0.5 && x.progress < 1.5))
    if (!us.length || !them.length) return null
    const mean = (l) => l.reduce((n, x) => n + x.progress, 0) / l.length
    const w = (mean(us) + mean(them)) / 2
    return me.teamId === 200 ? 1 - w : w
  }
  /** Our team's gold lead as it was known by then: at the last full minute, and each kill since. */
  function lead(t) {
    const m = Math.min(read.lead.length - 1, Math.max(0, Math.floor(t / 60)))
    return read.lead[m] + kills.filter((k) => k.t > m * 60 && k.t <= t).reduce((n, k) => n + (mine(k.victim) ? -k.gold : k.gold), 0)
  }
  // The other numbers count camps only. The scoreboard in the game has lane minions in it as well.
  read.scoreboard = Object.fromEntries([10, 14, 20].map((m) => [m, m * 60 <= read.duration && frames[m] ? frames[m].p[id][4] + frames[m].p[id][5] : null]))
  /** Seconds until an objective spawns: 0 while it's up, null when it's gone for good. */
  const until = (kind, t) => untilSpawn(read.objectives, kind, t)
  return {
    read, game, id, foe, ours, theirs, kills, at, level, alive, near, laners, wave, lead, until, up: (kind, t) => until(kind, t) === 0,
    player: players.get(me.puuid).name,
    /** One of the players the owner picked to learn from most. */
    top: Boolean(players.get(me.puuid).focus),
    last: Math.min(frames.length - 1, Math.floor(read.duration / 60)),
    /** From camps alone, 4 for each. */
    cs: (p, m) => frames[m].p[p][4],
    xpLead: (m) => (ours.reduce((n, p) => n + frames[m].p[p][3], 0) - theirs.reduce((n, p) => n + frames[m].p[p][3], 0)) / 1000,
    held: (p, m) => frames[m].p[p][7],
    laneGold: (lane, m) => laners(true, lane).reduce((n, p) => n + frames[m].p[p][6], 0) - laners(false, lane).reduce((n, p) => n + frames[m].p[p][6], 0),
    /** Kills for us minus kills for them in a stretch of time, around a spot if one is given. */
    net: (from, to, spot) => kills.filter((k) => k.t > from && k.t <= to && (!spot || dist(k.spot, spot) < 4000)).reduce((n, k) => n + (mine(k.victim) ? -1 : 1), 0),
    dies: (from, to, p = id) => kills.some((k) => k.victim === p && k.t > from && k.t <= to),
    /** Any objective or building for our side. */
    gets: (from, to) => read.objectives.some((o) => o.ours && o.t > from && o.t <= to) || buildings.some((t) => t > from && t <= to),
    takes: (kind, from, to, own = true) => read.objectives.some((o) => o.kind === kind && o.ours === own && o.t > from && o.t <= to),
    next: (kind, t) => read.objectives.find((o) => o.kind === kind && o.t > t),
  }
}

const sides = []
{
  const games = readdirSync(GAMES_DIR).map((f) => readGame(f.replace(".json.gz", ""))).filter((g) => g.queue === 420)
  // The two newest patches, like study.mjs.
  const patches = [...new Set(games.map((g) => patchOf(g).join(".")))].map((p) => p.split(".").map(Number)).sort(newer).slice(0, 2).map((p) => p.join("."))
  for (const game of games.filter((g) => patches.includes(patchOf(g).join("."))))
    for (const p of game.participants.filter((p) => p.teamPosition === "JUNGLE" && players.has(p.puuid))) {
      try {
        sides.push(look(game, p))
      } catch (error) {
        console.error(`A game was left out: ${error.message}`)
      }
    }
}
const wentWell = grader(sides.map((s) => s.read))
/** The odds of winning at a moment, as grade.mjs learned them, on a scale where 0 is even. */
function odds(s, t) {
  const w = wentWell.weights[[0, 480, 840, 1200, 1560].findLastIndex((x) => t >= x)]
  const taken = (kind, since = 0) => s.read.objectives.filter((o) => o.kind === kind && o.t <= t && o.t > since).reduce((n, o) => n + (o.ours ? 1 : -1), 0)
  return (w[0] * s.lead(t)) / 1000 + w[1] * taken("drake") + w[2] * taken("grubs") + w[3] * taken("baron", t - 180)
}

// ---- What is compared ----
/** Every comparison, by name: the result it's tested on. Times and CS are numbers, everything else is a yes or no. */
const MAIN = {
  "gank-numbers": "lost", "gank-jungler-far": "lost", "gank-wave": "won", "gank-lane-ahead": "won", "gank-level": "won", "gank-camps-down": "well", "gank-bot-for-drake": "drake",
  "kill-jungler-far": "won", "kill-wave": "won", "kill-lane-ahead": "won", "kill-lane-ahead-late": "well", "kill-level": "well", "kill-first-six": "won",
  "invade-jungler-far": "died", "invade-jungler-dead": "died", "invade-mid-pushed": "lost", "invade-side-pushed": "won", "invade-level": "well", "invade-company": "won", "invade-three-jungler-home": "lost", "invade-after-fight": "well",
  "numbers-early": "died", "numbers-late": "died", "numbers-own-jungle": "died", "numbers-behind": "died", "numbers-even": "died", "numbers-before-spawn": "lost", "numbers-any-other-time": "lost", "behind-jungler-far": "lost", "behind-near-enemies": "well",
  "alone-early": "died", "alone-late": "died", "level-up": "well", "unspent": "well",
  "alive-before-drake": "theirs", "alive-baron-up": "theirs", "drake-lanes": "got", "drake-lanes-same-numbers": "got", "drake-after-fight": "got", "drake-jungler-far": "got", "drake-numbers": "got", "drake-shop-before": "ours", "drake-shop-early-or-late": "ours", "drake-walk-in": "win",
  "grubs-jungler-far": "got", "grubs-lanes": "got", "grubs-or-elsewhere": "win", "herald-jungler-far": "got", "herald-after-fight": "got", "baron-enemy-dead": "got", "baron-jungler-dead": "got", "jungler-dead-go": "got", "jungler-dead-stop": "theirs",
  "drake-or-elsewhere": "win", "first-drake-worth": "win", "grubs-worth": "win", "drake-or-grubs": "win", "both-drakes": "win",
  "won-fight-early": "took", "won-fight-late": "took", "won-then-turret": "turret", "won-then-objective": "objective",
  "won-then-camps-early": "well", "won-then-camps-late": "well", "won-then-fight-early": "well", "won-then-fight-late": "well", "won-then-take": "took",
  "camps-ahead": "firstDrake", "first-six": "firstDrake", "first-smite": "firstDrake", "cs-lead-10": "win", "shop-900": "well", "shop-1300": "well",
  "raptors-early-play": "early", "raptors-shop": "seconds", "raptors-died": "died",
  "raptors-full-level4": "seconds", "raptors-full-level6": "seconds", "raptors-full-cs4": "count", "raptors-full-cs6": "count", "raptors-full-cs10": "count",
  "their-side-3": "side", "their-side-4": "side", "their-side-5": "side", "their-route": "side", "start-first-gank": "side", "start-first-kill-mid": "side", "start-side": "side", "start-side-blue": "side", "start-side-red": "side",
  "pace-level4": "seconds", "pace-level6": "seconds", "pace-firstReset": "seconds", "pace-resetGold": "count", "pace-cs10": "count", "pace-cs14": "count", "pace-cs20": "count", "pace-firstDrake": "seconds", "pace-deathsBy14": "count",
}
const NUMBERS = ["seconds", "count"]
const MEASURED = { ...MEASURES, ...Object.fromEntries([10, 14, 20].map((m) => [`cs${m}`, (r) => r.scoreboard[m]])) }
/** What the two focus players could do differently from the rest: once per game, per minute or per chance to do it. */
const HABITS = {
  ...Object.fromEntries(Object.keys(MEASURED).map((k) => [k, ["level4", "smite", "level6", "firstReset", "afterSix", "longestOut", "firstGank", "firstDrake"].includes(k) ? "seconds" : "count"])),
  level14: "count", ganksBy14: "count", takedownsBy14: "count", "camps-early": "count", "camps-late": "count", "won-camps": "count",
  ...Object.fromEntries(["starts-top", "starts-raptors", "their-jungle-early", "their-jungle-late", "in-lane-early", "in-lane-late", "near-enemies-early", "near-enemies-late", "with-more", "with-fewer", "at-drake-early", "at-drake-late", "at-grubs", "at-herald",
    "goes-when-jungler-dead", "lane-jungler-far", "invade-jungler-far", "invade-company", "won-objective-early", "won-objective-late", "won-fight-early", "won-fight-late", "dead-before-drake", "near-drake-spawn", "shop-before-drake"].map((k) => [k, "share"])),
}
const habits = Object.fromEntries(Object.keys(HABITS).map((k) => [k, []]))
const habit = (name, s, value) => {
  if (value !== null && value !== undefined && Number.isFinite(Number(value))) habits[name].push({ game: s.read.id, player: s.player, start: s.read.start, yes: s.top ? 1 : 0, value: Number(value), controls: sameChampion(s) })
}
const moments = Object.fromEntries(Object.keys(MAIN).map((k) => [k, []]))
/** How the game stood at a moment, to compare only moments that were alike. Never from later than the choice itself. */
const state = (s, t) => [odds(s, t), odds(s, t) ** 2, t / 600]
/** Adds a moment. `yes` is which side of the comparison it's on, and null leaves it out. */
function add(name, s, t, yes, results, controls = state(s, t)) {
  if (yes === null) return
  const { well, ...rest } = results
  moments[name].push({ game: s.read.id, player: s.player, top: s.top, start: s.read.start, yes: yes ? 1 : 0, controls, win: s.read.win, ...(!TAKING.test(name) && { well }), ...rest })
}
/** About taking an objective. "Went well" counts drakes, grubs and Baron, so these would partly prove themselves with it. */
const TAKING = /drake|grubs|herald|baron|^jungler-dead|^won-fight|^won-then-(take|turret|objective)|^first-|^camps-ahead/
/** Yes for one state, no for its opposite, and left out in between. */
const either = (yes, no) => (yes ? true : no ? false : null)
const pushed = (w) => w !== null && w > 0.6
const pushedIn = (w) => w !== null && w < 0.4

/** Which champion it was, for comparing champions only with themselves. The rare ones count as one. */
const counts = Object.groupBy(sides, (s) => s.read.champion)
const known = Object.keys(counts).filter((c) => counts[c].length >= 8)
const sameChampion = (s) => known.map((c) => Number(s.read.champion === c))

for (const s of sides) {
  const { read, game, id, foe } = s
  // From the next full minute, where the gold is exact. In between it's spread evenly, so a kill from just before would
  // partly count as something that came after.
  const well = (t) => wentWell(read, Math.ceil(t / 60) * 60)
  const shops = read.resets.filter((x) => !x.died)
  let lane = null
  let invading = null
  for (let m = 3; m <= Math.min(35, s.last - 1); m++) {
    if (!s.alive(id, m)) continue
    const t = m * 60
    const me = s.at(id, m)
    const z = zone(me)
    const foeUp = s.alive(foe, m)
    const foeAway = foeUp ? dist(s.at(foe, m), me) : Infinity
    const [us, them] = [s.near(s.ours, m, me), s.near(s.theirs, m, me)]
    const more = us.length - them.length
    const levels = s.level(id, m) - s.level(foe, m)
    const lead = s.lead(t)
    const wonBefore = s.net(t - 75, t) > 0
    // A fight that just ended right here would be its own result.
    const fresh = !s.kills.some((k) => k.t > t - 30 && k.t <= t && dist(k.spot, me) < 3500)
    const minute = { well: well(t), won: s.net(t, t + 60, me) > 0, lost: s.net(t, t + 60, me) < 0, died: s.dies(t, t + 60) }
    const abroad = z.kind === "jungle" && z.team !== read.team
    const waves = (l) => s.wave(l, m)

    const phase = m < 14 ? "early" : "late"
    if (m < 25) {
      habit(`their-jungle-${phase}`, s, abroad)
      habit(`in-lane-${phase}`, s, z.kind === "lane")
      habit(`near-enemies-${phase}`, s, them.length > 0)
      habit(`camps-${phase}`, s, read.minutes.find((x) => x.m === m)?.camps)
      if (them.length && z.kind !== "base") { habit("with-more", s, more > 0); habit("with-fewer", s, more < 0) }
      if (s.up("drake", t)) habit(`at-drake-${phase}`, s, dist(me, DRAKE) < SCREEN)
      for (const kind of ["grubs", "herald"]) if (s.up(kind, t)) habit(`at-${kind}`, s, dist(me, TOP_PIT) < SCREEN)
    }

    // In a lane with an enemy laner around, whether or not anything came of it.
    if (z.kind === "lane" && m < 20) {
      if (fresh && s.near(s.laners(false, z.lane), m, me).length && !(lane?.at === z.lane && lane.m === m - 1)) {
        const gold = s.laneGold(z.lane, m)
        add("gank-numbers", s, t, more > 0, minute)
        add("gank-jungler-far", s, t, foeAway > FAR, minute)
        add("gank-wave", s, t, either(pushedIn(waves(z.lane)), pushed(waves(z.lane))), minute)
        add("gank-lane-ahead", s, t, either(gold > 300, gold < -300), minute)
        add("gank-level", s, t, levels > 0, minute)
        add("gank-camps-down", s, t, read.minutes.filter((x) => x.m === m - 1 || x.m === m - 2).reduce((n, x) => n + x.camps, 0) >= 4, minute)
        if (t >= 270 && s.until("drake", t) < 60) add("gank-bot-for-drake", s, t, z.lane === "bot", { ...minute, drake: s.takes("drake", t, t + 150) })
      }
      if (lane?.m !== m - 1) habit("lane-jungler-far", s, foeAway > FAR)
      lane = { at: z.lane, m }
    }
    if (abroad && m < 20) {
      if (fresh && invading !== m - 1) {
        add("invade-jungler-far", s, t, foeAway > FAR, minute)
        add("invade-jungler-dead", s, t, !foeUp, minute)
        if (waves("mid") !== null) add("invade-mid-pushed", s, t, pushed(waves("mid")), minute)
        if (waves(z.half) !== null) add("invade-side-pushed", s, t, pushed(waves(z.half)), minute)
        add("invade-level", s, t, levels > 0, minute)
        add("invade-company", s, t, us.length > 1, minute)
        if (foeUp && foeAway <= FAR) add("invade-three-jungler-home", s, t, us.length >= 3, minute)
        add("invade-after-fight", s, t, wonBefore, minute)
      }
      if (invading !== m - 1) { habit("invade-jungler-far", s, foeAway > FAR); habit("invade-company", s, us.length > 1) }
      invading = m
    }
    if (fresh && them.length && z.kind !== "base") {
      add(m < 14 ? "numbers-early" : "numbers-late", s, t, either(more > 0, more < 0), minute)
      if (z.kind === "jungle" && !abroad) add("numbers-own-jungle", s, t, more >= 0, minute)
      if (lead < -1500) {
        add("numbers-behind", s, t, either(more > 0, more < 0), minute)
        add("behind-jungler-far", s, t, foeAway > FAR, minute)
      } else if (lead < 1500) add("numbers-even", s, t, either(more > 0, more < 0), minute)
      add("level-up", s, t, either(levels > 0, levels < 0), minute)
      add("unspent", s, t, s.held(id, m) >= 1500, minute)
      const soon = ["drake", "baron"].map((k) => s.until(k, t)).some((x) => x > 0 && x <= 60)
      if (soon && Math.min(dist(me, DRAKE), dist(me, TOP_PIT)) > SCREEN) add("numbers-before-spawn", s, t, more >= 0, minute)
      if (!soon) add("numbers-any-other-time", s, t, more >= 0, minute)
    }
    if (lead < -1500 && m >= 8 && m <= 25) add("behind-near-enemies", s, t, them.length > 0, minute)
    if (fresh && (z.kind === "lane" || z.kind === "river" || abroad)) add(m < 14 ? "alone-early" : "alone-late", s, t, us.length === 1, minute)

    // Standing at a pit with something in it.
    const pit = (kind, seconds) => ({ ...minute, got: s.takes(kind, t, t + seconds), theirs: s.takes(kind, t, t + seconds, false) })
    if (s.up("drake", t) && m < 25) {
      if (dist(me, DRAKE) < SCREEN) {
        const [mid, bot] = [waves("mid"), waves("bot")]
        const drake = pit("drake", 75)
        const lanes = either((pushed(mid) || pushed(bot)) && !pushedIn(mid) && !pushedIn(bot), (pushedIn(mid) || pushedIn(bot)) && !pushed(mid) && !pushed(bot))
        add("drake-lanes", s, t, lanes, drake)
        // Pushed lanes could just bring more people. This is what they do beyond that.
        add("drake-lanes-same-numbers", s, t, lanes, drake, [...state(s, t), s.near(s.ours, m, DRAKE).length - s.near(s.theirs, m, DRAKE).length])
        add("drake-after-fight", s, t, wonBefore, drake)
        add("drake-jungler-far", s, t, foeAway > FAR, drake)
        add("drake-numbers", s, t, more > 0, drake)
      } else if (foeUp && dist(s.at(foe, m), DRAKE) < SCREEN && dist(me, DRAKE) > 3500) {
        // Whoever died on the way there walked in too. Without them, walking in would look better than it is.
        const then = dist(s.kills.find((k) => k.victim === id && k.t > t && k.t <= t + 60)?.spot ?? s.at(id, m + 1), DRAKE)
        add("drake-walk-in", s, t, either(then < 3000, then > 4500), minute)
      }
    }
    if (s.up("drake", t) && m < 14 && z.kind !== "base") add("drake-or-elsewhere", s, t, dist(me, DRAKE) < SCREEN, {})
    if (s.up("grubs", t)) {
      if (dist(me, TOP_PIT) < SCREEN) {
        add("grubs-jungler-far", s, t, foeAway > FAR, pit("grubs", 60))
        add("grubs-lanes", s, t, pushed(waves("mid")) || pushed(waves("top")) || wonBefore, pit("grubs", 60))
      }
      if (m <= 10 && foeUp && dist(s.at(foe, m), TOP_PIT) > FAR) add("grubs-or-elsewhere", s, t, dist(me, TOP_PIT) < SCREEN, minute)
    }
    const enemyDead = s.theirs.some((p) => !s.alive(p, m))
    if (s.up("herald", t) && dist(me, TOP_PIT) < SCREEN) {
      add("herald-jungler-far", s, t, foeAway > FAR, pit("herald", 75))
      add("herald-after-fight", s, t, wonBefore || enemyDead, pit("herald", 75))
    }
    if (s.up("baron", t)) {
      if (dist(me, TOP_PIT) < SCREEN && us.length >= 3) {
        add("baron-enemy-dead", s, t, enemyDead, pit("baron", 75))
        add("baron-jungler-dead", s, t, !foeUp, pit("baron", 75))
      }
      // Baron in that same minute could have come before the death, so only what they took after it counts.
      if (t + 180 < read.duration && !s.takes("baron", t, t + 60) && !s.takes("baron", t, t + 60, false)) add("alive-baron-up", s, t, !minute.died, { theirs: s.takes("baron", t + 60, t + 180, false) })
    }
    // Their jungler died within the last minute or so, and something is still up.
    const open = ["drake", "grubs", "herald", "baron"].filter((k) => s.up(k, t))
    if (open.length && s.dies(t - 70, t - 5, foe)) {
      const goes = open.some((k) => dist(me, k === "drake" ? DRAKE : TOP_PIT) < 3000)
      const after = { ...minute, got: open.some((k) => s.takes(k, t, t + 180)), theirs: open.some((k) => s.takes(k, t, t + 180, false)) }
      add("jungler-dead-go", s, t, goes, after)
      add("jungler-dead-stop", s, t, goes, after)
      habit("goes-when-jungler-dead", s, goes)
    }
  }

  // Ganks that ended in a kill, with the map read before them. Many more, but the quiet ones are missing.
  for (const f of read.fights.filter((f) => f.lane && f.t < 1200)) {
    const m = Math.floor((f.t - 5) / 60)
    const spot = s.kills.find((k) => Math.round(k.t) === f.t)?.spot
    if (m < 2 || !spot || !s.alive(id, m)) continue
    const result = { well: well(m * 60), won: f.killed.length > f.lost.length, died: f.died }
    const gold = s.laneGold(f.lane, m)
    const foeUp = s.alive(foe, m)
    add("kill-jungler-far", s, m * 60, !foeUp || dist(s.at(foe, m), spot) > FAR, result)
    add("kill-wave", s, m * 60, either(pushedIn(s.wave(f.lane, m)), pushed(s.wave(f.lane, m))), result)
    add("kill-lane-ahead", s, m * 60, either(gold > 300, gold < -300), result)
    if (f.t >= 720) add("kill-lane-ahead-late", s, m * 60, either(gold > 300, gold < -300), result)
    add("kill-level", s, m * 60, s.level(id, m) > s.level(foe, m), result)
    if (foeUp) add("kill-first-six", s, m * 60, s.level(id, m) >= 6 && s.level(foe, m) < 6, result)
  }

  // Around each drake spawn.
  for (const t of [SPAWNS.drake.first, ...read.objectives.filter((o) => o.kind === "drake").map((o) => o.t + SPAWNS.drake.next)].filter((t) => t < 1800 && t + 180 < read.duration)) {
    const drake = s.next("drake", t - 1)
    const result = { ours: Boolean(drake?.ours), theirs: Boolean(drake && !drake.ours && drake.t < t + 120) }
    if (t > SPAWNS.drake.first) add("alive-before-drake", s, t - 60, !s.dies(t - 60, t), result)
    const m = Math.round(t / 60)
    habit("dead-before-drake", s, s.dies(t - 60, t))
    habit("shop-before-drake", s, shops.some((x) => x.t > t - 90 && x.t <= t + 15))
    if (m <= s.last && s.alive(id, m)) habit("near-drake-spawn", s, dist(s.at(id, m), DRAKE) < 3500)
    // Whoever died just before it couldn't have shopped, so they'd make shopping look good.
    if (s.dies(t - 120, t + 1)) continue
    const before = shops.some((x) => x.t > t - 90 && x.t <= t + 15)
    add("drake-shop-before", s, t, before, result, state(s, t - 90))
    add("drake-shop-early-or-late", s, t, either(before, shops.some((x) => x.t > t + 15 && x.t <= t + 90 && !(drake?.t < x.t))), result, state(s, t - 90))
  }

  // Whether a won fight brings an objective or a turret, against the same 100 seconds with no fight before them.
  const open = (t) => t + 130 < read.duration && ["drake", "grubs", "herald", "baron"].some((k) => s.up(k, t))
  const part = (t) => (t < 840 ? "early" : "late")
  for (const f of read.fights.filter((f) => f.killed.length > f.lost.length && !f.died && f.end > 180 && open(f.end + 1)))
    add(`won-fight-${part(f.end)}`, s, f.end, true, { took: f.after.ours.length > 0 }, state(s, f.t - 1))
  for (let m = 4; m < s.last; m++) {
    const t = m * 60
    if (s.alive(id, m) && open(t) && !s.kills.some((k) => k.t > t - 60 && k.t <= t)) add(`won-fight-${part(t)}`, s, t, false, { took: s.gets(t, t + 100) })
  }
  // After a won fight.
  for (const f of read.fights.filter((f) => f.killed.length > f.lost.length && !f.died && f.end > 180 && f.end + 130 < read.duration)) {
    const t = f.end + 1
    const when = part(t)
    // Only a next fight that counts its own deaths is a fair look at taking one.
    const again = read.fights.some((x) => x.t > f.end && x.t < f.end + 75)
    add(`won-then-fight-${when}`, s, t, again, { well: well(t) })
    if (s.dies(f.end, f.end + 100)) continue
    habit(`won-fight-${when}`, s, again)
    habit("won-camps", s, f.after.camps)
    if (["drake", "grubs", "herald", "baron"].some((k) => s.up(k, t))) {
      add("won-then-take", s, t, when === "late", { took: f.after.ours.length > 0 }, [])
      add("won-then-turret", s, t, when === "late", { turret: f.after.ours.includes("turret") }, [])
      add("won-then-objective", s, t, when === "late", { objective: f.after.ours.some((x) => !["turret", "inhibitor"].includes(x)) }, [])
      habit(`won-objective-${when}`, s, f.after.ours.length > 0)
    }
    if (!f.after.ours.length) add(`won-then-camps-${when}`, s, t, f.after.camps >= 2, { well: well(f.end + 100) })
  }
  for (const x of shops.filter((x) => x.t > 170 && x.t < 1200)) {
    add("shop-900", s, x.t, x.held >= 900, { well: well(x.t) })
    add("shop-1300", s, x.t, x.held >= 1300, { well: well(x.t) })
  }

  // Races, and the state of the game at a set time.
  const drake = s.next("drake", 0)
  const { clear } = read
  /** When someone's jungle CS got to a number, between the two minutes around it. A camp is 4. */
  const whenCS = (p, n) => { for (let m = 1; m < s.last; m++) { const [a, b] = [s.cs(p, m), s.cs(p, m + 1)]; if (b >= n) return (m + Math.max(0, (n - a) / (b - a))) * 60 } return null }
  const alone = !sides.some((x) => x !== s && x.read.id === read.id)
  /**
   * What one side or the other had, counted for both, so it doesn't matter whose game it was. A game that's read from both
   * sides already does that. `controls` gets 1 for our side and -1 for theirs.
   */
  const between = (name, t, yes, results, controls) => {
    if (yes === null) return
    add(name, s, t, yes, results(true), controls(1))
    if (alone) add(name, s, t, !yes, { ...results(false), top: false }, controls(-1))
  }
  const winner = (own) => ({ win: read.win === own })
  const firstDrake = (own) => ({ ...winner(own), firstDrake: Boolean(drake && drake.ours === own) })
  const from = (t, xp = 0) => (way) => [way * odds(s, t), odds(s, t) ** 2, t / 600, way * xp]
  const race = (name, a, b, gap) => {
    if (!a || !b || Math.abs(a - b) < gap || (drake && drake.t <= Math.min(a, b))) return
    between(name, Math.min(a, b), a < b, firstDrake, from(Math.min(a, b)))
  }
  race("first-six", clear.level6, clear.foeLevel6, 10)
  race("first-smite", whenCS(id, 44), whenCS(foe, 44), 15)
  // Camps pay gold too, so the jungler's own can't be a control. What the four others were ahead by can, and so can the
  // junglers' kills and deaths: whoever is dead isn't farming.
  const counted = (t, is) => s.kills.filter((k) => k.t <= t && is(k)).length
  const helped = (p) => (k) => k.killer === p || k.helpers.includes(p)
  const besides = (m) => (way) => [
    way * (s.lead(m * 60) - (game.frames[m].p[id][6] - game.frames[m].p[foe][6])) / 1000,
    way * (counted(m * 60, helped(id)) - counted(m * 60, helped(foe))),
    way * (counted(m * 60, (k) => k.victim === id) - counted(m * 60, (k) => k.victim === foe)),
  ]
  const camps = (m) => s.cs(id, m) - s.cs(foe, m)
  if (s.last > 4 && !(drake?.t < 240)) between("camps-ahead", 240, either(camps(4) >= 4, camps(4) <= -4), firstDrake, besides(4))
  if (s.last > 10) between("cs-lead-10", 600, either(camps(10) >= 8, camps(10) <= -8), winner, besides(10))
  // What an objective is worth, from how the game stood just before it fell. Gold from after it would be unfair to grubs,
  // which pay some themselves.
  const before = (t) => { const m = Math.max(0, Math.floor((t - 20) / 60)); return from(m * 60, s.xpLead(m)) }
  const worth = (name, t, yes) => between(name, t, yes, winner, before(t))
  const [one, two] = read.objectives.filter((o) => o.kind === "drake")
  if (one) worth("first-drake-worth", one.t, one.ours)
  if (two?.t < 840 && one.ours === two.ours) worth("both-drakes", one.t, one.ours)
  const grubs = read.objectives.filter((o) => o.kind === "grubs")
  const most = grubs.filter((o) => o.ours).length / grubs.length
  if (grubs.length) worth("grubs-worth", grubs[0].t, either(most > 0.5, most < 0.5))
  // The two side by side, each seen from the side that took it. Once per game.
  if (one && grubs.length && most !== 0.5 && (alone || read.team === 100)) {
    add("drake-or-grubs", s, one.t, true, winner(one.ours), before(one.t)(one.ours ? 1 : -1))
    add("drake-or-grubs", s, grubs[0].t, false, winner(most > 0.5), before(grubs[0].t)(most > 0.5 ? 1 : -1))
  }
  // Two plans start at raptors: an early play, or a full clear for tempo. Only full clears are compared for speed, since
  // whoever shops or ganks first is behind on camps by choice.
  const [raptors, buff] = [/raptors/.test(clear.startAt), /red|blue/.test(clear.startAt)]
  const cleared = whenCS(id, 24)
  if (cleared) {
    const busy = s.kills.some((k) => k.t > 90 && k.t < cleared && (k.victim === id || k.killer === id || k.helpers.includes(id)))
    const ganks = [2, 3].some((m) => m * 60 < cleared && zone(s.at(id, m)).kind === "lane")
    const early = busy || ganks || shops[0]?.t < cleared
    const start = (name, results) => add(name, s, 180, either(raptors, buff), results, sameChampion(s))
    start("raptors-early-play", { early })
    if (shops[0]) start("raptors-shop", { seconds: shops[0].t })
    start("raptors-died", { died: s.dies(120, 360) })
    if (!early) {
      if (clear.level4) start("raptors-full-level4", { seconds: clear.level4 })
      if (clear.level6) start("raptors-full-level6", { seconds: clear.level6 })
      for (const m of [4, 6, 10]) if (m <= s.last) start(`raptors-full-cs${m}`, { count: s.cs(id, m) })
    }
  }

  /** A share of all of them, counted beside the rest. */
  const share = (name, is) => { for (const yes of [true, false]) add(name, s, 60, yes, { side: is === yes }, []) }
  // Where their jungler is after the first camp.
  const began = zone(s.at(foe, 1)).half
  if (began !== "mid") {
    /** On the side they started, or null in the middle or at their base. */
    const home = [3, 4, 5].map((m) => { const { half } = zone(s.at(foe, m)); return half === "mid" ? null : half === began })
    if (home[0] !== null) share("their-side-3", !home[0])
    if (home[1] !== null) share("their-side-4", home[1])
    if (home[2] !== null) share("their-side-5", !home[2])
    if (!home.includes(null)) share("their-route", !home[0] && home[1] && !home[2])
  }
  // Both junglers count here, so a game read from both sides only gives its own.
  for (const p of alone ? [id, foe] : [id]) {
    const { half, kind, team } = zone(s.at(p, 1))
    if (half === "mid") continue
    const first = s.kills.find((k) => k.killer === p || k.helpers.includes(p))
    if (first?.t > 150 && first.t < 270 && kind === "jungle" && team === ((p === id) === (read.team === 100) ? 100 : 200)) {
      const lane = LANE_OF[game.participants.find((x) => x.participantId === first.victim).teamPosition]
      share("start-first-kill-mid", lane === "mid")
      if (lane === "top" || lane === "bot") share("start-first-gank", lane !== half)
    }
    share("start-side", half === "top")
    share(`start-side-${(p === id) === (read.team === 100) ? "blue" : "red"}`, half === "top")
  }
  for (const [k, f] of Object.entries(MEASURED)) {
    const number = f(read)
    habit(k, s, number)
    if (MAIN[`pace-${k}`] && number !== null) add(`pace-${k}`, s, 0, read.win, { [MAIN[`pace-${k}`]]: number }, [])
  }
  const mySide = zone(s.at(id, 1)).half
  if (mySide !== "mid") habit("starts-top", s, mySide === "top")
  if (raptors || buff) habit("starts-raptors", s, raptors)
  if (s.last >= 14) {
    habit("level14", s, s.level(id, 14))
    habit("ganksBy14", s, read.fights.filter((f) => f.lane && f.t < 840).length)
    habit("takedownsBy14", s, s.kills.filter((k) => k.t < 840 && (k.killer === id || k.helpers.includes(id))).length)
  }
}

// ---- How sure ----
/** Solves A x = b, or null when a column says nothing. */
function solve(A, b) {
  const M = A.map((row, i) => [...row, b[i]])
  for (let i = 0; i < M.length; i++) {
    const p = M.reduce((best, row, k) => (k > i && Math.abs(row[i]) > Math.abs(M[best][i]) ? k : best), i)
    ;[M[i], M[p]] = [M[p], M[i]]
    if (Math.abs(M[i][i]) < 1e-9) return null
    for (let k = 0; k < M.length; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= M.length; j++) M[k][j] -= f * M[i][j] }
  }
  return M.map((row, i) => row.at(-1) / row[i])
}
/** How often chance alone gives a t this big, either way (Wallace's approximation, then the normal tail). */
function chance(t, df) {
  if (!(df > 0) || !Number.isFinite(t)) return 1
  const x = (((8 * df + 1) / (8 * df + 3)) * Math.sqrt(df * Math.log(1 + (t * t) / df))) / Math.SQRT2
  const k = 1 / (1 + 0.3275911 * x)
  return k * (0.254829592 + k * (-0.284496736 + k * (1.421413741 + k * (-1.453152027 + k * 1.061405429)))) * Math.exp(-x * x)
}
/** The difference a "yes" makes at the same odds and time, and how likely chance is, leaving out one game (or player) at a time. */
function effect(rows, result, by = "game") {
  // A control that never changes, such as a fixed time, can't be told from the average.
  const use = (rows[0]?.controls ?? []).map((_, i) => i).filter((i) => new Set(rows.map((r) => r.controls[i])).size > 1)
  const k = 2 + use.length
  const empty = () => ({ A: Array.from({ length: k }, () => Array(k).fill(0)), b: Array(k).fill(0), sides: [0, 0] })
  const total = empty()
  const groups = new Map()
  for (const r of rows) {
    if (!groups.has(r[by])) groups.set(r[by], empty())
    const v = [1, r.yes, ...use.map((i) => r.controls[i])]
    for (const g of [total, groups.get(r[by])]) {
      g.sides[r.yes]++
      v.forEach((x, i) => { g.b[i] += x * r[result]; v.forEach((y, j) => (g.A[i][j] += x * y)) })
    }
  }
  const without = (g) => solve(total.A.map((row, i) => row.map((x, j) => x - (g?.A[i][j] ?? 0))), total.b.map((x, i) => x - (g?.b[i] ?? 0)))?.[1] ?? null
  const all = without(null)
  const each = [...groups.values()].map(without).filter((x) => x !== null)
  if (all === null || each.length < 3) return { size: 0, error: 0, df: 0, p: 1 }
  const mean = each.reduce((a, b) => a + b, 0) / each.length
  const error = Math.sqrt(((each.length - 1) / each.length) * each.reduce((n, x) => n + (x - mean) ** 2, 0))
  // Only as sure as the side with fewer games allows.
  const df = Math.min(...[0, 1].map((side) => [...groups.values()].filter((g) => g.sides[side]).length)) - 1
  return { size: all, error, df, p: error ? chance(all / error, df) : 1 }
}

const starts = [...new Map(sides.map((s) => [s.read.id, s.read.start])).values()].sort((a, b) => a - b)
const middle = starts[Math.floor(starts.length / 2)]
const played = Object.entries(Object.groupBy(sides, (s) => s.player)).sort((a, b) => b[1].length - a[1].length)
const average = (l) => l.reduce((n, x) => n + Number(x), 0) / l.length

/** Where junglers go and how fast, against what a choice led to. Judged apart: a sure fact would lower the bar for the rest. */
const isFact = (name) => /^(pace|raptors|their|start|won-then-(take|turret|objective))/.test(name)

/** Marks what passes, given that all of these were tried. */
function passing(list) {
  const line = bar(list.map((x) => x.p), FALSE_ALARMS)
  for (const x of list) x.passes = x.p <= line
}
/** An effect in some of the games, as a share of the whole one: 1 is just as big, below 0 is the other way. */
const partOf = (whole, rows, result, by) => { const e = effect(rows, result, by); return { ...e, share: whole.size ? e.size / whole.size : 0 } }
const inHalves = (whole, rows, result) => [partOf(whole, rows.filter((r) => r.start < middle), result), partOf(whole, rows.filter((r) => r.start >= middle), result)]
const enough = (size, main, usual) => Math.abs(size) / usual >= (NUMBERS.includes(main) ? WORTH.share : WORTH.points)
const fewest = (rows) => Math.min(...[0, 1].map((side) => rows.filter((r) => r.yes === side).length))

const tests = {}
for (const [name, list] of Object.entries(moments)) {
  const main = MAIN[name]
  const rows = list.filter((r) => r[main] !== null && r[main] !== undefined)
  if (fewest(rows) < 12) { tests[name] = { name, main, rows, few: true }; continue }
  const usual = NUMBERS.includes(main) ? Math.abs(average(rows.map((r) => r[main]))) : 1
  const whole = effect(rows, main)
  const graded = rows.filter((r) => typeof r.well === "boolean")
  const group = (top) => {
    const own = rows.filter((r) => r.top === top)
    const e = partOf(whole, own, main)
    return { ...e, fewest: fewest(own), worth: enough(e.size, main, usual), ...(top && { halves: inHalves(e, own, main) }) }
  }
  tests[name] = {
    name, main, rows, ...whole, fewest: fewest(rows), worth: enough(whole.size, main, usual),
    halves: inHalves(whole, rows, main), top: group(true), rest: group(false), acrossPlayers: partOf(whole, rows, main, "player"),
    well: main === "well" || isFact(name) || !graded.length ? null : effect(graded, "well"),
    win: main === "win" || isFact(name) ? null : effect(rows, "win"),
  }
}
const compared = Object.values(tests).filter((x) => !x.few)
for (const facts of [true, false]) {
  const family = compared.filter((x) => isFact(x.name) === facts)
  passing(family)
  passing(family.map((x) => x.top).filter((x) => x.fewest >= ENOUGH.likely))
}

// The two against the rest. They play their own champions, so each champion is only compared with itself.
const regulars = played.filter(([, l]) => l.length >= PLAYER_GAMES && !l[0].top).map(([name]) => name)
for (const [name, rows] of Object.entries(habits)) {
  const whole = effect(rows, "value")
  const mean = (player) => average(rows.filter((r) => r.player === player).map((r) => r.value))
  const rest = average(rows.filter((r) => !r.yes).map((r) => r.value))
  const two = played.filter(([, l]) => l[0].top).map(([player]) => mean(player))
  const way = Math.sign(whole.size)
  tests[`habit-${name}`] = {
    name: `habit-${name}`, main: "value", unit: HABITS[name], habit: true, rows, ...whole, fewest: fewest(rows),
    worth: enough(whole.size, HABITS[name], HABITS[name] === "share" ? 1 : Math.abs(rest)), halves: inHalves(whole, rows, "value"),
    both: two.every((x) => Math.sign(x - rest) === way),
    /** How many of the other regulars each of the two goes further than. */
    further: Math.min(...two.map((x) => regulars.filter((player) => (x - mean(player)) * way > 0).length)) / regulars.length,
  }
}
const compareHabits = Object.values(tests).filter((x) => x.habit)
passing(compareHabits)

/**
 * "strong", "likely", "their style" or "left out", and what stood in the way of better. `way` is the direction the words
 * claim: 1 or -1. `doubt` is written by hand when a closer look disagrees, and keeps a lesson out, as in principles.mjs.
 */
function grade(x, way, doubt) {
  const leaveOut = (...reasons) => ({ grade: "left out", reasons })
  if (doubt) return leaveOut(doubt)
  if (x.few || x.fewest < ENOUGH.likely) return leaveOut(`only ${fewest(x.rows)} moments on one side`)
  const gone = ([early, late]) => Math.min(early.share, late.share) < 0.25 && `gone in the ${early.share < late.share ? "earlier" : "later"} half of the games`
  if (x.habit) {
    const out = [!x.passes && "could be chance, counting everything that was tried", Math.sign(x.size) !== way && "goes the other way", !x.worth && "too small to matter", !x.both && "only one of the two does it", x.further < 0.75 && "many of the others do it as much", gone(x.halves)].filter(Boolean)
    return out.length ? leaveOut(...out) : { grade: "their style", reasons: [] }
  }
  const { top, rest } = x
  if (top.passes && top.worth && Math.sign(top.size) === way && !gone(top.halves) && rest.size / top.size < 0.4 && rest.p > 0.05) return { grade: "their style", reasons: ["doesn't hold for the other Challengers"] }
  const out = [
    !x.passes && "could be chance, counting everything that was tried",
    Math.sign(x.size) !== way && "goes the other way",
    !x.worth && "too small to matter",
    gone(x.halves),
    rest.share < 0.4 && "doesn't hold for the other Challengers, and isn't clear enough for the two studied most",
    top.fewest >= 12 && top.p < 0.05 && Math.sign(top.size) !== way && "goes the other way for the two studied most",
    // Better on its own result, but worse for the game.
    [x.well, x.win].some((e) => e && e.p < 0.05 && Math.sign(e.size) !== goodWay(x.main, way)) && "the game itself went the other way",
  ].filter(Boolean)
  if (out.length) return leaveOut(...out)
  const [early, late] = x.halves
  const short = [
    x.well && x.well.size * goodWay(x.main, way) < 0.02 && "no sign that the game went better for it",
    x.fewest < ENOUGH.strong && `only ${x.fewest} moments on one side`,
    x.p > 0.01 && "not far from what chance could do",
    Math.max(early.p, late.p) > 0.1 && `less clear in the ${early.p > late.p ? "earlier" : "later"} half of the games`,
    rest.p > 0.05 && "less clear for the other Challengers on their own",
    top.fewest >= 12 && top.share < 0.4 && "doesn't show for the two studied most",
    x.acrossPlayers.p > 0.05 && "differs from player to player",
  ].filter(Boolean)
  return { grade: short.length ? "likely" : "strong", reasons: short }
}
/** Dying, losing a fight or losing an objective is bad, so less of it should come with a better game. */
const goodWay = (main, way) => (["died", "lost", "theirs", "seconds"].includes(main) ? -way : way)

// ---- The lessons ----
const clock = (t) => `${Math.floor(Math.round(t) / 60)}:${String(Math.round(t) % 60).padStart(2, "0")}`
/** A rate as a percentage, a time as the middle one, a count as the average. */
function sum(rows, main, unit = main) {
  if (!rows.length) return { shown: "none", of: 0 }
  const list = rows.map((r) => Number(r[main]))
  if (unit === "seconds") { const seconds = quantile(list, 0.5); return { seconds, shown: clock(seconds), of: rows.length } }
  const mean = average(list)
  if (unit === "count") return { average: +mean.toFixed(mean < 100 ? 1 : 0), shown: mean < 100 ? mean.toFixed(1) : Math.round(mean).toLocaleString("en-US"), of: rows.length }
  return { percent: Math.round(100 * mean), shown: `${Math.round(100 * mean)}%`, of: rows.length }
}
const EVEN = "no clear difference"
const NO_MORE = "no more often"
/** What was held equal in a comparison, in words. */
const sameTerms = (x) =>
  x.habit || x.name.startsWith("raptors") ? "on the same champions"
  : /^(camps-ahead|cs-lead)/.test(x.name) ? "with the junglers' kills and the other lanes level"
  : /worth$|^both-drakes|^drake-or-grubs/.test(x.name) ? "from the same gold just before"
  : "at the same gold"
/** One comparison as numbers and as a sentence. `only` keeps it to the two focus players, for what is their style. */
function evidence(name, says, graded, only) {
  const x = tests[name]
  const unit = x.unit ?? x.main
  const pair = (rows, key = x.main, u = unit) => ({ with: sum(rows.filter((r) => r.yes), key, u), without: sum(rows.filter((r) => !r.yes), key, u) })
  const list = only ? x.rows.filter((r) => r.top) : x.rows
  const judged = only || !x.well ? [] : list.filter((r) => typeof r.well === "boolean")
  const wentWell = fewest(judged) >= 12 && { ...pair(judged, "well", "share"), clear: x.well.p < 0.05 }
  const { with: yes, without: no } = pair(list)
  const games = new Set(list.map((r) => r.game)).size
  /** What's left of the difference at the same odds of winning and time, or on the same champions for a habit. */
  const adjusted = +((only ? x.top : x).size * (NUMBERS.includes(unit) ? 1 : 100)).toFixed(1)
  const alike = sameTerms(x)
  // Part of a gap can come from being ahead already. When that's a good part of it, it has to say so.
  const shrinks = yes.percent !== undefined && Math.abs(yes.percent - no.percent) - Math.abs(adjusted) >= 5
  return {
    check: name, grade: graded,
    text: [
      `${says.result}: ${yes.shown} ${says.with} (${yes.of.toLocaleString("en-US")}), ${no.shown} ${says.without} (${no.of.toLocaleString("en-US")}), over ${games} games.`,
      shrinks && `${alike}, the gap is ${Math.round(Math.abs(adjusted))} points.`.replace(/^./, (a) => a.toUpperCase()),
      [EVEN, NO_MORE].includes(graded) && `${isFact(name) && !name.startsWith("raptors") ? "" : `${sameTerms(x)}, `}that is ${graded}.`.replace(/^./, (a) => a.toUpperCase()),
      ![EVEN, NO_MORE].includes(graded) && wentWell && `The next minutes went well ${wentWell.with.shown} against ${wentWell.without.shown} of the time${wentWell.clear ? "" : ", which is no clear difference"}.`,
    ].filter(Boolean).join(" "),
    result: says.result, with: { when: says.with, ...yes }, without: { when: says.without, ...no }, games,
    adjusted,
    ...(!x.habit && { top: pair(x.rows.filter((r) => r.top)), others: pair(x.rows.filter((r) => !r.top)) }),
    ...(wentWell && { wentWell }),
  }
}
const rounded = (e) => ({ size: +e.size.toFixed(3), p: +e.p.toPrecision(2) })

// ---- Pace ----
const PACE = Object.keys(MAIN).filter((k) => k.startsWith("pace-")).map((k) => k.slice(5))
const spread = (list) => Object.fromEntries(PACE.map((k) => { const l = list.map((s) => MEASURED[k](s.read)).filter((x) => x !== null && Number.isFinite(x)); return [k, { of: l.length, low: quantile(l, 0.25), middle: quantile(l, 0.5), high: quantile(l, 0.75) }] }))
const champions = Object.entries(counts).filter(([, l]) => l.length >= CHAMPION_GAMES).sort((a, b) => b[1].length - a[1].length)
const paceOf = (champion) => Object.fromEntries(PACE.map((k) => [k, effect(sides.map((s) => ({ game: s.read.id, yes: s.read.champion === champion ? 1 : 0, value: MEASURED[k](s.read) })).filter((r) => r.value !== null), "value")]))
const paces = Object.fromEntries(champions.map(([name]) => [name, paceOf(name)]))
passing(Object.values(paces).flatMap((p) => Object.values(p)))
const pace = {
  all: spread(sides), wins: spread(sides.filter((s) => s.read.win)), losses: spread(sides.filter((s) => !s.read.win)),
  /** What clearly differed between wins and losses. The rest is no reason to hurry. */
  clear: PACE.filter((k) => tests[`pace-${k}`].passes && tests[`pace-${k}`].worth),
  champions: Object.fromEntries(champions.map(([name, l]) => [name, {
    sides: l.length, players: new Set(l.map((s) => s.player)).size,
    /** When one player has most of them, it says as much about that player as about the champion. */
    onePlayer: +(Math.max(...Object.values(Object.groupBy(l, (s) => s.player)).map((x) => x.length)) / l.length).toFixed(2),
    ...spread(l), differs: PACE.filter((k) => paces[name][k].passes),
  }])),
}
/** Puts numbers in hand-written words, so they stay right as games are added: {wins.cs10}, {drake-lanes.with} or {drake-lanes.top.with}. */
const fill = (text) => text?.replace(/\{([\w.-]+)\}/g, (all, place) => {
  const [name, ...rest] = place.split(".")
  if (pace[name]?.[rest[0]]) { const { middle } = pace[name][rest[0]]; return HABITS[rest[0]] === "seconds" ? clock(middle) : Math.round(middle).toLocaleString("en-US") }
  const x = tests[name]
  if (!x) throw new Error(`lessons-wording.json: nothing is called ${all}`)
  return sum(x.rows.filter((r) => r.yes === (rest.at(-1) === "with" ? 1 : 0) && (rest[0] !== "top" || r.top)), x.main, x.unit).shown
})

const WORDING = path.join(COACH_DIR, "lessons-wording.json")
if (!existsSync(WORDING)) throw new Error("Write .coach/lessons-wording.json first")
const wording = JSON.parse(readFileSync(WORDING, "utf8"))
const book = loadPrinciples()
const sideOf = new Map(sides.map((s) => [`${s.read.id}:${s.read.puuid}`, s.read]))
/** A principle's own record. Claude marked these moments knowing how they ended, so it's kept for reading, not as proof. */
function record(p, followed) {
  const cases = p.cases.filter((c) => mark(c) === followed)
  const good = cases.filter((c) => { const read = sideOf.get(`${c.game}:${c.puuid}`); return (read && wentWell(read, c.t)) ?? c.good })
  return { percent: cases.length ? Math.round((100 * good.length) / cases.length) : null, of: cases.length }
}

/** What a comparison can say: what went better, what usually happens, or what the two do differently. */
const kindOf = (x) => (x.habit ? "habit" : isFact(x.name) ? "fact" : "choice")

const ORDER = ["strong", "likely", "their style"]
/**
 * Ask Camp Notes says a lesson's `say` as it's written, since an agent that has to put numbers in its own words mixes up
 * what they count. How it opens is how sure it is.
 */
const OPENINGS = { "their style": "The top junglers we study most ", likely: "In Challenger games, it looks like ", strong: "In Challenger games, " }
const claimOf = (say) => Object.keys(OPENINGS).find((g) => say.startsWith(OPENINGS[g]))
/** Short enough to be said whole. This is a mistake in the words, so it stops the run. */
function checkForm({ id, rule, say }) {
  const long = (text, most) => text.split(/\s+/).length > most
  const wrong = long(rule, 20) ? "its rule is over 20 words" : long(say, 30) ? "its sentence is over 30 words" : !claimOf(say) ? "its sentence opens in another way"
    : (say.match(/%/g) ?? []).length > 2 && "its sentence has more than two percentages"
  if (wrong) throw new Error(`lessons-wording.json: ${id}: ${wrong}`)
}
/** The grade a lesson keeps once its sentence is held against its numbers. `others` are the other checks it can quote. */
function heldTo(say, check, verdict, others) {
  if (verdict.grade === "left out") return verdict
  if (!say) return { grade: "left out", reasons: ["has no sentence to say yet"] }
  const claim = claimOf(say)
  const quoted = [...say.matchAll(/\{([\w-]+)\.(?:top\.)?with(?:out)?\}/g)].map(([, name]) => name)
  const stray = quoted.find((name) => name !== check && !others.some((o) => o.check === name))
  if (stray) throw new Error(`lessons-wording.json: a sentence quotes "${stray}", which its lesson doesn't test`)
  // A sentence that's surer than its numbers is wrong. One that's less sure is only careful, and then so is the lesson.
  const weak = [{ check, ...verdict }, ...others.filter((o) => quoted.includes(o.check))].find((o) => o.grade === "left out" || ORDER.indexOf(o.grade) > ORDER.indexOf(claim))
  if (weak) return { grade: "left out", reasons: [`its sentence is ${claim}, and ${weak.check} is ${weak.grade} now`, ...verdict.reasons] }
  return claim === verdict.grade ? verdict : { grade: claim, reasons: ["its sentence is no surer than that"] }
}

const lessons = []
const leftOut = []
for (const { check, way, says, also = [], principles = [], doubt, cap, say, ...words } of wording.lessons) {
  const unknown = [check, cap, ...also.map((a) => a.check)].find((c) => c && !tests[c])
  if (unknown) throw new Error(`lessons-wording.json: ${words.id} asks for "${unknown}", which isn't counted here`)
  const x = tests[check]
  // The words can also say there's no clear difference (a `way` of 0), or that something didn't happen more often ("no
  // more"). Once that's no longer so, they're wrong.
  const broken = also.find((a) => tests[a.check].passes && tests[a.check].worth && (a.way === 0 || (a.way === "no more" && tests[a.check].size > 0)))
  let verdict = grade(x, way, doubt ?? (broken && `the words say ${broken.check} makes no difference, and now it does`))
  // `cap` is a stricter or a second look at the same thing. A lesson is never surer than that.
  const capped = cap && grade(tests[cap], way)
  if (verdict.grade === "strong" && capped && capped.grade !== "strong") verdict = { grade: "likely", reasons: [`${cap}: ${capped.reasons.join("; ")}`] }
  const more = also.map((a) => ({ ...a, grade: a.way === 0 ? EVEN : a.way === "no more" ? NO_MORE : grade(tests[a.check], a.way).grade }))
  verdict = heldTo(say, check, verdict, more)
  const told = { ...words, rule: fill(words.rule), ...(say && { say: fill(say) }) }
  if (say) checkForm(told)
  const lesson = {
    ...told, why: fill(words.why), unless: fill(words.unless), kind: kindOf(x), ...verdict,
    // A second number that stopped holding goes, without taking the lesson with it.
    evidence: [{ check, says, grade: verdict.grade }, ...more.filter((a) => a.grade !== "left out")].map((a) => evidence(a.check, a.says, a.grade, a.grade === "their style" && !tests[a.check].habit)),
    ...(principles.length && { principles: book.principles.filter((p) => principles.includes(p.id)).map((p) => ({ id: p.id, followed: record(p, true), notFollowed: record(p, false), games: new Set(p.cases.map((c) => c.game)).size })) }),
    ...(!x.few && { checks: { p: +x.p.toPrecision(2), earlier: rounded(x.halves[0]), later: rounded(x.halves[1]), ...(x.habit ? { furtherThan: +x.further.toFixed(2) } : { top: rounded(x.top), others: rounded(x.rest), acrossPlayers: rounded(x.acrossPlayers) }) } }),
  }
  ;(lesson.grade === "left out" ? leftOut : lessons).push(lesson)
}
lessons.sort((a, b) => ORDER.indexOf(a.grade) - ORDER.indexOf(b.grade))

const games = new Set(sides.map((s) => s.read.id)).size
const mentioned = new Set(wording.lessons.flatMap((l) => l.principles ?? []))
const output = {
  updated: new Date().toISOString(), patches: [...new Set(sides.map((s) => patchOf(s.read).join(".")))], games, sides: sides.length, players: played.length,
  tried: compared.length + compareHabits.length, passed: [...compared, ...compareHabits].filter((x) => x.passes).length,
  lessons, leftOut,
  /** Trusted principles nobody has put to this test yet: they need a check here and words in lessons-wording.json. */
  notTested: trusted(book).filter((p) => !mentioned.has(p.id)).map((p) => p.id),
  pace,
}
const file = path.join(COACH_DIR, "lessons.json")
// Written beside it and swapped in, so a crash can't leave half a file.
writeFileSync(`${file}.new`, JSON.stringify(output, null, 1))
renameSync(`${file}.new`, file)

console.log(`${games} games, ${sides.length} sides by ${played.length} junglers. ${output.tried} comparisons, ${output.passed} unlikely to be chance.`)
for (const l of [...lessons, ...leftOut]) {
  console.log(`\n${l.grade.toUpperCase()} ${l.id}${l.reasons.length ? ` (${l.reasons.join("; ")})` : ""}\n  ${l.rule}${l.say ? `\n  "${l.say}"` : ""}`)
  for (const e of l.evidence) console.log(`  ${e.text}${e.top ? ` The two: ${e.top.with.shown} of ${e.top.with.of} against ${e.top.without.shown} of ${e.top.without.of}.` : ""}`)
}
if (output.notTested.length) console.log(`\nTrusted principles without a test here: ${output.notTested.join(", ")}`)
