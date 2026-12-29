// Run with: pnpm lookup:test. Riot IDs in and out of addresses, and Caleb's own page. The games here are made up.
import "../voice/alias.mjs"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"

// His games only show on his own computer, which a local run with drafts on counts as.
process.env.SHOW_DRAFTS = "1"

const { parseRiotId, playerPath, riotIdFromPath, isRegion } = await import("@/lib/lookup/id")
const { championsOf } = await import("@/lib/lookup/champions")
const { examplesOf } = await import("@/lib/lookup/examples")
const { habitsIntro } = await import("@/lib/lookup/habits")
const { lookUp, lookUpGame } = await import("@/lib/lookup/lookup")
const { madeUp } = await import("@/lib/lookup/made-up")

test("reads a Riot ID the way people type and paste it", () => {
  const klove = { name: "Klove", tag: "Caleb" }
  for (const text of ["Klove#Caleb", "  Klove#Caleb ", "Klove # Caleb", "\u2066Klove\u2069#\u2066Caleb\u2069"]) assert.deepEqual(parseRiotId(text), klove, text)
  assert.deepEqual(parseRiotId("Hide on  bush#KR1"), { name: "Hide on bush", tag: "KR1" })
  assert.deepEqual(parseRiotId("사용자이름#KR1"), { name: "사용자이름", tag: "KR1" })
})

test("turns down what can't be a Riot ID", () => {
  for (const text of ["", "Klove", "Klove#", "#Caleb", "ab#NA1", "Klove#ab", "Klove#toolong", "Klove#a b c", "a#b#c", "seventeen letters#NA1", "Klove#N/A"])
    assert.equal(parseRiotId(text), null, text)
})

