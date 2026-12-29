// Made-up games for the habits on a player's page: what is counted, and what is too little, too small or too likely chance
// to be shown. Every number here is invented. Nothing uses the network, Claude or .coach/.
// Run with: node --experimental-strip-types --no-warnings --test scripts/coach/habits.test.mjs
import "../voice/alias.mjs"
import assert from "node:assert/strict"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { after, describe, it } from "node:test"

// Before anything that opens the coach's folder or looks for the key.
const folder = mkdtempSync(path.join(os.tmpdir(), "habits-test-"))
process.env.COACH_DIR = folder
process.env.RIOT_API_KEY = "unused"
after(() => rmSync(folder, { recursive: true, force: true }))

const { HABITS, chance, choose, compare, counts, isFresh, typicalOf, updateHabits } = await import("./habits.mjs")
const { saveGame } = await import("./riot.mjs")
const { studiedReads } = await import("./score.mjs")
const { contents } = await import("@/lib/fundamentals")

/** A game as readFor returns it, with only what the habits look at. */
const read = (more = {}) => ({
  champion: "Vi", duration: 1800, clear: { level6: null, foeLevel6: null }, fights: [], invades: [], objectives: [],
  curve: Array.from({ length: 31 }, (_, m) => ({ m, cs: m * 6 })), ...more,
})
/** Who died and when: "ME" or a name, with ours or theirs. */
const fight = (t, { ours = [], theirs = [], us = 1, them = 1, near = 0, ...more }) => ({
  t, end: t + 5, us, them, lane: null, died: ours.includes("ME"), killed: theirs, lost: ours,
  order: [...ours.map((who) => ({ t, who, ours: true, ...(who === "ME" && { near }) })), ...theirs.map((who) => ({ t, who, ours: false }))], context: { next: {} }, after: { ours: [] }, ...more,
})
const count = (id, more) => counts(read(more)).habits[id]

/** `size` games, each with the same [n, of] for the habits named. Everything else never came up. */
const games = (size, habits, champion = "Vi") =>
  Array.from({ length: size }, (_, i) => ({ champion, habits: Object.fromEntries(HABITS.map(({ id }) => [id, typeof habits[id] === "function" ? habits[id](i) : (habits[id] ?? [0, 0])])) }))
/** What's usual in a made-up study: each habit half of the time, in 400 games. */
const half = (...ids) => typicalOf(games(400, Object.fromEntries(ids.map((id) => [id, (i) => [i % 5, 4]]))))
const verdictOf = (mine, typical, id) => compare(mine, typical).find((r) => r.habit.id === id).verdict

