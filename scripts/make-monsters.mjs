/*
 * Packs the game's own monsters for components/monster, which draws them in 3D.
 *
 *   node scripts/make-monsters.mjs public/monsters/3d baron elder
 *
 * Reads Riot's mesh (.skn), skeleton (.skl) and one animation (.anm) from CommunityDragon, works out the shadows in the
 * folds once, and writes <name>.mesh and <name>-skin.webp to the folder. Of the animation it keeps the moment that shows
 * the monster best, swinging a little to both sides of it. Baron and the Elder Dragon move on the site, so
 * only those two are in public. The stills in public/monsters are pictures of the same scene at its first moment, taken
 * at 3840 by 2160 and scaled down to 2560 (-2x) and 1280.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { gzipSync } from "node:zlib"

// Next brings sharp along, so it is asked for through Next
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp")

const FROM = "https://raw.communitydragon.org/latest/game/assets/characters"
const TO = process.argv[2]
const FLIGHT = "sru_dragon/skins/base/animations/sru_dragon_flying_run.anm"
/** `at` is the moment in the clip, and `swing` how far it goes to both sides of it, in seconds */
const MONSTERS = {
  baron: {
    mesh: "sru_baron/skins/base/sru_baron_base",
    skin: "sru_baron/skins/base/baron_base_tx_cm.png",
    // The roar of his that opens every jaw
    clip: "sru_baron/skins/base/animations/sru_baron_spell7.anm",
    at: 0.75,
    swing: 0.3,
  },
  // The Infernal Drake has its own paint, on the body the drakes share.
  drake: { mesh: "sru_dragon_water/skins/base/sru_dragon_water", skin: "sru_dragon_fire/skins/base/sru_dragon_fire_tx_cm.png", clip: FLIGHT, at: 2.04, swing: 0.2 },
  elder: { mesh: "sru_dragon_elder/skins/base/sru_dragon_elder", skin: "sru_dragon_elder/skins/base/sru_dragon_elder_tx_cm.png", clip: FLIGHT, at: 1.38, swing: 0.22 },
  "red-buff": camp("sru_red", "sru_red.png", "idle1_aggro", 0.1),
  "blue-buff": camp("sru_blue", "sru_blue_golem_v2.png", "idle_aggro2", 0.75),
  scuttle: camp("sru_crab", "sru_crab_tx_cm.png", "idle1", 0.6),
  raptors: camp("sru_razorbeak", "sru_razorbeak_tx_cm.png", "ranged_attack2", 0.35),
}
function camp(name, skin, clip, at) {
  const base = `${name}/skins/base`
  return { mesh: `${base}/${name}`, skin: `${base}/${skin}`, clip: `${base}/animations/${name}_${clip}.anm`, at, swing: 0.1 }
}
/** Poses a second, and in one swing there and back. The scene glides between them. */
const [RATE, POSES] = [15, 30]

async function get(path) {
  const response = await fetch(`${FROM}/${path}`)
  if (!response.ok) throw new Error(`${response.status} for ${path}`)
  return Buffer.from(await response.arrayBuffer())
}

/* ---------- Riot's files ---------- */

function readMesh(b) {
  if (b.readUInt32LE(0) !== 0x00112233 || b.readUInt16LE(4) !== 4) throw new Error("Not a version 4 .skn")
  const parts = []
  let o = 12
  for (let i = 0; i < b.readUInt32LE(8); i++, o += 80) {
    parts.push({ name: b.toString("latin1", o, o + 64).replace(/\0.*$/s, ""), start: b.readUInt32LE(o + 72), count: b.readUInt32LE(o + 76) })
  }
  const [indices, count, size] = [b.readUInt32LE(o + 4), b.readUInt32LE(o + 8), b.readUInt32LE(o + 12)]
  o += 20 + 40
  const index = Array.from({ length: indices }, (_, i) => b.readUInt16LE(o + i * 2))
  o += indices * 2
  const corners = Array.from({ length: count }, (_, i) => {
    const at = o + i * size
    const f = (from, n) => Array.from({ length: n }, (_, k) => b.readFloatLE(at + from + k * 4))
    return { pos: f(0, 3), bones: [...b.subarray(at + 12, at + 16)], weights: f(16, 4), normal: f(32, 3), uv: f(44, 2) }
  })
  return { parts, index, corners }
}

function readSkeleton(b) {
  if (b.readUInt32LE(4) !== 0x22fd4fc3) throw new Error("Not a new .skl")
  const [joints, used] = [b.readInt32LE(20), b.readInt32LE(28)]
  return {
    joints: Array.from({ length: b.readUInt16LE(14) }, (_, i) => {
      const o = joints + i * 100
      const f = (from, n) => Array.from({ length: n }, (_, k) => b.readFloatLE(o + from + k * 4))
      const name = o + 96 + b.readInt32LE(o + 96)
      return {
        name: b.toString("latin1", name, b.indexOf(0, name)),
        parent: b.readInt16LE(o + 4),
        hash: b.readUInt32LE(o + 8),
        move: f(16, 3),
        turn: f(40, 4),
        inverse: matrix(f(56, 3), f(80, 4), f(68, 3)),
      }
    }),
    /** The joints that corners point at, by number */
    used: Array.from({ length: b.readUInt32LE(16) }, (_, i) => b.readUInt16LE(used + i * 2)),
  }
}

