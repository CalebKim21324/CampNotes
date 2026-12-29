// Judges whether a principle was followed without knowing how it ended. When Claude reads a whole game, it knows, and that
// can color what it calls "followed". So for the principles that matter most, each moment is looked at a second time, with
// the log cut off at the decision and only what the player did next, never how it went.
import { ask } from "./ask.mjs"
import { clock, digest } from "./digest.mjs"
import { readFor } from "./read.mjs"
import { isSetAside } from "./trust.mjs"

/** How much of the game before the decision is shown, and how much of what the player did after it. */
const BEFORE = 300
const NEXT = 90
/** Signals that say the principle starts from how a fight went. There, the fight before the decision has to stay visible. */
const AFTER_A_FIGHT = ["won-fight", "lost-fight", "i-died", "their-jungler-dead"]

/** Where the log stops. A moment noted at a fight's first kill was decided before it, or the kill gives the ending away. */
export function stopAt(r, t, when) {
  const fight = r.fights.find((f) => f.t <= t && t - f.t <= 2)
  return fight && !when?.signals.some((s) => AFTER_A_FIGHT.includes(s)) ? Math.max(60, fight.t - 1) : t
}
/** What the player did after `from`, without a word on how it went. Everything here is where they were and when. */
export function did(r, from) {
  const to = from + NEXT
  const within = (x) => x.t > from && x.t <= to
  // Dying is a result, and so is the shop after it.
  const died = r.kills.find((k) => within(k) && !k.ours && k.victim === r.champion)?.t ?? Infinity
  const rows = [
    ...r.fights.filter(within).map((f) => [f.t, `joined a fight at ${f.where} (${f.us} of us and ${f.them} of them in it at some point)`]),
    ...r.missed.filter(within).map((f) => [f.t, `a fight broke out at ${f.where} without them`]),
    ...r.objectives.filter((o) => within(o) && o.me).map((o) => [o.t, `was at ${o.kind}, going for it`]),
    ...r.resets.filter((x) => within(x) && !x.died).map((x) => [x.t, "shopped"]),
    ...r.minutes.map((m) => ({ ...m, t: m.m * 60 + 60 })).filter(within).map((m) => [m.t, `stood at ${m.at}, ${Math.round(m.camps)} camps in the minute before`]),
  ]
  return rows.filter(([t]) => t < died).sort((a, b) => a[0] - b[0]).map(([t, text]) => `${clock(t)} ${text}`).join("; ") || "nothing that shows in the data"
}

/**
 * Which moments to judge next: those of the principles close to being trusted or already there, set-aside games first,
 * since they have the last word. Then evenly over the principles, or one with hundreds of moments would take every turn,
 * newest first. One moment per game, or one could show how another ended. `not` are moments already on their way.
 */
export function pick(principles, judged, want, not = []) {
  const near = principles.filter((p) => ["trusted", "waiting", "disputed", "close"].includes(judged.get(p.id).status))
  const waiting = near.flatMap((p) => [true, false].flatMap((aside) => {
    const all = p.cases.filter((c) => isSetAside(c.game) === aside)
    const left = all.filter((c) => c.blind === undefined && !not.includes(c)).sort((a, b) => b.game.localeCompare(a.game))
    return left.map((c, i) => ({ p, c, aside, turn: all.length - left.length + i }))
  }))
  const order = waiting.sort((a, b) => b.aside - a.aside || a.turn - b.turn)
  const games = new Set()
  return order.filter(({ c }) => !games.has(c.game) && games.add(c.game)).slice(0, want).map(({ p, c }) => ({ p, c }))
}

const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false })
const ANSWER = object({ marks: { type: "array", items: object({ moment: { type: "integer" }, applies: { type: "boolean" }, followed: { enum: ["yes", "no", "unclear"] } }) } })

/** `moments` are { p, c }. Returns true, false or null (didn't apply, or can't tell) for each, and undefined if left out. */
export async function judgeBlind(moments, { readGame, used }) {
  const text = moments.map(({ p, c }, i) => {
    const game = readGame(c.game)
    const id = game.participants.find((x) => x.puuid === c.puuid).participantId
    const full = readFor(game, id)
    const stop = stopAt(full, c.t, p.when)
    return `MOMENT ${i + 1}, at ${clock(stop)}\nPRINCIPLE: ${p.rule} (unless: ${p.unless})\n${digest(readFor(game, id, stop), { since: stop - BEFORE })}\nWHAT "ME" DID NEXT: ${did(full, stop)}`
  })
  const answer = await ask({
    used, schema: ANSWER,
    system: "You check moments from ranked League of Legends games against principles for junglers. You're exact, and you don't guess how anything ended.",
    prompt: `Each moment below comes from a different game, seen by the jungler ("me"). The log stops when the jungler made a choice, and then says where they went, but on purpose not how it went. One principle belongs to each moment.\n\n${text.join("\n\n")}\n\nFor each moment, in order:\n- moment: its number.\n- applies: was the principle's situation there when the log stops, going by the log?\n- followed: did what they did next fit what the principle says to do? "unclear" if the log can't tell.\nLeave out no moment.`,
  })
  return moments.map((_, i) => {
    const m = answer.marks.find((x) => x.moment === i + 1)
    return m && (m.applies && m.followed !== "unclear" ? m.followed === "yes" : null)
  })
}