describe("counting one game", () => {
  it("leaves out games that were over early", () => assert.equal(counts(read({ duration: 899 })), null))

  it("counts deaths alone against two or more", () => {
    const fights = [
      fight(300, { ours: ["ME"], them: 2 }), fight(400, { ours: ["ME"], them: 1 }), fight(500, { ours: ["ME", "Ahri"], us: 2, them: 3 }), fight(600, { theirs: ["Zed"], them: 2 }),
      fight(700, { ours: ["ME"], them: 2, near: 1 }),
    ]
    assert.deepEqual(count("alone", { fights }), [1, 4], "a teammate a screen away means it wasn't alone")
  })

  it("counts won fights with drake or Baron up, and leaves grubs and Herald out of it", () => {
    const won = (t, next, got, more = {}) => fight(t, { theirs: ["Zed"], context: { next }, after: { ours: got }, ...more })
    const fights = [
      won(700, { drake: 0 }, ["drake"]), won(800, { drake: 10 }, ["turret"]), won(900, { drake: 60 }, []), won(1000, { grubs: 0 }, []), won(1100, { herald: 0 }, ["herald"]),
      won(1300, { baron: 0 }, ["baron"], { ours: ["ME"], theirs: ["Zed", "Lux"] }), won(1500, { baron: 0, drake: 0 }, ["baron"]),
    ]
    assert.deepEqual(count("after-a-won-fight", { fights }), [2, 3])
  })

  it("counts drakes and Barons that fell within a minute after a death", () => {
    const objectives = [{ t: 650, kind: "drake" }, { t: 1290, kind: "baron" }, { t: 640, kind: "grubs" }, { t: 1700, kind: "drake", ours: true }]
    assert.deepEqual(count("dead-when-it-falls", { objectives, fights: [fight(600, { ours: ["ME"] }), fight(1200, { ours: ["ME"] }), fight(1690, { ours: ["ME"] })] }), [1, 2])
  })

  it("counts farm before and after 14:00", () => {
    assert.deepEqual(count("early-farm", {}), [84, 1])
    assert.deepEqual(count("late-farm", {}), [96, 16])
    assert.deepEqual(count("late-farm", { curve: read().curve.slice(0, 16) }), [0, 0], "a game that ended at 15:00 has no late farm")
  })

  it("counts early deaths by when they happened, not by when the fight started", () => {
    const late = fight(835, { ours: ["ME"] })
    late.order[0].t = 841
    assert.deepEqual(count("early-deaths", { fights: [fight(300, { ours: ["ME"] }), late] }), [1, 1])
  })

  it("counts a drake for grubs only when all three were lost", () => {
    const grubs = [480, 485, 490].map((t) => ({ t, kind: "grubs", ours: false }))
    assert.deepEqual(count("drake-for-grubs", { objectives: [...grubs, { t: 560, kind: "drake", ours: true }] }), [1, 1])
    assert.deepEqual(count("drake-for-grubs", { objectives: [...grubs, { t: 700, kind: "drake", ours: true }] }), [0, 1])
    assert.deepEqual(count("drake-for-grubs", { objectives: [...grubs.slice(1), { t: 470, kind: "grubs", ours: true }] }), [0, 0])
  })

  it("counts level 6, fights in a lane, and trips into their jungle", () => {
    assert.deepEqual(count("first-to-six", { clear: { level6: 400, foeLevel6: 410 } }), [1, 1])
    assert.deepEqual(count("first-to-six", { clear: { level6: 400, foeLevel6: null } }), [0, 0])
    assert.deepEqual(count("lane-fights", { fights: [fight(300, { lane: "top", theirs: ["Jax"] }), fight(500, { lane: "bot", ours: ["ME"], theirs: ["Jinx"] }), fight(900, { lane: "mid", theirs: ["Zed"] })] }), [1, 2])
    assert.deepEqual(count("invades", { invades: [{ t: 300, died: false }, { t: 360, died: true }, { t: 600, died: false }] }), [1, 2], "two minutes in a row are one trip")
  })
})

describe("chance", () => {
  it("is the ordinary test for two shares when games don't matter", () => {
    // 60 of 100 against 50 of 100 is 1.42 times what luck gives, which happens 15.5% of the time.
    assert.ok(Math.abs(chance({ n: 60, of: 100 }, { n: 50, of: 100 }, 0.55 * 0.45) - 0.155) < 0.002)
    assert.ok(Math.abs(chance({ n: 5, of: 10 }, { n: 50, of: 100 }, 0.25) - 1) < 1e-6)
  })

  it("asks for more when moments come in bunches", () => {
    const even = typicalOf(games(400, { alone: (i) => [i % 2 ? 1 : 3, 4] }))
    const bunched = typicalOf(games(400, { alone: (i) => [i % 2 ? 0 : 4, 4] }))
    assert.equal(even.habits.alone.n, bunched.habits.alone.n)
    assert.ok(bunched.habits.alone.spread > 3 * even.habits.alone.spread)
  })

  it("says nothing when the studied games are all the same", () => assert.equal(chance({ n: 5, of: 10 }, { n: 0, of: 100 }, 0), 1))
})

