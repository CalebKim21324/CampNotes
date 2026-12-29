// Tests the voice agent's tools against the data files themselves. No stats are written down here, since the data
// changes every patch: cases that depend on it pick their champion by rule, and names are only expected to be listed
// if they are today. Run with: node --experimental-strip-types --no-warnings --test scripts/voice/tools.test.mjs
import "./alias.mjs"

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"

const { voiceData } = await import("@/lib/voice/data")
const { FEW_GAMES, createVoiceTools, voiceClientTools } = await import("@/lib/voice/tools")

const read = (file) => JSON.parse(readFileSync(new URL(`../../data/${file}`, import.meta.url), "utf8"))
const soloq = read("soloq.json")
const names = Object.values(read("champions.json").champions).map((c) => c.name)

const LETTERS = ["S", "A", "B", "C", "D"]
const raw = soloq.champions.filter((c) => names.includes(c.name)).sort((a, b) => a.rank - b.rank)
const listed = new Set(raw.map((c) => c.name))
const others = names.filter((n) => !listed.has(n))
const inTier = (letter) => raw.filter((c) => LETTERS[c.tier - 1] === letter)

// Built here rather than taken from lib/voice/data.ts, which has a test of its own.
const data = {
  patch: soloq.patch,
  region: soloq.region,
  rank: soloq.rank,
  games: soloq.games,
  champions: raw.map((c) => ({ ...c, tier: LETTERS[c.tier - 1] })),
  others,
}
const tools = createVoiceTools(data)
const handlers = voiceClientTools(data)
const source = `${soloq.region} solo queue, ${soloq.rank}`

/** The champion a name was taken for, listed or not, or null. */
const heardAs = (name) => {
  const r = tools.get_champion({ name })
  return r.found ? r.champion.name : (r.name ?? null)
}
/** A made-up tier list, for cases today's data may not have. */
const withRows = (...rows) =>
  createVoiceTools({
    ...data,
    champions: rows.map((r, i) => ({
      tier: "S", rank: i + 1, winRate: 50, pickRate: 5, banRate: 5, games: 1000, ...r,
    })),
    others: [],
  })

test("what the page is given matches the data files", () => {
  const { champions, others: unlisted, ...rest } = voiceData
  assert.deepEqual(rest, { patch: soloq.patch, region: soloq.region, rank: soloq.rank, games: soloq.games })
  assert.deepEqual(champions, raw.map(({ name, tier, rank, winRate, pickRate, banRate, games }) => ({
    name, tier: LETTERS[tier - 1], rank, winRate, pickRate, banRate, games,
  })))
  assert.ok(others.length > 0)
  assert.deepEqual([...unlisted].sort(), [...others].sort())
})

test("every listed champion is found by name, with the numbers in the data file", () => {
  assert.ok(raw.length > 0)
  for (const c of raw) {
    const r = tools.get_champion({ name: c.name })
    assert.equal(r.found, true, c.name)
    assert.equal(r.patch, soloq.patch)
    assert.equal(r.source, source)
    const { few_games_warning, ...row } = r.champion
    assert.deepEqual(row, {
      name: c.name,
      tier: LETTERS[c.tier - 1],
      rank: c.rank,
      win_rate: Number(c.winRate.toFixed(1)),
      pick_rate: Number(c.pickRate.toFixed(1)),
      ban_rate: Number(c.banRate.toFixed(1)),
      games: c.games,
    })
    assert.equal(few_games_warning !== undefined, c.games < 500, c.name)
  }
})

test("every unlisted champion is named, and never answered with a jungler's numbers", () => {
  assert.ok(others.length > 0)
  for (const name of others) {
    for (const asked of [name, name.toUpperCase(), `${name} jungle`, `the champion ${name}`]) {
      const r = tools.get_champion({ name: asked })
      assert.equal(r.found, false, asked)
      assert.equal(r.reason, "not_in_jungle_data", asked)
      assert.equal(r.name, name, asked)
      assert.ok(r.message.includes(name) && r.message.includes(soloq.patch), r.message)
    }
  }
})

