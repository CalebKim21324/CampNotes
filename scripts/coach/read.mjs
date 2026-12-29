// Reads one game from a jungler's side: the clear, resets, fights, objectives and invades, each with the state of the map
// around it (waves, who is ahead, who is dead, what spawns next) and what came of it. No judgement here: study.mjs learns
// what's normal from many of these, and review.mjs compares one game to it.
//
// Riot gives positions, levels, gold and CS once a minute, and exact times for kills, objectives, purchases and level-ups.
// So a wave or an enemy's position is only known to the nearest minute, and `at` on each says which. Flash and other
// summoner spells aren't in the data at all.
import { dist, onLane, place, zone } from "./map.mjs"

const LANE_OF = { TOP: "top", MIDDLE: "mid", BOTTOM: "bot", UTILITY: "bot" }
/** First spawn and time until the next one, in seconds. Checked against the earliest kills in the studied games. */
export const SPAWNS = { drake: { first: 300, next: 300 }, grubs: { first: 480 }, herald: { first: 900 }, baron: { first: 1200, next: 360 } }
/** Map units: about one screen. */
const SCREEN = 2500
const RESPAWN = [10, 10, 12, 12, 14, 16, 20, 25, 28, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5]
const KIND = { DRAGON: "drake", HORDE: "grubs", RIFTHERALD: "herald", BARON_NASHOR: "baron" }

/** Is it up, or how long until it spawns? Null once it's gone for good. `objectives` are the ones taken in the game. */
export function untilSpawn(objectives, kind, t) {
  const { first, next } = SPAWNS[kind]
  const taken = objectives.filter((o) => o.kind === kind && o.t <= t)
  const last = taken.at(-1)
  if (kind === "grubs") return t > SPAWNS.herald.first - 15 || taken.length >= 3 ? null : Math.max(0, first - t)
  if (kind === "herald") return last || t > SPAWNS.baron.first - 15 ? null : Math.max(0, first - t)
  return Math.max(0, (last && next ? last.t + next : first) - t)
}

/** The game as it stood at `stop` seconds, with nothing that came later and no final score. */
function cut(game, stop) {
  const kept = game.frames.filter((f) => f.t <= stop * 1000)
  // A minute's events are saved with the frame that ends it, so the last few seconds are in the next one.
  const events = [...kept, game.frames[kept.length]].flatMap((f) => f?.e ?? []).filter((e) => e.timestamp <= stop * 1000)
  const last = kept.at(-1)
  const frames = [...kept.slice(0, -1), { ...last, e: events.filter((e) => e.timestamp > (kept.at(-2)?.t ?? -1)) }]
  const kills = events.filter((e) => e.type === "CHAMPION_KILL")
  const score = (id) => ({ win: null, kills: kills.filter((k) => k.killerId === id).length, deaths: kills.filter((k) => k.victimId === id).length, assists: kills.filter((k) => k.assistingParticipantIds?.includes(id)).length })
  return { ...game, duration: stop, end: null, teams: null, frames, participants: game.participants.map((p) => ({ ...p, ...score(p.participantId) })) }
}

/**
 * Champion names as Riot's match data spells them. With `stop`, the game is read as if it had only been played up to that
 * second, and `now` is the state of the map there.
 */