/** A rotation in 48 bits: the three smaller numbers, 15 bits each, and which one is missing */
function unpackTurn(a, b, c) {
  const bits = BigInt(a) | (BigInt(b) << 16n) | (BigInt(c) << 32n)
  const three = [30n, 15n, 0n].map((s) => (Number((bits >> s) & 32767n) / 32767) * Math.SQRT2 - Math.SQRT1_2)
  three.splice(Number((bits >> 45n) & 3n), 0, Math.sqrt(Math.max(0, 1 - three.reduce((sum, v) => sum + v * v, 0))))
  return three
}

function readClip(b) {
  if (b.toString("latin1", 0, 8) !== "r3d2canm") throw new Error("Not a compressed .anm")
  const int = (o) => b.readInt32LE(o)
  const range = (o) => [0, 1, 2].map((k) => b.readFloatLE(o + k * 4))
  const seconds = b.readFloatLE(36)
  const [low, high] = [range(68), range(80)]
  const [frames, names] = [int(116) + 12, int(124) + 12]
  const tracks = new Map()
  const order = Array.from({ length: int(24) }, (_, i) => {
    const track = { turn: [], move: [] }
    tracks.set(b.readUInt32LE(names + i * 4), track)
    return track
  })
  for (let i = 0; i < int(28); i++) {
    const o = frames + i * 10
    const time = (b.readUInt16LE(o) / 65535) * seconds
    const which = b.readUInt16LE(o + 2)
    const v = [4, 6, 8].map((k) => b.readUInt16LE(o + k))
    const track = order[which & 0x3fff]
    if (which >> 14 === 0) track.turn.push([time, unpackTurn(...v)])
    if (which >> 14 === 1) track.move.push([time, v.map((q, k) => low[k] + ((high[k] - low[k]) * q) / 65535)])
  }
  return { seconds, tracks }
}

/** Between two keys on the curve the game uses (Catmull-Rom, paced by how far apart the keys are) */
function between(keys, time, isTurn) {
  if (!keys?.length) return
  const next = keys.findIndex((k) => k[0] > time)
  if (next === 0) return keys[0][1]
  if (next < 0) return keys.at(-1)[1]
  const [b, c] = [keys[next - 1], keys[next]]
  const [a, d] = [keys[next - 2] ?? b, keys[next + 1] ?? c]
  const gap = c[0] - b[0]
  const t = (time - b[0]) / gap
  const [i, o] = [gap / (c[0] - a[0]), gap / (d[0] - b[0])]
  const weights = [((2 - t) * t - 1) * t * i, ((2 - o) * t + o - 3) * t * t + 1, ((3 - i * 2 + (i - 2) * t) * t + i) * t, (t - 1) * t * t * o]
  const same = (v) => (isTurn && v.reduce((sum, x, k) => sum + x * b[1][k], 0) < 0 ? v.map((x) => -x) : v)
  const points = [a, b, c, d].map((k) => same(k[1]))
  const out = points[0].map((_, k) => points.reduce((sum, p, j) => sum + p[k] * weights[j], 0))
  return isTurn ? out.map((v) => v / Math.hypot(...out)) : out
}

/* ---------- Matrices, by column ---------- */

function matrix([x, y, z], [i, j, k, w], [a, b, c] = [1, 1, 1]) {
  return [
    (1 - 2 * (j * j + k * k)) * a, 2 * (i * j + k * w) * a, 2 * (i * k - j * w) * a, 0,
    2 * (i * j - k * w) * b, (1 - 2 * (i * i + k * k)) * b, 2 * (j * k + i * w) * b, 0,
    2 * (i * k + j * w) * c, 2 * (j * k - i * w) * c, (1 - 2 * (i * i + j * j)) * c, 0,
    x, y, z, 1,
  ]
}
const times = (a, b) => Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0))

/* ---------- Shadows in the folds ---------- */

/** How much of the space around it each corner sees, from rays through a grid of little cubes */
function openness(points, normals, index) {
  const low = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])))
  const cube = Math.max(...low.map((v, k) => Math.max(...points.map((p) => p[k])) - v)) / 96
  const filled = new Set()
  const at = (p) => p.reduce((key, v, k) => key * 128 + Math.floor((v - low[k]) / cube), 0)
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => points[index[i + k]])
    const far = Math.max(...[b, c].map((p) => Math.hypot(...p.map((v, k) => v - a[k]))))
    const n = Math.min(24, Math.ceil(far / cube) + 1)
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) filled.add(at(a.map((x, k) => x + ((b[k] - x) * u + (c[k] - x) * v) / n)))
  }
  const rays = Array.from({ length: 48 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 48
    const r = Math.sqrt(1 - y * y)
    return [r * Math.cos(i * 2.39996), y, r * Math.sin(i * 2.39996)]
  })
  return points.map((p, i) => {
    const n = normals[i]
    let [open, all] = [0, 0]
    for (const ray of rays) {
      const facing = ray.reduce((sum, v, k) => sum + v * n[k], 0)
      if (facing < 0.1) continue
      let hit = 0
      for (let t = 2.6; t < 26 && !hit; t += 0.9) {
        const here = p.map((v, k) => v + (ray[k] * t + n[k] * 1.2) * cube)
        if (here.some((v, k) => v < low[k] || v > low[k] + 96 * cube)) break
        if (filled.has(at(here))) hit = 1 - t / 26
      }
      all += facing
      open += facing * (1 - hit)
    }
    return all ? open / all : 1
  })
}

