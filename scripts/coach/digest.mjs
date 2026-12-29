// A game as a short written account: what each side's comp wants, then every jungle decision with the map around it.
// This is what Claude reads to work out why plays were made, so it says how each fact is known and what isn't.
// Run with: node scripts/coach/digest.mjs NA1_123 [player name or champion]   or   --player NattyNatt --games 20
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { COACH_DIR, readGame } from "./riot.mjs"
import { readFor } from "./read.mjs"
import { reasons } from "./reasons.mjs"

const CHAMPIONS = path.join(import.meta.dirname, "champions.json")
export const knowledge = existsSync(CHAMPIONS) ? JSON.parse(readFileSync(CHAMPIONS, "utf8")) : { champions: {}, lanes: [] }
export const champion = (id) => knowledge.champions[id === "FiddleSticks" ? "Fiddlesticks" : id]
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`

const WAVE = { ours: "wave on our side", middle: "wave even", theirs: "wave pushed to them", empty: "nobody or one side in lane" }
const lanes = (c) =>
  ["top", "mid", "bot"].map((l) => { const x = c.lanes[l]; return `${l}: ${WAVE[x.state]}, ${x.gold >= 0 ? "+" : ""}${x.gold}g` }).join("; ")
const state = (c) =>
  `[map at ${clock(c.lanes.mid.at)}] ${lanes(c)} | their jungler: ${c.foe.at}, lvl ${c.foe.level}, ${c.foe.cs} CS | me lvl ${c.me.level}, ${c.me.cs} CS, ${c.me.held}g unspent | team gold ${c.gold >= 0 ? "+" : ""}${c.gold}` +
  (c.dead.ours.length ? ` | our dead: ${c.dead.ours.join(", ")}` : "") + (c.dead.theirs.length ? ` | their dead: ${c.dead.theirs.join(", ")}` : "") +
  (Object.keys(c.next).length ? ` | ${Object.entries(c.next).map(([k, s]) => (s === 0 ? `${k} up` : `${k} in ${Math.round(s)}s`)).join(", ")}` : "")
/** Who died when, in order, and which kills were partly mine. */
const deaths = (f) => f.order.map((k) => `${clock(k.t)} ${k.ours ? (k.who === "ME" ? "I DIED" : `we lost ${k.who}`) : `${k.who} killed${k.helped ? " (by me or with my help)" : " (by teammates, not me)"}`}`).join(", ")
const then = (a) => [...a.got.map((x) => `we took ${x.what} at ${clock(x.t)}`), ...a.theirs.map((x) => `they took ${x}`), a.plates && `${a.plates} plates`, a.camps && `${a.camps} camps`].filter(Boolean).join(", ") || "nothing"

/** Where both junglers were at each minute up to 14:00. Clears and pathing hardly show in the log without it. */
const path14 = (r) =>
  r.minutes.filter((m) => m.m < 14).map((m) => `${clock(m.m * 60 + 60)} me ${m.at} (${Math.round(m.camps)} ${Math.round(m.camps) === 1 ? "camp" : "camps"} that minute), them ${m.foeAt}`).join(" > ")

/** `minutes` adds where both junglers were each minute. `since` leaves out rows from before it. */
export function digest(r, { minutes = false, since = 0 } = {}) {
  const c = r.clear
  const why = (kind, play) => reasons(kind, play, r).map((x) => x.text).join("; ")
  const lines = [
    `# ${r.id}: ${r.champion} vs ${r.foe} jungle, ${r.win === null ? `still being played at ${clock(r.duration)}` : `${r.win ? "WON" : "LOST"} in ${clock(r.duration)}`}, ${r.kda.join("/")}, ${r.team === 100 ? "blue" : "red"} side`,
    `Ours: ${Object.entries(r.comps.ours).map(([k, v]) => `${v} (${k.toLowerCase()})`).join(", ")}`,
    `Theirs: ${Object.entries(r.comps.theirs).map(([k, v]) => `${v} (${k.toLowerCase()})`).join(", ")}`,
    `Clear: at each minute from 1:00: ${c.route.join(" > ")}. Level 4 at ${c.level4 ? clock(c.level4) : "?"}, level 6 at ${c.level6 ? clock(c.level6) : "?"} (theirs ${c.foeLevel6 ? clock(c.foeLevel6) : "?"}). Jungle CS 3:30 ${c.cs[210] ?? "?"}, 5:30 ${c.cs[330] ?? "?"} (theirs ${c.foeCs[330] ?? "?"}), 10:00 ${c.cs[600] ?? "?"} (theirs ${c.foeCs[600] ?? "?"}), 14:00 ${c.cs[840] ?? "?"} (theirs ${c.foeCs[840] ?? "?"}).`,
    ...(minutes ? [`Minute by minute: ${path14(r)}`] : []),
  ]
  const rows = [
    ...r.resets.map((x) => [x.t, `RESET with ${x.held}g after ${clock(x.since)} out and ${x.camps} camps${x.died ? " (after dying)" : ""}${Object.keys(x.next).length ? `; ${Object.keys(x.next).join(", ")} up or about to spawn` : ""}`]),
    ...r.fights.map((f) => [f.t, `${f.type.toUpperCase()} at ${f.where}: ${deaths(f)}. ${f.us}v${f.them} counting everyone who joined at any point. ${state(f.context)}. Likely reasons: ${why("gank", f) || "none visible"}. Next 100s: ${then(f.after)}`]),
    ...r.objectives.map((o) => [o.t, `${o.kind.toUpperCase()}${o.sub ? ` (${o.sub.toLowerCase().replace("_", " ")})` : ""} ${o.ours ? "ours" : "THEIRS"}${o.me ? "" : ", without me"}. ${state(o.context)}. Around it: ${why("objective", o) || "nothing special"}`]),
    ...r.invades.map((v) => [v.t, `IN THEIR JUNGLE (${v.at}), about ${v.camps} camps that minute${v.died ? ", DIED there" : ""}. ${state(v.context)}. Around it: ${why("invade", v) || "nothing special"}`]),
    ...r.missed.map((m) => [m.t, `(fight without me at ${m.where}: ${deaths(m)}; I was at ${m.me}, taking ${m.camps} camps)`]),
    ...r.minutes.filter((m) => m.quiet).map((m) => [m.m * 60, `(quiet minute: no camp, fight, objective or shop; at ${m.at})`]),
    ...(r.now ? [[r.duration, `NOW: I'm at ${r.now.me.at}. ${state(r.now)}`]] : []),
  ].filter(([t]) => t >= since).sort((a, b) => a[0] - b[0])
  return [...lines, ...rows.map(([t, text]) => `${clock(t)} ${text}`)].join("\n")
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2)
  const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
  if (flag("--player")) {
    const player = JSON.parse(readFileSync(path.join(COACH_DIR, "players.json"), "utf8")).find((p) => p.name === flag("--player"))
    for (const id of player.games.slice(Number(flag("--skip")) || 0).slice(0, Number(flag("--games")) || 20)) {
      const g = readGame(id)
      console.log(digest(readFor(g, g.participants.find((p) => p.puuid === player.puuid).participantId)), "\n")
    }
  } else {
    const g = readGame(args[0])
    const who = g.participants.find((p) => p.teamPosition === "JUNGLE" && (!args[1] || p.championName === args[1]))
    console.log(digest(readFor(g, who.participantId)))
  }
}
