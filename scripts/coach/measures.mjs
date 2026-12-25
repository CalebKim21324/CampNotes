// What a jungler's game is measured by, shared by the study and the reviews.

export const quantile = (list, q) => {
  const s = list.filter((x) => x !== null && Number.isFinite(x)).sort((a, b) => a - b)
  if (!s.length) return null
  const i = (s.length - 1) * q
  return +(s[Math.floor(i)] + (s[Math.ceil(i)] - s[Math.floor(i)]) * (i - Math.floor(i))).toFixed(1)
}

/** One number per game for each thing worth comparing. null when the game never got there. */
export const MEASURES = {
  level4: (r) => r.clear.level4,
  cs330: (r) => r.clear.cs[210],
  cs530: (r) => r.clear.cs[330],
  smite: (r) => r.clear.smite,
  level6: (r) => r.clear.level6,
  cs10: (r) => r.clear.cs[600],
  cs14: (r) => r.clear.cs[840],
  cs20: (r) => r.clear.cs[1200],
  firstReset: (r) => r.resets.find((x) => !x.died)?.t ?? null,
  resetGold: (r) => quantile(r.resets.filter((x) => !x.died && x.t < 1200).map((x) => x.held), 0.5),
  mostHeld: (r) => Math.max(...r.curve.filter((x) => x.m >= 3 && x.m <= 20).map((x) => x.held)),
  resetsBy14: (r) => (r.duration >= 840 ? r.resets.filter((x) => x.t < 840).length : null),
  quietBy14: (r) => (r.duration >= 840 ? r.minutes.filter((x) => x.quiet && x.m >= 3 && x.m < 14).length : null),
  fightsBy14: (r) => (r.duration >= 840 ? r.fights.filter((x) => x.t < 840).length : null),
  deathsBy14: (r) => (r.duration >= 840 ? r.fights.filter((x) => x.t < 840 && x.died).length : null),
  invadesBy14: (r) => (r.duration >= 840 ? r.invades.filter((x) => x.t < 840).length : null),
  lead14: (r) => (r.duration >= 840 && r.curve[14] ? r.curve[14].cs - r.curve[14].foeCs : null),
  gold14: (r) => (r.duration >= 840 && r.curve[14] ? r.curve[14].gold - r.curve[14].foeGold : null),
  /** From level 6 to the next fight joined: how fast the ultimate is put to work. */
  afterSix: (r) => (r.clear.level6 ? (r.fights.find((x) => x.t >= r.clear.level6)?.t ?? r.duration) - r.clear.level6 : null),
  /** The longest stretch without a shop, from the first camps to 20 minutes. */
  longestOut: (r) => Math.max(...r.resets.filter((x) => x.t < 1260).map((x) => x.since), 0) || null,
  firstGank: (r) => r.fights.find((x) => x.lane)?.t ?? null,
  firstDrake: (r) => r.objectives.find((o) => o.kind === "drake" && o.ours)?.t ?? null,
}