/* ---------- Packing ---------- */

mkdirSync(TO, { recursive: true })
for (const name of process.argv.slice(3)) {
  const from = MONSTERS[name]
  const [skn, skl, anm, png] = await Promise.all([get(`${from.mesh}.skn`), get(`${from.mesh}.skl`), get(from.clip), get(from.skin)])
  const { parts, index: all, corners } = readMesh(skn)
  const { joints, used } = readSkeleton(skl)
  const { seconds, tracks } = readClip(anm)
  const index = parts.flatMap((p) => all.slice(p.start, p.start + p.count))

  // The last pose is the first one again, so the swing closes
  const frames = POSES + 1
  const turns = new Int16Array(frames * joints.length * 4)
  const moves = new Float32Array(frames * joints.length * 3)
  for (let f = 0; f < frames; f++) {
    joints.forEach((joint, j) => {
      const track = tracks.get(joint.hash)
      const time = Math.max(0, Math.min(seconds, from.at + from.swing * Math.sin((2 * Math.PI * (f % POSES)) / POSES)))
      const turn = between(track?.turn, time, true) ?? joint.turn
      turns.set(turn.map((v) => Math.round(v * 32767)), (f * joints.length + j) * 4)
      moves.set(between(track?.move, time) ?? joint.move, (f * joints.length + j) * 3)
    })
  }

  // How it stands in the first pose, for the shadows
  const world = []
  joints.forEach((joint, j) => {
    const own = matrix([...moves.subarray(j * 3, j * 3 + 3)], [...turns.subarray(j * 4, j * 4 + 4)].map((v) => v / 32767))
    world[j] = joint.parent < 0 ? own : times(world[joint.parent], own)
  })
  const bend = used.map((j) => times(world[j], joints[j].inverse))
  const place = (c, v, w) => [0, 1, 2].map((r) => c.bones.reduce((sum, b, k) => sum + c.weights[k] * (bend[b][r] * v[0] + bend[b][4 + r] * v[1] + bend[b][8 + r] * v[2] + bend[b][12 + r] * w), 0))
  const unit = (v) => v.map((x) => x / (Math.hypot(...v) || 1))
  const open = openness(corners.map((c) => place(c, c.pos, 1)), corners.map((c) => unit(place(c, c.normal, 0))), index)

  // 24 bytes a corner: place and openness, normal, picture, weights, joints
  const size = Math.max(...corners.flatMap((c) => c.pos.map(Math.abs)))
  const points = Buffer.alloc(corners.length * 24)
  corners.forEach((c, i) => {
    const o = i * 24
    c.pos.forEach((v, k) => points.writeInt16LE(Math.round((v / size) * 32767), o + k * 2))
    points.writeUInt16LE(Math.round(open[i] * 65535), o + 6)
    unit(c.normal).forEach((v, k) => points.writeInt8(Math.round(v * 127), o + 8 + k))
    c.uv.forEach((v, k) => points.writeUInt16LE(Math.round((v - Math.floor(v === 1 ? 0 : v)) * 65535), o + 12 + k * 2))
    c.weights.forEach((v, k) => points.writeUInt8(Math.round(v * 255), o + 16 + k))
    c.bones.forEach((v, k) => points.writeUInt8(v, o + 20 + k))
  })

  const head = JSON.stringify({ size, corners: corners.length, indices: index.length, rate: RATE, frames, joints: joints.map((j) => [j.name, j.parent]), used })
  const words = Buffer.from(head.padEnd(Math.ceil(head.length / 4) * 4))
  const inverse = Float32Array.from(used.flatMap((j) => joints[j].inverse))
  const file = Buffer.concat([Uint32Array.of(words.length), words, inverse, moves, points, turns, Uint16Array.from(index)].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength)))
  const packed = gzipSync(file, { level: 9 })
  writeFileSync(`${TO}/${name}.mesh`, packed)
  const skin = await sharp(png).removeAlpha().webp({ quality: 88, effort: 6 }).toFile(`${TO}/${name}-skin.webp`)
  console.log(name, `${index.length / 3} triangles, ${joints.length} joints, ${frames} poses,`, `${Math.round(packed.length / 1024)} KB +`, `${Math.round(skin.size / 1024)} KB`)
}