const NICKNAMES = {
  "J4": "Jarvan IV", "Jarvan": "Jarvan IV", "Jarvan 4": "Jarvan IV", "Jarvan the 4th": "Jarvan IV", "Kha": "Kha'Zix",
  "K6": "Kha'Zix", "Yi": "Master Yi", "Fiddle": "Fiddlesticks", "Mundo": "Dr. Mundo", "Doctor Mundo": "Dr. Mundo",
  "WW": "Warwick", "Monkey King": "Wukong", "MonkeyKing": "Wukong", "Wu": "Wukong", "Bel Veth": "Bel'Veth",
  "Cho": "Cho'Gath", "Xin": "Xin Zhao", "Lee": "Lee Sin", "Noc": "Nocturne", "Hec": "Hecarim", "Eve": "Evelynn",
  "Nid": "Nidalee", "Voli": "Volibear", "Sej": "Sejuani", "Rek": "Rek'Sai", "Nunu": "Nunu & Willump",
  "Nunu and Willump": "Nunu & Willump", "Panth": "Pantheon", "Ez": "Ezreal", "MF": "Miss Fortune", "TF": "Twisted Fate",
  "Kane": "Kayn", "Cain": "Kayn", "Kass": "Kassadin", "Mumu": "Amumu", "Cait": "Caitlyn", "Morde": "Mordekaiser", "Asol": "Aurelion Sol", "Vlad": "Vladimir",
}
test("nicknames", () => {
  for (const [nickname, name] of Object.entries(NICKNAMES)) assert.equal(heardAs(nickname), name, nickname)
})

const MISHEARD = {
  "belle vest": "Bel'Veth", "bell vet": "Bel'Veth", "bel vet": "Bel'Veth", "cars 6": "Kha'Zix", "kazix": "Kha'Zix",
  "ka zicks": "Kha'Zix", "see on": "Sion", "scion": "Sion", "Zion": "Sion", "the ego": "Viego", "via go": "Viego",
  "gray vs": "Graves", "greaves": "Graves", "jar van the fourth": "Jarvan IV", "jarvin four": "Jarvan IV",
  "woo kong": "Wukong", "wu kang": "Wukong", "zin jao": "Xin Zhao", "shin zhao": "Xin Zhao", "reck sigh": "Rek'Sai",
  "rexai": "Rek'Sai", "lily a": "Lillia", "zira": "Zyra", "talen": "Talon", "brier": "Briar", "hecka rim": "Hecarim",
  "master e": "Master Yi", "chow gath": "Cho'Gath", "shako": "Shaco", "shy vana": "Shyvana", "alise": "Elise",
  "echo": "Ekko", "silas": "Sylas", "kain": "Kayn", "fiddle sticks": "Fiddlesticks", "talia": "Taliyah",
  "war wick": "Warwick", "zack": "Zac", "kiana": "Qiyana", "Chiana": "Qiyana", "Shiana": "Qiyana", "evelyn": "Evelynn", "oodeer": "Udyr", "li sin": "Lee Sin",
  "dr mondo": "Dr. Mundo", "sejwani": "Sejuani", "na fury": "Naafiri", "volley bear": "Volibear", "nita lee": "Nidalee",
  "jace": "Jayce", "tee mo": "Teemo", "a trox": "Aatrox", "ramus": "Rammus", "scar ner": "Skarner", "gragus": "Gragas",
  "malf fight": "Malphite", "jacks": "Jax", "ari": "Ahri", "a cali": "Akali", "cait lin": "Caitlyn", "vain": "Vayne",
  "kale": "Kayle", "victor": "Viktor", "tom kench": "Tahm Kench",
}
test("names as speech recognition writes them", () => {
  for (const [heard, name] of Object.entries(MISHEARD)) assert.equal(heardAs(heard), name, heard)
})