test("a player's address leads back to the same player", () => {
  for (const text of ["Klove#Caleb", "Hide on bush#KR1", "a-b-c#NA1", "사용자이름#KR1", "50% off?#NA1", "a/b/c#NA1"]) {
    const id = parseRiotId(text)
    const path = playerPath("na", id)
    assert.match(path, /^\/players\/na\/[^/?#]+$/)
    assert.deepEqual(riotIdFromPath(path.split("/").at(-1)), id, text)
  }
  for (const segment of ["Klove", "%E0%A4%A", "-NA1", "Klove-"]) assert.equal(riotIdFromPath(segment), null, segment)
  assert.ok(isRegion("na"))
  for (const region of ["euw", "toString", ""]) assert.equal(isRegion(region), false, region)
})

/** A made-up review, with only what a player's page needs. */
const review = (id, champion, win, kda, minutes, cs) => ({
  id, champion, foe: "Shaco", win, kda, duration: minutes * 60, start: id.length * 1000 + Number(id.at(-1)), video: null, comps: { ours: {}, theirs: {} },
  takeaways: [], curve: [{ m: 0, cs: 0 }, { m: minutes, cs }], score: null, build: null,
})
const REVIEWS = [
  review("NA1_1", "MonkeyKing", false, [2, 4, 2], 20, 100), review("NA1_2", "Naafiri", true, [5, 0, 5], 30, 180),
  review("NA1_3", "MonkeyKing", true, [8, 2, 6], 30, 150), review("NA1_4", "Naafiri", true, [1, 1, 1], 20, 120), review("NA1_5", "Zac", false, [0, 5, 1], 25, 90),
]
const HABITS = { games: 5, habits: { better: [{ title: "A", evidence: "B" }], good: [], compared: [{ label: "C", mine: "1", usual: "2" }] } }

/** A folder like .coach, for as long as `run` takes. */
async function onThisComputer(files, run) {
  const before = process.env.COACH_DIR
  const home = (process.env.COACH_DIR = mkdtempSync(path.join(tmpdir(), "campnotes-test-")))
  try {
    mkdirSync(path.join(home, "reviews"))
    for (const [name, content] of Object.entries(files)) writeFileSync(path.join(home, name), JSON.stringify(content))
    return await run(home)
  } finally {
    if (before === undefined) delete process.env.COACH_DIR
    else process.env.COACH_DIR = before
    rmSync(home, { recursive: true, force: true })
  }
}
const GAMES = Object.fromEntries(REVIEWS.map((r) => [`reviews/${r.id}.json`, r]))
const caleb = parseRiotId("Klove#Caleb")

test("champions: the most played first, then the one that won more, each over its games together", () => {
  assert.deepEqual(championsOf(REVIEWS), [
    { id: "Naafiri", games: 2, wins: 2, kda: 12, csPerMinute: 6 },
    { id: "MonkeyKing", games: 2, wins: 1, kda: 3, csPerMinute: 5 },
    { id: "Zac", games: 1, wins: 0, kda: 0.2, csPerMinute: 3.6 },
  ])
  assert.deepEqual(championsOf([]), [])
})

test("the example shows a game with a recording first, then the best and the worst of the others", () => {
  const game = (id, total, video = null) => ({ id, video, score: total === null ? null : { total } })
  const ids = (games) => examplesOf(games).map((g) => g.id)
  assert.deepEqual(ids([game("a", 40), game("b", 10), game("c", 60, {}), game("d", 95), game("e", 10), game("f", null)]), ["c", "d", "b"], "of two as bad, the newer one")
  assert.deepEqual(ids([game("a", 40), game("b", 60)]), ["a", "b"], "without a recording, the newest first")
  assert.deepEqual(ids([game("a", null)]), ["a"])
  assert.deepEqual(ids([]), [])
})

test("the line above the habits says how many games were counted, also when nothing came out of them", () => {
  const habit = [{ title: "A", evidence: "B" }]
  assert.equal(habitsIntro({ games: 40, better: habit, good: habit }), "What keeps coming back over the last 40 ranked jungle games: what to change, and what already works.")
  assert.equal(habitsIntro({ games: 40, better: [], good: habit }), "What keeps coming back over the last 40 ranked jungle games: what already works.")
  assert.match(habitsIntro({ games: 40, better: [], good: [] }), /^Nothing in the last 40 ranked jungle games stands out clearly .* no habit to name yet\.$/)
  assert.match(habitsIntro({ games: 1, better: [], good: [] }), /^Nothing in the last ranked jungle game stands out/)
})

test("Caleb's own page is made from his reviewed games", () =>
  onThisComputer({ ...GAMES, "profile.json": HABITS }, async () => {
    const { player } = await lookUp("na", caleb)
    assert.deepEqual(player.games.map((g) => g.id), ["NA1_5", "NA1_4", "NA1_3", "NA1_2", "NA1_1"])
    assert.deepEqual(player.habits, { games: 5, ...HABITS.habits })
    assert.equal(player.champions.length, 3)
    assert.ok(player.icon > 0, "his profile icon")
    assert.equal(player.peak.tier, "MASTER")
    assert.ok(player.peak.lp >= 240, "the peak, which is shown in place of the rank now")
    assert.deepEqual((await lookUp("na", { name: "KLOVE", tag: "caleb" })).player, player, "capitals don't matter")
    assert.equal((await lookUpGame("na", caleb, "NA1_3")).champion, "MonkeyKing")
    for (const id of ["NA1_9", "../profile", "NA1_3.json", ""]) assert.equal(await lookUpGame("na", caleb, id), null, id)
  }))

test("without habits written down, or without games", async () => {
  await onThisComputer(GAMES, async () => assert.deepEqual((await lookUp("na", caleb)).player.habits, { games: 0, better: [], good: [] }))
  await onThisComputer({}, async () => assert.deepEqual(await lookUp("na", caleb), { problem: "not-connected" }))
})

test("the made-up player can't be a real one, and their page adds up", async () => {
  assert.equal(parseRiotId(`${madeUp.id.name}#${madeUp.id.tag}`), null, "no account can have this name")
  const { default: data } = await import("@/data/champions.json", { with: { type: "json" } })
  for (const g of madeUp.games) {
    const teams = [...Object.values(g.comps.ours), ...Object.values(g.comps.theirs)]
    assert.equal(new Set(teams).size, 10, `${g.id}: ten different champions`)
    for (const id of teams) assert.ok(Object.keys(data.champions).some((known) => known.toLowerCase() === id.toLowerCase()), id)
    assert.deepEqual([g.comps.ours.JUNGLE, g.comps.theirs.JUNGLE], [g.champion, g.foe], g.id)
    const parts = g.score.parts.map((p) => p.score)
    assert.ok(Math.min(...parts) < g.score.total && g.score.total < Math.max(...parts), `${g.id}: the total is between its parts`)
    assert.match(g.takeaways[0], /^\*\*[^*]+\*\*/, "opens with what to do")
  }
  const starts = madeUp.games.map((g) => g.start)
  assert.deepEqual(starts, [...starts].sort((a, b) => b - a), "newest first")
  madeUp.games.slice(1).forEach((g, i) => assert.ok(g.start + g.duration * 1000 < madeUp.games[i].start, `${g.id} ended before the next one`))
  const counted = championsOf(madeUp.games.map((g) => ({ ...g, curve: [] })))
  assert.deepEqual(madeUp.champions.map(({ csPerMinute, ...c }) => c), counted.map(({ csPerMinute, ...c }) => c))
  assert.equal(madeUp.habits.games, madeUp.games.length)
  const rules = readFileSync(new URL("../../lib/fundamentals.ts", import.meta.url), "utf8")
  for (const { read } of [...madeUp.habits.better, ...madeUp.habits.good]) {
    const [page, id] = read.href.split("#")
    assert.equal(page, "/fundamentals")
    assert.ok(rules.includes(`id: "${id}",\n`) || rules.includes(`id: "${id}",\r\n`), `${read.href} is a section`)
    assert.ok(rules.includes(`title: "${read.label}"`), `${read.label} is its name`)
  }
})

test("nobody else is looked up before there's a key for it", () =>
  onThisComputer(GAMES, async () => {
    assert.deepEqual(await lookUp("na", { name: "Hide on bush", tag: "KR1" }), { problem: "not-connected" })
    assert.equal(await lookUpGame("na", { name: "Hide on bush", tag: "KR1" }, "NA1_3"), null)
  }))

test("his games never show anywhere but on his computer", () =>
  onThisComputer(GAMES, async (home) => {
    const code = `import "./scripts/voice/alias.mjs"
      const { lookUp, lookUpGame } = await import("@/lib/lookup/lookup")
      const id = { name: "Klove", tag: "Caleb" }
      console.log(JSON.stringify([await lookUp("na", id), await lookUpGame("na", id, "NA1_3")]))`
    const run = (env) => {
      const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(SHOW_DRAFTS|VERCEL|VERCEL_ENV|NODE_ENV|NODE_TEST_CONTEXT)$/.test(k)))
      const { stdout, stderr } = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { env: { ...clean, COACH_DIR: home, ...env }, encoding: "utf8" })
      assert.ok(stdout, stderr)
      return JSON.parse(stdout)
    }
    const nothing = [{ problem: "not-connected" }, null]
    assert.deepEqual(run({ NODE_ENV: "production" }), nothing, "the live site")
    assert.deepEqual(run({ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview" }), nothing, "a preview")
    assert.deepEqual(run({ NODE_ENV: "production", VERCEL: "1", SHOW_DRAFTS: "1" }), nothing, "Vercel with drafts on")
    assert.equal(run({ NODE_ENV: "production", SHOW_DRAFTS: "1" })[0].player?.games.length, 5, "a local build with drafts on")
  }))