describe("what is shown", () => {
  it("leaves out a gap that luck can explain, and shows the same gap once there are enough games", () => {
    const typical = half("first-to-six")
    const mine = (size) => games(size, { "first-to-six": (i) => [i % 3 ? 1 : 0, 1] })
    assert.equal(verdictOf(mine(12), typical, "first-to-six"), "chance")
    const { better, good } = choose(mine(12), typical)
    assert.deepEqual({ better, good }, { better: [], good: [] })
    assert.equal(verdictOf(mine(300), typical, "first-to-six"), "keep")
  })

  it("compares everything with enough moments, also when nothing stands out", () => {
    const typical = half("alone", "first-to-six", "invades")
    const { compared } = choose(games(20, { alone: (i) => [i % 2, 1], "first-to-six": (i) => [i % 4 ? 0 : 1, 1], invades: (i) => [0, i < 3 ? 1 : 0] }), typical)
    assert.deepEqual(compared, [
      { label: "Deaths alone against two or more", mine: "50%", usual: "50%" },
      { label: "Level 6 before their jungler", mine: "25%", usual: "50%" },
    ])
  })

  it("leaves out a gap that is real but tiny", () => {
    const typical = typicalOf(games(4000, { "early-farm": (i) => [i % 2 ? 99 : 101, 1] }))
    assert.equal(verdictOf(games(2000, { "early-farm": (i) => [i % 2 ? 102 : 104, 1] }), typical, "early-farm"), "small")
  })

  it("waits for enough moments, from enough games", () => {
    const typical = half("alone")
    assert.equal(verdictOf(games(3, { alone: [3, 3] }), typical, "alone"), "few")
    assert.equal(verdictOf(games(4, { alone: [10, 10] }), typical, "alone"), "few")
    assert.equal(verdictOf(games(8, { alone: [4, 4] }), typical, "alone"), "fix")
    assert.equal(verdictOf(games(8, {}), typical, "alone"), "few")
    assert.equal(verdictOf(games(8, { alone: [4, 4] }), typicalOf(games(50, { alone: (i) => [i % 5, 4] })), "alone"), "few", "too few studied games to compare with")
  })

  it("knows which way is better", () => {
    const typical = half("alone", "after-a-won-fight")
    const shown = choose(games(20, { alone: [0, 4], "after-a-won-fight": [0, 4] }), typical)
    assert.deepEqual([shown.better, shown.good].map((l) => l.map((h) => h.title)), [["Leaving after a won fight"], ["Rarely caught alone"]])
    assert.ok(shown.better[0].instead)
    assert.equal(shown.good[0].instead, undefined)
  })

  it("puts the clearest first, and stops at three", () => {
    const [a, b, c, d] = ["alone", "dead-when-it-falls", "invades", "after-a-won-fight"]
    const mine = games(40, { [a]: (i) => [i % 4 ? 3 : 2, 4], [b]: [4, 4], [c]: (i) => [i % 4 ? 4 : 3, 4], [d]: (i) => [i % 5 < 2 ? 2 : 1, 4] })
    const { better } = choose(mine, half(a, b, c, d))
    assert.deepEqual(better.map((h) => h.title), ["Dead when an objective falls", "Dying on invades", "Dying with nobody there"])
  })

  it("raises the bar with every habit that doesn't stand out", () => {
    // 41 of 60 against a half: on its own that would do.
    const lone = (i) => [i % 15 < 11 ? 3 : 2, 4]
    const ids = HABITS.filter((h) => h.share).map((h) => h.id)
    const typical = half(...ids)
    assert.equal(verdictOf(games(15, { alone: lone }), typical, "alone"), "fix")
    assert.equal(verdictOf(games(15, Object.fromEntries(ids.map((id) => [id, id === "alone" ? lone : [2, 4]]))), typical, "alone"), "chance")
  })

  it("names a champion only when it clearly makes up most of it", () => {
    const typical = typicalOf(games(400, { alone: (i) => [i % 3, 4] }))
    const evidence = (vi, zac) => choose([...games(10, { alone: vi }), ...games(10, { alone: zac }, "MonkeyKing")], typical).better[0].evidence
    assert.match(evidence([1, 4], [4, 4]), /^\*\*50 of 80\*\* deaths came alone against two or more, 40 of them on Wukong\. /)
    assert.match(evidence([0, 1], [4, 4]), /, all of them on Wukong\. /)
    assert.doesNotMatch(evidence([3, 4], [4, 4]), / on /)
    assert.doesNotMatch(choose(games(10, { alone: [4, 4] }), typical).better[0].evidence, / on /, "nothing to compare it with")
  })
})

describe("the texts", () => {
  it("have the player's number and the usual one side by side", () => {
    const typical = typicalOf(games(400, { alone: (i) => [i % 5, 4], "late-farm": (i) => [i % 2 ? 60 : 80, 10] }))
    const { better } = choose(games(20, { alone: [3, 4], "late-farm": [52, 10] }), typical)
    assert.deepEqual(better.map((h) => h.evidence).sort(), [
      "**5.2 jungle CS** a minute after 14:00, against 7.0 for Challenger junglers.",
      "**60 of 80** deaths came alone against two or more. That's 75%, against 50% for Challenger junglers.",
    ])
  })

  it("link to sections that exist, by their own title", () => {
    const titles = new Map(contents().flatMap((part) => part.entries.map((e) => [e.id, e.title])))
    for (const { id, read: [section, label] } of HABITS) assert.equal(titles.get(section), label, id)
  })

  it("don't call the player anything, since anyone can open the page", () => {
    for (const h of HABITS) for (const text of [h.fix.title, h.keep.title, h.share?.(5, 12, "") ?? h.rate.join(" ")]) assert.doesNotMatch(text, /\b(you|your|he|his|she|her)\b/i, h.id)
  })
})