test("filler words, case, accents and punctuation don't matter", () => {
  for (const asked of ["the champion Wukong", "Wukong jungle", "WUKONG", " wukong. ", "Wukong's", "Wúkong", "wukong?"]) {
    assert.equal(heardAs(asked), "Wukong", asked)
  }
  for (const asked of ["khazix", "Kha’Zix", "Kha-Zix", "KHA ZIX"]) assert.equal(heardAs(asked), "Kha'Zix", asked)
})

test("a champion named inside a longer phrase is offered first, not picked", () => {
  const offers = (name) => {
    const r = tools.get_champion({ name })
    assert.equal(r.found, false, name)
    assert.ok(r.close_matches.length <= 3, name)
    for (const match of r.close_matches) assert.ok(listed.has(match) && r.message.includes(match), `${name}: ${match}`)
    return r.close_matches
  }
  const phrases = {
    "top Darius": ["Darius"], "AP Shaco": ["Shaco"], "red Kayn": ["Kayn"], "is Vi good": ["Vi"], "is Zack good": ["Zac"],
    "Vi or Zac": ["Vi", "Zac"], "Zac or Vi": ["Zac", "Vi"], "Ahri or Vi": ["Vi"], "Jarvan IV or Vi": ["Jarvan IV", "Vi"],
    // Both sound more like someone else as a whole (Rek'Sai, Kindred) than like the names in them.
    "red Zac": ["Zac"], "Kayn or Zed": ["Kayn", "Zed"],
  }
  for (const [asked, inIt] of Object.entries(phrases)) {
    const want = inIt.filter((name) => listed.has(name))
    assert.deepEqual(offers(asked).slice(0, want.length), want, asked)
  }
  for (const name of others) assert.ok(!offers(`so is ${name} any good right now`).includes(name))
  for (const { name } of raw) assert.equal(offers(`so is ${name} any good right now`)[0], name)
})

test("short names are told apart", () => {
  for (const name of ["Vi", "Zed", "Zac", "Jax", "Lux", "Zoe", "Vex", "Mel"]) assert.equal(heardAs(name), name)
  // One letter from a jungler, so they must not become one.
  for (const word of ["max", "lax", "zen", "tax", "zap", "red", "vo", "be", "v"]) {
    assert.equal(tools.get_champion({ name: word }).found, false, word)
  }
})

test("other words and names never become a jungler", () => {
  const words =
    "Bananaman Gandalf Pikachu Batman Mario Luigi Zelda Naruto Shrek Thanos Venom Genji Tracer Pudge Gekko Reyna Cypher " +
    "Faker Canyon Oliver Kevin Jason Marcus Sarah Alice Lion Dragon Baron Herald Gromp Krugs Raptors Smite Scuttle " +
    "jungle help hello champion support carry tier list patch best worst everyone nobody nothing something anything " +
    "yes no what who which when me you they them it banana pizza weather capital France president music football " +
    "corner order pattern theme matrix copy under wrong quick break session video every action working side data"
  for (const word of words.split(" ")) {
    const r = tools.get_champion({ name: word })
    assert.equal(r.found, false, `${word} became ${r.champion?.name}`)
  }
  const made = tools.get_champion({ name: "Bananaman" })
  assert.equal(made.reason, "unknown_champion")
  assert.deepEqual(made.close_matches, [])
  assert.ok(made.message.includes("Bananaman"))
})

test("a name with one letter missing or doubled never gets another jungler's numbers", () => {
  for (const name of names) {
    // From the second letter on: without its first, Riven really is closer to Ivern.
    for (let i = 1; i < name.length; i++) {
      for (const typo of [name.slice(0, i) + name.slice(i + 1), name.slice(0, i + 1) + name.slice(i)]) {
        const r = tools.get_champion({ name: typo })
        assert.ok(!r.found || r.champion.name === name, `${typo} (${name}) became ${r.champion?.name}`)
      }
    }
  }
})

