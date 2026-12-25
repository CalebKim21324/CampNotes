// Where things are on the Rift, in Riot's map units (about 0 to 14,800 each way, blue base bottom left).

/** Each lane from blue's side to red's. `blue` and `red` are the outer turrets: how far a wave has moved is measured between them. */
const LANES = {
  top: { path: [[1100, 4300], [981, 10441], [1500, 12500], [2500, 13350], [4318, 13875], [10481, 13650]], blue: 1, red: 4 },
  mid: { path: [[3651, 3696], [5846, 6396], [8955, 8510], [11134, 11207]], blue: 1, red: 2 },
  bot: { path: [[4300, 1200], [10504, 1029], [12500, 1500], [13350, 2500], [13861, 4516], [13866, 10500]], blue: 1, red: 4 },
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Nearest point of a lane: how far off it is, and progress, 0 at blue's outer turret to 1 at red's (beyond either end too). */
export function onLane(lane, point) {
  const { path, blue, red } = LANES[lane]
  let along = 0
  const at = [0]
  for (let i = 1; i < path.length; i++) at.push((along += dist(path[i - 1], path[i])))
  let best = { off: Infinity, s: 0 }
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]]
    const len = dist(a, b)
    const k = Math.max(0, Math.min(1, ((point[0] - a[0]) * (b[0] - a[0]) + (point[1] - a[1]) * (b[1] - a[1])) / len ** 2))
    const off = dist(point, [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])])
    if (off < best.off) best = { off, s: at[i - 1] + k * len }
  }
  return { off: best.off, progress: (best.s - at[blue]) / (at[red] - at[blue]) }
}

const PITS = { drake: [9866, 4414], baron: [5007, 10471] }
const BASES = { 100: [500, 500], 200: [14300, 14300] }
/** x + y along the river's middle. */
const RIVER = 14870

/** Camp spots, so a position can be read as "on their raptors". */
const CAMPS = {
  100: { blue: [3821, 7901], gromp: [2110, 8450], wolves: [3800, 6443], raptors: [6823, 5507], red: [7765, 4020], krugs: [8482, 2705] },
  200: { blue: [11031, 6990], gromp: [12703, 6443], wolves: [11008, 8387], raptors: [7986, 9471], red: [7101, 10900], krugs: [6317, 12146] },
}
const CRABS = { "top crab": [4400, 9600], "bot crab": [10500, 5170] }

/** The part of the map a point is in: { kind: base | lane | pit | river | jungle, half: top | mid | bot, team } */
export function zone(point) {
  const [x, y] = point
  const half = y > x ? "top" : "bot"
  for (const team of [100, 200]) if (dist(point, BASES[team]) < 4200) return { kind: "base", half: "mid", team }
  for (const [name, spot] of Object.entries(PITS)) if (dist(point, spot) < 900) return { kind: "pit", half, pit: name }
  for (const lane of ["top", "mid", "bot"]) if (onLane(lane, point).off < 850) return { kind: "lane", half: lane, lane }
  if (Math.abs(x + y - RIVER) < 1700) return { kind: "river", half }
  return { kind: "jungle", half, team: x + y < RIVER ? 100 : 200 }
}

export function nearCamp(point, within = 750) {
  let best = null
  for (const team of [100, 200])
    for (const [camp, spot] of Object.entries(CAMPS[team])) {
      const d = dist(point, spot)
      if (d < within && (!best || d < best.d)) best = { camp, team, d }
    }
  for (const [camp, spot] of Object.entries(CRABS)) {
    const d = dist(point, spot)
    if (d < within && (!best || d < best.d)) best = { camp, team: 0, d }
  }
  return best && { camp: best.camp, team: best.team }
}

/** A zone in words, from one team's side. */
export function place(point, team) {
  const z = zone(point)
  const camp = nearCamp(point)
  if (z.kind === "base") return z.team === team ? "your base" : "their base"
  if (z.kind === "pit") return z.pit === "drake" ? "the drake pit" : "the Baron pit"
  if (camp && z.kind !== "lane") return camp.team === 0 ? `the ${camp.camp}` : `${camp.team === team ? "your" : "their"} ${camp.camp}`
  if (z.kind === "lane") return `${z.lane} lane`
  if (z.kind === "river") return `${z.half}-side river`
  return `${z.team === team ? "your" : "their"} ${z.half}-side jungle`
}
export { dist }