/** A saved game of 20 minutes in which `me` dies at 10:00 to two of them, with a teammate `away` map units from there. */
function saved(id, away, start = 0) {
  const participants = Array.from({ length: 10 }, (_, i) => ({
    participantId: i + 1, puuid: `p${i}`, teamId: i < 5 ? 100 : 200, championName: ["Ornn", "MonkeyKing", "Ahri", "Jinx", "Thresh", "Jax", "Vi", "Zed", "Lux", "Leona"][i],
    teamPosition: ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"][i % 5], win: i > 4, kills: 0, deaths: i === 1 ? 1 : 0, assists: 0,
  }))
  const at = { 2: [7000, 7000], 3: [7000 + away, 7000] }
  const frames = Array.from({ length: 21 }, (_, m) => ({ t: m * 60e3, e: [], p: Object.fromEntries(participants.map((p) => [p.participantId, [...(at[p.participantId] ?? [500, 500]), 6, 0, m * 5, 0, m * 300, 0]])) }))
  frames[10].e.push({ type: "CHAMPION_KILL", timestamp: 600e3, killerId: 7, victimId: 2, assistingParticipantIds: [8], position: { x: 7000, y: 7000 } })
  return { id, version: "16.24.1", start, end: start + 1200e3, duration: 1200, queue: 420, participants, teams: [], frames }
}

describe("the files", () => {
  const load = (name) => JSON.parse(readFileSync(path.join(folder, name), "utf8"))
  /** Studied games with these deaths alone out of ten. */
  const studied = (alone) => Array.from({ length: 150 }, (_, i) => read({ fights: Array.from({ length: 10 }, (_, d) => fight(300 + d * 60, { ours: ["ME"], them: d < alone + (i % 3) - 1 ? 2 : 1 })) }))

  it("have nothing to say before the first review", () => {
    assert.equal(updateHabits(studied(2)), null)
    assert.equal(existsSync(path.join(folder, "profile.json")), false)
  })

  it("are written from the reviewed games, and only a death with nobody near counts as alone", () => {
    mkdirSync(path.join(folder, "reviews"))
    for (let i = 0; i < 15; i++) {
      saveGame(saved(`T_${i}`, i < 12 ? 6000 : 1500))
      writeFileSync(path.join(folder, "reviews", `T_${i}.json`), JSON.stringify({ id: `T_${i}`, champion: "MonkeyKing" }))
    }
    updateHabits(studied(2))
    const { games, habits } = load("profile.json")
    assert.equal(games, 15)
    assert.deepEqual(habits.good, [])
    assert.equal(habits.better[0].evidence, "**12 of 15** deaths came alone against two or more. That's 80%, against 20% for Challenger junglers.")
  })

  it("count the last 50 games, also ones without a review, and none of them as studied", () => {
    const ids = Array.from({ length: 60 }, (_, i) => `S_${i}`)
    // Alone in the ten oldest only. The reviewed games are older still.
    ids.forEach((id, i) => saveGame(saved(id, i < 10 ? 6000 : 1500, (i + 1) * 3600e3)))
    // One that was reviewed too still counts once.
    writeFileSync(path.join(folder, "reviews", "S_59.json"), JSON.stringify({ id: "S_59", champion: "MonkeyKing" }))
    writeFileSync(path.join(folder, "own-games.json"), JSON.stringify({ puuid: "p1", ids }))
    writeFileSync(path.join(folder, "players.json"), JSON.stringify([{ puuid: "someone else" }]))
    updateHabits(studied(2))
    const { games, habits } = load("profile.json")
    assert.equal(games, 50)
    assert.match(habits.good[0].evidence, /^\*\*0 of 50\*\* deaths came alone/)
    assert.equal(studiedReads().length, 0)
  })

  it("keep what's usual until it's old, or something is counted in another way", () => {
    const now = Date.now()
    const day = 24 * 60 * 60e3
    updateHabits()
    assert.equal(load("typical.json").habits.alone.n, 300, "no studied games were read again")
    assert.equal(isFresh(load("typical.json"), now), true)
    assert.equal(isFresh(load("typical.json"), now + 8 * day), false)
    assert.equal(isFresh({ ...load("typical.json"), counted: "older" }, now), false)
    assert.equal(isFresh(null, now), false)
  })
})