test("a champion the data has never heard of isn't mistaken for a jungler", () => {
  // As if every unlisted champion were newer than data/champions.json.
  const blind = createVoiceTools({ ...data, others: [] })
  for (const name of others) {
    const r = blind.get_champion({ name })
    assert.equal(r.found, false, `${name} became ${r.champion?.name}`)
    assert.equal(r.reason, "unknown_champion")
  }
})

test("an unclear name offers up to three listed junglers and says so", () => {
  let offered = 0
  for (const asked of ["casics", "ivan", "ranger", "talent", "sedge wani", "Tally", "Zane"]) {
    const r = tools.get_champion({ name: asked })
    assert.equal(r.found, false, asked)
    assert.equal(r.asked, asked)
    assert.ok(r.close_matches.length <= 3)
    for (const name of r.close_matches) {
      assert.ok(listed.has(name), name)
      assert.ok(r.message.includes(name), r.message)
      offered++
    }
  }
  assert.ok(offered > 0)
})

test("two champions too alike to choose between are both offered", () => {
  const twins = withRows({ name: "Marlo" }, { name: "Marla" })
  const r = twins.get_champion({ name: "Marle" })
  assert.equal(r.found, false)
  assert.deepEqual([...r.close_matches].sort(), ["Marla", "Marlo"])
  assert.equal(twins.get_champion({ name: "Marla" }).champion.name, "Marla")
})

test("tier list: every tier, however it's written", () => {
  for (const letter of LETTERS) {
    const want = inTier(letter)
    for (const tier of [letter, letter.toLowerCase(), `${letter} tier`, `${letter}-Tier`, `tier ${letter}`, `the ${letter} tier junglers`]) {
      const r = tools.get_tier_list({ tier, limit: 10 })
      assert.equal(r.tier, letter, tier)
      assert.equal(r.total, want.length, tier)
      assert.deepEqual(r.champions.map((c) => c.name), want.slice(0, 10).map((c) => c.name), tier)
    }
  }
})

test("tier list: no tier is the whole list, best first, five at a time", () => {
  for (const params of [undefined, null, {}, { tier: "" }, { tier: null }, { tier: "all" }, { tier: "All tiers" }]) {
    const r = tools.get_tier_list(params)
    assert.equal(r.tier, "all")
    assert.equal(r.total, raw.length)
    assert.equal(r.patch, soloq.patch)
    assert.equal(r.source, source)
    assert.deepEqual(r.champions.map((c) => c.rank), raw.slice(0, 5).map((c) => c.rank))
  }
  const shuffled = createVoiceTools({ ...data, champions: [...data.champions].reverse() })
  assert.deepEqual(shuffled.get_tier_list({}), tools.get_tier_list({}))
})

test("tier list: limits are kept between 1 and 10", () => {
  const sizes = [[1, 1], [3, 3], [10, 10], [11, 10], [1e9, 10], [Infinity, 10], [0, 1], [-4, 1], [2.9, 2], ["3", 3], ["lots", 5], [NaN, 5], [null, 5], [{}, 5]]
  for (const [limit, size] of sizes) {
    assert.equal(tools.get_tier_list({ limit }).champions.length, Math.min(size, raw.length), String(limit))
  }
})

test("tier list: a tier that doesn't exist is an error, not an empty list", () => {
  for (const tier of ["F", "Z tier", "S+", "best", 1, "S and A"]) {
    assert.deepEqual(tools.get_tier_list({ tier }), { error: "unknown_tier", asked: String(tier), valid_tiers: LETTERS })
  }
})

test("percentages are rounded to one decimal", () => {
  const { champion } = withRows({ name: "Vi", winRate: 50.05, pickRate: 9.96, banRate: 0.04 }).get_champion({ name: "Vi" })
  // The site shows toFixed(1), which rounds some halves down (50.05 is stored a hair under), so the agent must too.
  assert.equal(champion.win_rate.toFixed(1), (50.05).toFixed(1))
  assert.equal(champion.pick_rate, 10)
  assert.equal(champion.ban_rate, 0)
})