export function readFor(whole, id, stop = null) {
  const game = stop === null ? whole : cut(whole, stop)
  const me = game.participants.find((p) => p.participantId === id)
  const team = me.teamId
  const by = Object.fromEntries(game.participants.map((p) => [p.participantId, p]))
  const mine = (pid) => by[pid]?.teamId === team
  const foe = game.participants.find((p) => p.teamId !== team && p.teamPosition === "JUNGLE")
  const frames = game.frames
  const events = frames.flatMap((f) => f.e).map((e) => ({ ...e, t: e.timestamp / 1000 }))
  const kills = events.filter((e) => e.type === "CHAMPION_KILL")
  const end = game.duration

  const F = { x: 0, y: 1, level: 2, xp: 3, jungle: 4, lane: 5, gold: 6, held: 7 }
  /** The closest minute, or the one before when the closest comes later than `latest`: a fight's outcome must not leak into its cause. */
  const frameAt = (t, latest = Infinity) => {
    const m = Math.round(t / 60)
    return frames[Math.max(0, Math.min(frames.length - 1, m * 60 > latest ? m - 1 : m))]
  }
  /** A participant's number at any time, between the two minutes around it. */
  const value = (pid, key, t) => {
    const i = Math.max(0, Math.min(frames.length - 1, Math.floor(t / 60)))
    const a = frames[i].p[pid]
    const b = frames[Math.min(frames.length - 1, i + 1)].p[pid]
    if (!a || !b) return null
    const k = Math.min(1, Math.max(0, (t - frames[i].t / 1000) / 60))
    return a[F[key]] + (b[F[key]] - a[F[key]]) * k
  }
  const position = (pid, t, latest) => frameAt(t, latest).p[pid]?.slice(0, 2)
  const levelAt = (pid, t) => 1 + events.filter((e) => e.type === "LEVEL_UP" && e.participantId === pid && e.t <= t).length
  const deadAt = (pid, t) => kills.some((k) => k.victimId === pid && k.t <= t && t < k.t + RESPAWN[Math.min(17, levelAt(pid, k.t) - 1)])

  // ---- The state of the map ----
  /**
   * A lane at the nearest minute. `wave` runs from 0 (at our outer turret) to 1 (at theirs), read from where the laners
   * stand, since waves themselves aren't in the data. Null when either side has nobody in lane.
   */
  function laneState(lane, t, latest) {
    const at = frameAt(t, latest).t / 1000
    const here = (own) =>
      game.participants
        .filter((p) => LANE_OF[p.teamPosition] === lane && mine(p.participantId) === own && !deadAt(p.participantId, at))
        .map((p) => ({ p, spot: onLane(lane, position(p.participantId, at, latest)) }))
        .filter(({ spot }) => spot.off < 1500 && spot.progress > -0.5 && spot.progress < 1.5)
    const [us, them] = [here(true), here(false)]
    const mean = (list) => list.reduce((n, x) => n + x.spot.progress, 0) / list.length
    let wave = us.length && them.length ? (mean(us) + mean(them)) / 2 : null
    if (wave !== null && team === 200) wave = 1 - wave
    const carry = (own) => game.participants.find((p) => p.teamPosition === { top: "TOP", mid: "MIDDLE", bot: "BOTTOM" }[lane] && mine(p.participantId) === own)
    const [a, b] = [carry(true), carry(false)]
    const pair = (own) => game.participants.filter((p) => LANE_OF[p.teamPosition] === lane && mine(p.participantId) === own)
    const sum = (own, key) => pair(own).reduce((n, p) => n + (value(p.participantId, key, t) ?? 0), 0)
    return {
      lane, at,
      ours: pair(true).map((p) => p.championName), theirs: pair(false).map((p) => p.championName),
      wave: wave === null ? null : +wave.toFixed(2),
      state: wave === null ? "empty" : wave < 0.4 ? "ours" : wave > 0.6 ? "theirs" : "middle",
      usThere: us.length, themThere: them.length,
      gold: Math.round(sum(true, "gold") - sum(false, "gold")),
      levels: a && b ? levelAt(a.participantId, t) - levelAt(b.participantId, t) : 0,
    }
  }

  const objectives = events
    .filter((e) => e.type === "ELITE_MONSTER_KILL" && KIND[e.monsterType])
    .map((e) => ({ t: e.t, kind: KIND[e.monsterType], sub: e.monsterSubType, ours: e.killerTeamId === team, me: e.killerId === id || !!e.assistingParticipantIds?.includes(id) }))
  const spawn = (kind, t) => untilSpawn(objectives, kind, t)

  function context(t, latest = t + 8) {
    const spot = position(foe.participantId, t, latest)
    const lanes = Object.fromEntries(["top", "mid", "bot"].map((lane) => [lane, laneState(lane, t, latest)]))
    const dead = (own) => game.participants.filter((p) => mine(p.participantId) === own && deadAt(p.participantId, t - 0.5)).map((p) => p.championName)
    const total = (own) => game.participants.filter((p) => mine(p.participantId) === own).reduce((n, p) => n + (value(p.participantId, "gold", t) ?? 0), 0)
    return {
      lanes,
      me: { level: levelAt(id, t), cs: Math.round(value(id, "jungle", t)), held: Math.round(value(id, "held", t)), at: place(position(id, t, latest), team) },
      foe: { level: levelAt(foe.participantId, t), cs: Math.round(value(foe.participantId, "jungle", t)), at: deadAt(foe.participantId, t - 0.5) ? "dead" : place(spot, team), half: zone(spot).half },
      gold: Math.round(total(true) - total(false)),
      dead: { ours: dead(true), theirs: dead(false) },
      next: Object.fromEntries(Object.keys(SPAWNS).map((k) => [k, spawn(k, t)]).filter(([, s]) => s !== null && s <= 90)),
    }
  }

  /** What our side got in the seconds after, and what theirs did. */
  function after(t, seconds = 100) {
    const within = (e) => e.t > t && e.t <= t + seconds
    const camps = (value(id, "jungle", Math.min(end, t + seconds)) ?? 0) - (value(id, "jungle", t) ?? 0)
    const list = (ours) => [
      ...objectives.filter((o) => within(o) && o.ours === ours).map((o) => o.kind),
      ...events.filter((e) => e.type === "BUILDING_KILL" && within(e) && (e.teamId !== team) === ours).map((e) => (e.buildingType === "TOWER_BUILDING" ? "turret" : "inhibitor")),
    ]
    const plates = events.filter((e) => e.type === "TURRET_PLATE_DESTROYED" && within(e) && e.teamId !== team).length
    // Each with its time and lane: a turret 50 seconds and one shop later isn't what the play bought.
    const got = [
      ...objectives.filter((o) => within(o) && o.ours).map((o) => ({ t: o.t, what: o.kind })),
      ...events.filter((e) => e.type === "BUILDING_KILL" && within(e) && e.teamId !== team).map((e) => ({ t: e.t, what: `${e.laneType.split("_")[0].toLowerCase()} ${e.buildingType === "TOWER_BUILDING" ? "turret" : "inhibitor"}` })),
    ].sort((x, y) => x.t - y.t)
    return { ours: [...new Set(list(true))], theirs: [...new Set(list(false))], got, plates, camps: Math.max(0, Math.round(camps / 4)) }
  }

  // ---- The clear ----
  const cs = (t) => (t > end ? null : +value(id, "jungle", t).toFixed(1))
  const levelTime = (pid, level) => events.find((e) => e.type === "LEVEL_UP" && e.participantId === pid && e.level === level)?.t ?? null
  const start = position(id, 60) && zone(position(id, 60))
  const clear = {
    startHalf: start?.half ?? null,
    startAt: place(position(id, 60), team),
    route: [1, 2, 3, 4, 5].filter((m) => frames[m]).map((m) => place(position(id, m * 60), team)),
    level3: levelTime(id, 3), level4: levelTime(id, 4), level6: levelTime(id, 6),
    foeLevel6: levelTime(foe.participantId, 6),
    cs: Object.fromEntries([180, 210, 330, 480, 600, 840, 1200].map((t) => [t, cs(t)])),
    foeCs: Object.fromEntries([210, 330, 600, 840].map((t) => [t, t > end ? null : +value(foe.participantId, "jungle", t).toFixed(1)])),
    /** When 44 jungle CS was reached: 1,000 Smite, by the site's own rule. */
    smite: (() => {
      for (let t = 180; t < end; t += 5) if (value(id, "jungle", t) >= 44) return t
      return null
    })(),
  }

  // ---- Resets ----
  const resets = []
  for (const e of events.filter((e) => e.type === "ITEM_PURCHASED" && e.participantId === id && e.t > 60)) {
    const last = resets.at(-1)
    if (last && e.t - last.end < 40) Object.assign(last, { end: e.t, items: [...last.items, e.itemId] })
    else resets.push({ t: e.t, end: e.t, items: [e.itemId] })
  }
  resets.forEach((r, i) => {
    const from = resets[i - 1]?.end ?? 0
    // Gold on hand, from the last minute before the shop plus what came in since.
    const m = Math.floor(r.t / 60)
    const f = frames[Math.min(m, frames.length - 1)].p[id]
    r.held = Math.round(f[F.held] + ((value(id, "gold", r.t) ?? 0) - f[F.gold]))
    r.since = Math.round(r.t - from)
    r.camps = Math.round((value(id, "jungle", r.t) - value(id, "jungle", from)) / 4)
    r.died = kills.some((k) => k.victimId === id && k.t > r.t - 65 && k.t < r.t)
    r.next = Object.fromEntries(["drake", "grubs", "herald", "baron"].map((k) => [k, spawn(k, r.t)]).filter(([, s]) => s !== null && s < 60))
  })

  // ---- Fights this jungler was in ----
  /** Living teammates within a screen of a death, at the closest minute. Someone who fought along and got away isn't in the kill itself. */
  const teammatesNear = (k) =>
    game.participants.filter((p) => p.teamId === team && p.participantId !== id && !deadAt(p.participantId, k.t) && dist(position(p.participantId, k.t) ?? [Infinity, Infinity], [k.position.x, k.position.y]) < SCREEN).length
  const fights = []
  for (const k of kills) {
    const involved = k.killerId === id || k.victimId === id || k.assistingParticipantIds?.includes(id)
    const spot = [k.position.x, k.position.y]
    const last = fights.at(-1)
    if (last && k.t - last.end < 18 && dist(spot, last.spot) < 3200) {
      last.kills.push(k)
      last.end = k.t
      last.involved ||= involved
    } else fights.push({ t: k.t, end: k.t, spot, kills: [k], involved })
  }
  const describe = (f) => {
    const z = zone(f.spot)
    const died = f.kills.some((k) => k.victimId === id)
    const victims = f.kills.filter((k) => !mine(k.victimId)).map((k) => by[k.victimId])
    const lost = f.kills.filter((k) => mine(k.victimId)).map((k) => by[k.victimId])
    const people = new Set(f.kills.flatMap((k) => [k.killerId, k.victimId, ...(k.assistingParticipantIds ?? [])]).filter(Boolean))
    const foeIn = people.has(foe.participantId)
    const count = (own) => [...people].filter((p) => mine(p) === own).length
    const lane = z.kind === "lane" ? z.lane : null
    const progress = lane ? onLane(lane, f.spot).progress : null
    const depth = progress === null ? null : team === 100 ? progress : 1 - progress
    const type =
      count(true) + count(false) >= 7 ? "teamfight"
      : lane && f.t < 1200 ? (foeIn ? "2v2 or 3v3 in lane" : depth > 0.93 ? "dive" : "gank")
      : z.kind === "jungle" ? (z.team === team ? "fight in our jungle" : "fight in their jungle")
      : z.kind === "pit" || z.kind === "river" ? "river fight" : "fight"
    return {
      t: Math.round(f.t), end: Math.round(f.end), type, lane, half: z.half, where: place(f.spot, team), foeIn, died,
      killed: victims.map((p) => p.championName), lost: lost.map((p) => p.championName), us: count(true), them: count(false),
      // Every death at its own time: a fight can last half a minute, and `t` is only when the first one fell.
      order: f.kills.map((k) => ({ t: Math.floor(k.t), who: k.victimId === id ? "ME" : by[k.victimId].championName, ours: mine(k.victimId), helped: k.killerId === id || Boolean(k.assistingParticipantIds?.includes(id)), ...(k.victimId === id && { near: teammatesNear(k) }) })),
      // The state of the map as they walked in, not after the kills.
      context: context(Math.max(0, f.t - 20)), after: after(f.end), swing: Math.round(value(id, "gold", Math.min(end, f.end + 60)) - value(id, "gold", f.t)),
    }
  }
  const involvedFights = fights.filter((f) => f.involved).map(describe)
  const missed = fights.filter((f) => !f.involved && f.kills.length >= 2 && f.t < 1500).map((f) => {
    const d = describe(f)
    return { t: d.t, where: d.where, killed: d.killed, lost: d.lost, order: d.order, me: place(position(id, f.t), team), camps: Math.max(0, Math.round((value(id, "jungle", Math.min(end, f.t + 40)) - value(id, "jungle", Math.max(0, f.t - 40))) / 4)) }
  })

  // ---- Each minute, for tempo ----
  const minutes = []
  for (let m = 1; m < frames.length - 1 && m * 60 + 60 <= end; m++) {
    const [a, b] = [m * 60, m * 60 + 60]
    const spot = position(id, b)
    const z = zone(spot)
    const camps = (frames[m + 1].p[id][F.jungle] - frames[m].p[id][F.jungle]) / 4
    const busy = involvedFights.some((f) => f.end >= a - 5 && f.t <= b + 5) || objectives.some((o) => o.me && o.t >= a && o.t <= b + 10)
    const shopping = resets.some((r) => r.t >= a - 20 && r.t <= b + 15) || deadAt(id, a) || deadAt(id, b)
    const pushed = frames[m + 1].p[id][F.lane] - frames[m].p[id][F.lane]
    minutes.push({
      m, camps: +camps.toFixed(1), at: place(spot, team), half: z.half,
      foeAt: deadAt(foe.participantId, b) ? "dead" : place(position(foe.participantId, b), team),
      invading: z.kind === "jungle" && z.team !== team,
      quiet: camps < 1 && pushed < 4 && !busy && !shopping,
    })
  }
  const invades = minutes.filter((x) => x.invading && x.m < 20).map((x) => {
    const t = x.m * 60 + 60
    return { t, at: x.at, half: x.half, camps: x.camps, context: context(t), after: after(t), died: kills.some((k) => k.victimId === id && k.t > t - 20 && k.t < t + 45) }
  })

  return {
    id: game.id, version: game.version, start: game.start, duration: end, win: me.win, team, puuid: me.puuid,
    champion: me.championName, foe: foe.championName, kda: [me.kills, me.deaths, me.assists],
    comps: { ours: comp(game, team), theirs: comp(game, team === 100 ? 200 : 100) },
    clear, resets, fights: involvedFights, missed, minutes, invades,
    ...(stop !== null && { now: context(stop, stop) }),
    objectives: objectives.map((o) => ({ ...o, t: Math.round(o.t), context: context(Math.max(0, o.t - 15)) })),
    curve: frames.map((f, i) => ({ m: i, level: f.p[id][F.level], cs: f.p[id][F.jungle], gold: f.p[id][F.gold], held: f.p[id][F.held], foeCs: f.p[foe.participantId][F.jungle], foeGold: f.p[foe.participantId][F.gold], foeLevel: f.p[foe.participantId][F.level] })),
    /** Our team's gold lead at each minute. */
    lead: frames.map((f) => game.participants.reduce((n, p) => n + (mine(p.participantId) ? 1 : -1) * (f.p[p.participantId]?.[F.gold] ?? 0), 0)),
    lanes: frames.slice(3, 15).flatMap((f) => ["top", "mid", "bot"].map((lane) => laneState(lane, f.t / 1000))),
    kills: kills.map((k) => ({ t: Math.round(k.t), killer: by[k.killerId]?.championName ?? null, victim: by[k.victimId].championName, ours: !mine(k.victimId), helpers: (k.assistingParticipantIds ?? []).map((p) => by[p].championName), where: place([k.position.x, k.position.y], team) })),
  }
}

const comp = (game, team) =>
  Object.fromEntries(["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"].map((r) => [r, game.participants.find((p) => p.teamId === team && p.teamPosition === r)?.championName ?? null]))
