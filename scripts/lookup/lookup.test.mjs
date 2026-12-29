// Run with: pnpm lookup:test. Riot IDs in and out of addresses, and an example player whose numbers agree with each other.
import "../voice/alias.mjs"
import assert from "node:assert/strict"
import { test } from "node:test"

const { parseRiotId, playerPath, riotIdFromPath, isRegion } = await import("@/lib/lookup/id")
const { example } = await import("@/lib/lookup/example")
const { contents } = await import("@/lib/fundamentals")
const { getChampion } = await import("@/lib/champions")
const { lookUp } = await import("@/lib/lookup/lookup")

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

test("the example player adds up", () => {
  const { rank, champions, games, habits } = example
  const sum = (list, of) => list.reduce((total, x) => total + of(x), 0)
  assert.ok(sum(champions, (c) => c.games) <= rank.wins + rank.losses)
  assert.ok(sum(champions, (c) => c.wins) <= rank.wins)
  assert.deepEqual([...champions].sort((a, b) => b.games - a.games), champions)
  assert.deepEqual([...games].sort((a, b) => b.start - a.start), games)
  for (const g of games) {
    const all = [...Object.values(g.comps.ours), ...Object.values(g.comps.theirs)]
    assert.equal(new Set(all).size, 10, `${g.id}: a champion twice`)
    for (const id of all) assert.ok(getChampion(id), id)
    assert.ok(champions.some((c) => c.id === g.champion), g.champion)
    assert.ok(g.build?.items.length, `${g.id} has no build`)
    for (const s of [g.score.total, ...g.score.parts.map((p) => p.score)]) assert.ok(s >= 1 && s <= 99)
  }
  const said = [...habits.better, ...habits.good].map((h) => h.evidence).join(" ")
  assert.ok(said.includes(`of ${sum(games, (g) => g.kda[1])}** deaths`))
  for (const [, count, of] of said.matchAll(/\*\*(\d+) of (\d+)\*\*/g)) assert.ok(Number(count) <= Number(of))
})

test("every habit links to a section of the fundamentals by its own title", () => {
  const titles = new Map(contents().flatMap((part) => part.entries.map((e) => [`/fundamentals#${e.id}`, e.title])))
  for (const { read } of [...example.habits.better, ...example.habits.good]) assert.equal(titles.get(read.href), read.label)
})

test("nobody is looked up before there's a key for it", async () => {
  assert.deepEqual(await lookUp("na", { name: "Klove", tag: "Caleb" }), { problem: "not-connected" })
})
