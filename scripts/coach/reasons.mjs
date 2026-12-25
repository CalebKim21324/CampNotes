// The likely reasons behind a jungler's play, read from the state of the map as it started. Several usually hold at once.
// These are the questions Caleb asks when he watches a game: was the wave in, was the lane struggling or already winning,
// where was their jungler, did mid have priority, did it set up drake? None of them proves intent, so reviews say "likely".

const LOW = 300
const half = { top: "top", mid: "mid", bot: "bot" }
const names = (list) => list.join(" and ")
const be = (list) => (list.length > 1 ? "were" : "was")
const gold = (n) => `${Math.abs(n).toLocaleString("en-US")} gold`

/** @returns {{ id: string, text: string }[]} strongest first */
export function reasons(kind, play, read) {
  const c = { ...play.context }
  const out = []
  // Their jungler has a reason of their own below, so "numbers" is about everyone else.
  c.dead = { ...c.dead, theirs: c.dead.theirs.filter((x) => x !== read.foe) }
  const add = (id, text) => out.push({ id, text })
  const lane = play.lane && c.lanes[play.lane]
  const side = play.lane ? half[play.lane] : (play.half ?? "mid")
  const drake = c.next.drake
  const topSide = c.next.grubs ?? c.next.herald

  if (kind === "gank" && lane) {
    if (lane.state === "ours") add("wave-in", `the wave was on your side, so ${names(lane.theirs)} had a long walk back`)
    if (lane.state === "theirs") add("wave-out", `the wave was near their turret, so this was a dive or a trap`)
    if (lane.gold < -LOW) add("helps-lane", `${names(lane.ours)} ${be(lane.ours)} ${gold(lane.gold)} behind and needed help`)
    if (lane.gold > LOW) add("snowball", `${names(lane.ours)} ${be(lane.ours)} ${gold(lane.gold)} ahead, so a kill there snowballs`)
    if (c.dead.theirs.length > c.dead.ours.length) add("numbers", `${names(c.dead.theirs)} ${be(c.dead.theirs)} already dead`)
    if (play.foeIn) add("counter", `their jungler was there too, so it answered their gank or met them`)
    if (side === "bot" && drake !== undefined) add("sets-up-drake", drake === 0 ? "drake was up right beside it" : `drake was ${Math.round(drake)} seconds away`)
    if (side === "top" && topSide !== undefined) add("sets-up-top", topSide === 0 ? "the top-side objective was up right beside it" : `the top-side objective was ${Math.round(topSide)} seconds away`)
  }
  if (c.foe.at === "dead") add("jungler-dead", `${read.foe} was dead, so nobody could answer`)
  else if (side !== "mid" && c.foe.half !== side) add("jungler-away", `${read.foe} was on the other side of the map (${c.foe.at})`)
  if (c.me.level > c.foe.level) add("level-lead", `you were level ${c.me.level} against ${c.foe.level}`)
  const six = read.clear.level6
  if (six && play.t - six < 75 && play.t >= six - 5) add("just-six", "you had just hit level 6")
  // "Just reset and bought" was tried here and left out: it holds in 63% of ordinary minutes, and ganks worked no more often with it.
  const before = [Math.floor(play.t / 60) - 1, Math.floor(play.t / 60) - 2].map((m) => read.minutes.find((x) => x.m === m)?.camps ?? 0)
  if (before[0] + before[1] >= 4) add("camps-done", "your camps were down, so you had the time")

  if (kind === "invade" || kind === "objective") {
    // Mid reaches both sides of the river first; the side lane decides who else can come.
    const beside = side === "top" ? "top" : "bot"
    const has = (l) => c.lanes[l].state === "theirs" || (c.lanes[l].usThere > 0 && c.lanes[l].themThere === 0)
    if (has("mid")) add("mid-prio", `${c.lanes.mid.ours[0]} had mid pushed and could move first`)
    if (has(beside)) add("side-prio", `${names(c.lanes[beside].ours)} had ${beside} pushed`)
    if (has("mid") && has(beside)) add("both-prio", "both lanes beside it could reach you before theirs")
    if (c.dead.theirs.length > c.dead.ours.length) add("numbers", `${names(c.dead.theirs)} ${be(c.dead.theirs)} dead`)
    const after = read.fights.filter((f) => f.end < play.t + 5 && f.end > play.t - 75 && f.killed.length > f.lost.length).at(-1)
    if (after) add("after-kill", `it came right after a won fight ${after.where.startsWith("the") || after.where.startsWith("your") || after.where.startsWith("their") ? "at" : "in"} ${after.where}`)
    if (c.gold > 1500) add("ahead", `your team was ${gold(c.gold)} ahead`)
    if (c.gold < -1500) add("behind", `your team was ${gold(c.gold)} behind`)
  }
  return out
}