test("few games: the warning starts below 500 and gives the margin", () => {
  assert.equal(FEW_GAMES, 500)
  const at = (games) => withRows({ name: "Vi", games }).get_champion({ name: "Vi" }).champion.few_games_warning
  assert.equal(at(501), undefined)
  assert.equal(at(500), undefined)
  assert.match(at(499), /\b499 games\b.*\b4 points\b/)
  assert.match(at(100), /\b100 games\b.*\b10 points\b/)

  const rarest = raw.reduce((a, b) => (b.games < a.games ? b : a))
  const row = tools.get_champion({ name: rarest.name }).champion
  if (rarest.games < 500) assert.ok(row.few_games_warning.includes(String(rarest.games)))
  const played = raw.reduce((a, b) => (b.games > a.games ? b : a))
  if (played.games >= 500) assert.ok(!("few_games_warning" in tools.get_champion({ name: played.name }).champion))
})

test("compare: the gap agrees with the two numbers spoken", () => {
  const one = (n) => Number(n.toFixed(1))
  for (const x of raw) {
    for (const y of raw) {
      if (x === y) continue
      const { a, b, comparison } = tools.compare_champions({ a: x.name, b: y.name })
      assert.equal(a.champion.name, x.name)
      assert.equal(b.champion.name, y.name)
      const [wx, wy] = [one(x.winRate), one(y.winRate)]
      assert.deepEqual(comparison, {
        better_rank: x.rank < y.rank ? x.name : y.name,
        higher_win_rate: wx === wy ? null : wx > wy ? x.name : y.name,
        win_rate_gap: one(Math.abs(wx - wy)),
        more_games: x.games === y.games ? null : x.games > y.games ? x.name : y.name,
      })
    }
  }
})

test("compare: level numbers, a missing side, and the same champion twice", () => {
  const level = withRows({ name: "Vi", winRate: 50.01 }, { name: "Zac", winRate: 50.04 }).compare_champions({ a: "Zac", b: "Vi" })
  assert.deepEqual(level.comparison, { better_rank: "Vi", higher_win_rate: null, win_rate_gap: 0, more_games: null })

  const half = tools.compare_champions({ a: raw[0].name, b: others[0] })
  assert.equal(half.a.found, true)
  assert.equal(half.b.reason, "not_in_jungle_data")
  assert.ok(!("comparison" in half))

  const same = tools.compare_champions({ a: raw[0].name, b: raw[0].name.toLowerCase() })
  assert.equal(same.a.found && same.b.found, true)
  assert.ok(!("comparison" in same))
})

test("garbage from the model never throws and never finds a champion", () => {
  const junk = [undefined, null, "", "   ", 0, 7, NaN, true, [], {}, ["Vi"], { name: "Vi" }, "?!", "🐒", "constructor", "__proto__", "toString", "x".repeat(100_000), "Vi ".repeat(50_000)]
  for (const value of junk) {
    const params = { name: value, tier: value, limit: value, a: value, b: value }
    for (const [tool, handler] of Object.entries(handlers)) {
      for (const input of [params, value]) {
        const answer = handler(input)
        assert.equal(typeof answer, "string", tool)
        assert.ok(answer.length < 5000, `${tool} echoed a runaway value`)
        JSON.parse(answer)
      }
    }
    assert.equal(tools.get_champion(params).found, false, String(value).slice(0, 20))
  }
})

test("client tools answer the same as the tools, as JSON", () => {
  assert.deepEqual(Object.keys(handlers), ["get_tier_list", "get_champion", "compare_champions"])
  const [a, b] = raw.map((c) => c.name)
  assert.deepEqual(JSON.parse(handlers.get_tier_list({ tier: "S" })), tools.get_tier_list({ tier: "S" }))
  assert.deepEqual(JSON.parse(handlers.get_champion({ name: a })), tools.get_champion({ name: a }))
  assert.deepEqual(JSON.parse(handlers.compare_champions({ a, b })), tools.compare_champions({ a, b }))
})
