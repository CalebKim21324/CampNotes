// Grades a decision by what it did to the game, without asking Claude: the odds of winning two minutes later, against the
// odds when it was made.
//
// The odds come from the studied games themselves: how often teams won from that gold lead, with those drakes, grubs and
// Baron, at that stage. Gold alone was tried first and was unfair to objectives. A drake or grubs barely pay any gold,
// so "take drake when your lanes can move" looked useless. By design about half of all ordinary moments grade as good.
export const WINDOW = 120
/** Baron's buff lasts three minutes. After that, what's left of it is in the gold. */
const BARON = 180

const STAGES = [0, 480, 840, 1200, 1560]
const stage = (t) => STAGES.findLastIndex((s) => t >= s)
const leadAt = (r, t) => {
  const i = Math.min(r.lead.length - 1, Math.max(0, Math.floor(t / 60)))
  const j = Math.min(r.lead.length - 1, i + 1)
  return r.lead[i] + (r.lead[j] - r.lead[i]) * (t / 60 - Math.floor(t / 60))
}
const taken = (r, t, kind, since = 0) => r.objectives.filter((o) => o.kind === kind && o.t <= t && o.t > since).reduce((n, o) => n + (o.ours ? 1 : -1), 0)
export const FEATURES = ["gold (1,000)", "drakes", "grubs", "baron"]
const state = (r, t) => [leadAt(r, t) / 1000, taken(r, t, "drake"), taken(r, t, "grubs"), taken(r, t, "baron", t - BARON)]
const odds = (w, x) => 1 / (1 + Math.exp(-x.reduce((n, v, i) => n + v * w[i], 0)))

/** Learns the odds from every minute of every game, then grades against them. */
export function grader(reads) {
  const weights = STAGES.map((_, s) => {
    const rows = reads.flatMap((r) => r.lead.map((_, m) => m * 60).filter((t) => t >= 120 && t <= r.duration && stage(t) === s).map((t) => ({ x: state(r, t), y: r.win ? 1 : 0 })))
    // Seen from the other side, every row is the opposite: no side starts with an edge, however good the studied players are.
    const all = [...rows, ...rows.map(({ x, y }) => ({ x: x.map((v) => -v), y: 1 - y }))]
    const w = FEATURES.map(() => 0)
    for (let step = 0; step < 1500; step++) {
      const g = FEATURES.map(() => 0)
      for (const { x, y } of all) { const e = odds(w, x) - y; for (let i = 0; i < g.length; i++) g[i] += e * x[i] }
      // An objective can't make a win less likely by itself: below zero is noise.
      for (let i = 0; i < w.length; i++) w[i] = Math.max(0, w[i] - 0.15 * (g[i] / all.length + 0.002 * w[i]))
    }
    return w
  })
  const now = (r, t) => odds(weights[stage(t)], state(r, t))
  const change = (r, t) => (t + WINDOW > r.duration ? null : odds(weights[stage(t)], state(r, t + WINDOW)) - odds(weights[stage(t)], state(r, t)))
  // Teams that are ahead keep pulling ahead whatever they decide, so a play has to beat what usually happens from the
  // same odds. The middle change in each tenth of the odds, counted from both sides so ahead and behind mirror each other.
  const tenth = (p) => Math.min(9, Math.floor(p * 10))
  const usual = STAGES.map((_, s) => {
    const rows = reads.flatMap((r) => r.lead.map((_, m) => m * 60).filter((t) => t >= 120 && stage(t) === s).map((t) => ({ p: now(r, t), c: change(r, t) }))).filter((x) => x.c !== null)
    const both = [...rows, ...rows.map(({ p, c }) => ({ p: 1 - p, c: -c }))]
    return Array.from({ length: 10 }, (_, i) => { const l = both.filter((x) => tenth(x.p) === i).map((x) => x.c).sort((a, b) => a - b); return l.length ? l[Math.floor(l.length / 2)] : 0 })
  })
  /** True if the odds rose more than they usually do from there, false if not, null too close to the end to tell. */
  const wentWell = (r, t) => { const c = change(r, t); return c === null ? null : c > usual[stage(t)][tenth(now(r, t))] }
  return Object.assign(wentWell, { weights, change })
}
