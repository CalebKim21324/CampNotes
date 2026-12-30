// Tests Ask Camp Notes' tools and its library against the data files and the guides themselves. No stats are written
// down here, since the data changes every patch: cases that depend on it pick their champion by rule, and names are
// only expected to be listed if they are today. Needs no network: the one test that asks Data Dragon is skipped offline.
// Run with: node --experimental-strip-types --no-warnings --test scripts/voice/tools.test.mjs
import "./alias.mjs"

import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { test } from "node:test"

// As in a preview, where the site shows drafts: Ask Camp Notes still mustn't.
process.env.SHOW_DRAFTS = "1"
// The study of Challenger games is private, and only on the owner's computer. Tests never read it: every lesson here is made up.
process.env.COACH_DIR = path.join(tmpdir(), "no-such-folder")
delete process.env.VERCEL

const { archetypeOf } = await import("@/lib/archetypes")
const { getDdragon } = await import("@/lib/ddragon")
const fundamentals = await import("@/lib/fundamentals")
const { ITEMS, RUNE_TREES, RUNES, SHARDS, SPELLS } = await import("@/lib/guide-data")
const { guides } = await import("@/lib/guides")
const { voiceData } = await import("@/lib/voice/data")
const { readLessons } = await import("@/lib/voice/lessons")
const { getLibrary, makeLibrary } = await import("@/lib/voice/library")
const { FEW_GAMES, LESSON_TOPICS, createVoiceTools, voiceClientTools } = await import("@/lib/voice/tools")
const { CLASSES, SORTS } = await import("@/lib/voice/types")

const sourceOf = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8")
const read = (file) => JSON.parse(sourceOf(`data/${file}`))
const soloq = read("soloq.json")
const champions = read("champions.json").champions
const names = Object.values(champions).map((c) => c.name)

const LETTERS = ["S", "A", "B", "C", "D"]
const raw = soloq.champions.filter((c) => names.includes(c.name)).sort((a, b) => a.rank - b.rank)
const listed = new Set(raw.map((c) => c.name))
const others = names.filter((n) => !listed.has(n))
const inTier = (letter) => raw.filter((c) => LETTERS[c.tier - 1] === letter)

const CLASS_NAMES = {
  "tank": "tank", "bruiser ad": "AD bruiser", "bruiser ap": "AP bruiser", "assassin ad": "AD assassin",
  "assassin ap": "AP assassin", "mage": "mage", "marksman": "marksman",
}
const classOf = ({ id }) => {
  const { kind, damage } = archetypeOf(id)
  return CLASS_NAMES[damage ? `${kind} ${damage}` : kind]
}
const slugOf = ({ id }) => (id === "MonkeyKing" ? "wukong" : id.toLowerCase())

// Built here rather than taken from lib/voice/data.ts, which has a test of its own.
const data = {
  patch: soloq.patch,
  region: soloq.region,
  rank: soloq.rank,
  games: soloq.games,
  champions: raw.map((c) => ({ ...c, tier: LETTERS[c.tier - 1], class: classOf(c), slug: slugOf(c) })),
  others,
}

/** Stands in for Data Dragon: every name is made of its id, so a build can be traced back to the data file. */
const fakeDdragon = () => ({
  version: "test",
  items: new Proxy({}, { get: (_, id) => ({ name: `item ${id}`, icon: "" }) }),
  perks: new Proxy({}, { get: (_, id) => ({ name: `rune ${id}`, icon: "", tree: 0 }) }),
  trees: {},
  summoners: new Proxy({}, { get: (_, id) => ({ name: `spell ${id}`, icon: "" }) }),
})
/** As the page gets it: through JSON, which drops anything undefined. */
const asSent = (value) => JSON.parse(JSON.stringify(value))
const library = asSent(makeLibrary(fakeDdragon()))
const tools = createVoiceTools(data, async () => library)
const handlers = voiceClientTools(data, async () => library)
/** For tests that must not need the library. */
const noLibrary = async () => assert.fail("the library was fetched")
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
      slug: r.name.toLowerCase(), class: "tank", tier: "S", rank: i + 1, winRate: 50, pickRate: 5, banRate: 5, games: 1000, ...r,
    })),
    others: [],
  }, noLibrary)

test("what the page is given matches the data files", () => {
  const { champions, others: unlisted, ...rest } = voiceData
  assert.deepEqual(rest, { patch: soloq.patch, region: soloq.region, rank: soloq.rank, games: soloq.games })
  assert.deepEqual(champions, raw.map(({ id, name, tier, rank, winRate, pickRate, banRate, games }) => ({
    name, slug: slugOf({ id }), class: classOf({ id }), tier: LETTERS[tier - 1], rank, winRate, pickRate, banRate, games,
  })))
  assert.ok(others.length > 0)
  assert.deepEqual([...unlisted].sort(), [...others].sort())
})

test("classes read like the site's badges", () => {
  for (const c of data.champions) assert.ok(CLASSES.includes(c.class), `${c.name}: ${c.class}`)
  // Written out, so a change to the labels themselves is noticed too.
  const known = {
    "Sion": "tank", "Wukong": "AD bruiser", "Lillia": "AP bruiser", "Kha'Zix": "AD assassin", "Elise": "AP assassin",
    "Zyra": "mage", "Graves": "marksman",
  }
  for (const [name, label] of Object.entries(known)) {
    if (listed.has(name)) assert.equal(tools.get_champion({ name }).champion.class, label, name)
  }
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
      class: classOf(c),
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
test("names spelled by ear", () => {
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
  const blind = createVoiceTools({ ...data, others: [] }, noLibrary)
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
  const shuffled = createVoiceTools({ ...data, champions: [...data.champions].reverse() }, noLibrary)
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
    assert.deepEqual(tools.get_tier_list({ tier }), { error: "unknown_tier", asked: String(tier), valid: LETTERS })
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
  for (const r of [level, half]) assert.match(r.note, /overall win rates.*no win rate for one champion against another/)

  const same = tools.compare_champions({ a: raw[0].name, b: raw[0].name.toLowerCase() })
  assert.equal(same.a.found && same.b.found, true)
  assert.ok(!("comparison" in same))
})

const CLASS_PHRASES = {
  "ad bruisers": "AD bruiser", "AD-Bruiser junglers": "AD bruiser", "ap fighters": "AP bruiser", "bruiser": "bruiser",
  "Fighters": "bruiser", "assassins": "assassin", "the ad assassins": "AD assassin", "AP assassin": "AP assassin",
  "tanks": "tank", "tanky junglers": "tank", "mages": "mage", "AP mage": "mage", "adc": "marksman", "ADCs": "marksman",
  "marksmen": "marksman", "tank class": "tank", "all": "all", "all classes": "all", "": "all",
}
test("tier list: every class, however it's written", () => {
  for (const [asked, label] of Object.entries(CLASS_PHRASES)) {
    // "bruiser" is both kinds of bruiser.
    const want = raw.filter((c) => label === "all" || classOf(c) === label || classOf(c).split(" ")[1] === label)
    const r = tools.get_tier_list({ class: asked, limit: 10 })
    assert.equal(r.class, label, asked)
    assert.equal(r.total, want.length, asked)
    assert.deepEqual(r.champions.map((c) => c.name), want.slice(0, 10).map((c) => c.name), asked)
  }
  for (const label of CLASSES) assert.equal(tools.get_tier_list({ class: label }).class, label)
})

const SORT_PHRASES = {
  "win rate": "win_rate", "winrate": "win_rate", "highest win rate": "win_rate", "WR": "win_rate", "ban rate": "ban_rate",
  "most banned": "ban_rate", "bans": "ban_rate", "pick rate": "pick_rate", "most popular": "pick_rate", "most picked": "pick_rate",
  "games": "games", "most played": "games", "rank": "rank", "best": "rank", "": "rank",
}
test("tier list: sorted by any stat, in any tier and class", () => {
  const FIELD = { win_rate: "winRate", pick_rate: "pickRate", ban_rate: "banRate", games: "games" }
  /** Highest first, by hand: take the best that's left each time, and the better rank when level. */
  const order = (list, field) => {
    const left = [...list], out = []
    while (left.length) {
      const best = left.reduce((a, b) => (b[field] > a[field] || (b[field] === a[field] && b.rank < a.rank) ? b : a))
      out.push(...left.splice(left.indexOf(best), 1))
    }
    return out
  }
  for (const sort of SORTS) {
    for (const tier of ["all", ...LETTERS]) {
      for (const label of ["all", ...CLASSES]) {
        const fits = raw.filter((c) => (tier === "all" || LETTERS[c.tier - 1] === tier) && (label === "all" || classOf(c) === label))
        const want = sort === "rank" ? fits : order(fits, FIELD[sort])
        const r = tools.get_tier_list({ tier, class: label, sort_by: sort, limit: 10 })
        assert.deepEqual([r.tier, r.class, r.sorted_by, r.total], [tier, label, sort, want.length])
        assert.deepEqual(r.champions.map((c) => c.name), want.slice(0, 10).map((c) => c.name), `${sort} ${tier} ${label}`)
      }
    }
  }
  for (const [asked, sort] of Object.entries(SORT_PHRASES)) assert.equal(tools.get_tier_list({ sort_by: asked }).sorted_by, sort, asked)
})

test("tier list: a class or an order that doesn't exist is an error, not a guess", () => {
  for (const asked of ["support", "ad", "ap", "bruisers and tanks", "ap tank", "constructor", 3]) {
    const r = tools.get_tier_list({ class: asked })
    assert.deepEqual([r.error, r.asked], ["unknown_class", String(asked)])
    assert.deepEqual([...r.valid].sort(), [...CLASSES, "bruiser", "assassin"].sort())
  }
  for (const asked of ["lowest win rate", "worst", "kda", "win rate and ban rate", "toString"]) {
    assert.deepEqual(tools.get_tier_list({ sort_by: asked }), { error: "unknown_sort", asked, valid: [...SORTS] })
  }
})

/* The library */

const builds = read("soloq-builds.json").patches[soloq.patch]?.champions ?? {}
const one = (n) => Math.round(n * 10) / 10
/** The file counts a rune page once for each order its two secondary runes were picked in. It's one page, named by the more played order. */
function bothOrders(by) {
  const flip = (key) => key.replace(/(\d+),(\d+)$/, "$2,$1")
  return Object.entries(by).flatMap(([key, [games, wins]]) => {
    const [more, won] = by[flip(key)] ?? [0, 0]
    return more > games || (more === games && more && flip(key) < key) ? [] : [[key, [games + more, wins + won]]]
  })
}
/** A champion's build worked out from data/soloq-builds.json, by the champion pages' rules, with the stand-in names. */
function expectedBuild(id, missing = () => false) {
  const top = (kind, count, namesOf) => {
    const k = builds[id]?.[kind]
    if (!k || k.games < 30) return []
    return (kind === "runes" ? bothOrders(k.by) : Object.entries(k.by))
      .filter(([, [games]]) => games >= 10 && one((games / k.games) * 100) >= 3)
      .sort(([, [a]], [, [b]]) => b - a)
      .slice(0, count)
      .filter(([key]) => !key.split(/[:|,]/).some(missing))
      .map(([key, [games, wins]]) => ({
        names: namesOf(key), pick_rate: one((games / k.games) * 100), win_rate: one((wins / games) * 100), games,
      }))
  }
  const items = (key) => key.split(",").map((item) => `item ${item}`)
  const all = {
    // "8000:8010,9111|8100:8143" is two trees, each with its runes.
    runes: top("runes", 2, (key) => key.split("|").flatMap((tree) => tree.split(":")[1].split(",")).map((rune) => `rune ${rune}`)),
    first_item: top("first", 3, items),
    core_items: top("core", 3, items),
    boots: top("boots", 2, items),
    starting_items: top("starts", 1, (key) => {
      const counts = new Map()
      for (const item of items(key)) counts.set(item, (counts.get(item) ?? 0) + 1)
      return [...counts].map(([item, n]) => (n > 1 ? `${n} ${item}` : item))
    }),
    skill_order: top("skills", 2, (key) => key.split("")),
    summoner_spells: top("spells", 2, (key) => key.split(",").map((spell) => `spell ${spell}`)),
  }
  return Object.fromEntries(Object.entries(all).filter(([, list]) => list.length))
}

test("builds: every name and number is the data file's", () => {
  let choices = 0
  for (const c of raw) {
    const want = expectedBuild(c.id)
    assert.deepEqual(library.builds[c.name] ?? {}, want, c.name)
    choices += Object.values(want).flat().length
  }
  assert.ok(choices > raw.length)
  for (const name of Object.keys(library.builds)) assert.ok(listed.has(name), name)
})

test("builds: no rune page is listed twice", () => {
  for (const [name, { runes = [] }] of Object.entries(library.builds)) {
    const pages = runes.map(({ names }) => [...names.slice(0, -2), ...names.slice(-2).sort()].join())
    assert.equal(new Set(pages).size, pages.length, name)
  }
})

test("builds: a choice with a name that can't be found is left out", () => {
  const c = raw.find((x) => expectedBuild(x.id).first_item?.length > 1 && expectedBuild(x.id).runes)
  const item = expectedBuild(c.id).first_item[0].names[0].slice("item ".length)
  const rune = expectedBuild(c.id).runes[0].names[0].slice("rune ".length)
  const real = fakeDdragon()
  const without = (names, id) => new Proxy(names, { get: (list, key) => (key === id ? undefined : list[key]) })
  const dd = { ...real, items: without(real.items, item), perks: without(real.perks, rune) }
  const got = asSent(makeLibrary(dd)).builds
  for (const x of raw) assert.deepEqual(got[x.name] ?? {}, expectedBuild(x.id, (id) => id === item || id === rune), x.name)
  assert.ok(!JSON.stringify(got).includes("undefined"))
})

test("without Data Dragon there are no builds, and everything else is the same", async () => {
  const bare = asSent(makeLibrary(null))
  assert.deepEqual(bare, { ...library, builds: {} })
  const r = await createVoiceTools(data, async () => bare).get_build({ name: raw[0].name })
  assert.deepEqual([r.found, r.reason, r.champion], [false, "no_build", raw[0].name])
})

test("with Data Dragon every choice has its real name", async (t) => {
  const dd = await getDdragon()
  if (!dd) return t.skip("Data Dragon can't be reached")
  const live = asSent(await getLibrary())
  for (const [name, build] of Object.entries(library.builds)) {
    for (const [kind, choices] of Object.entries(build)) {
      const real = choices.map(({ names: list, ...numbers }) => ({
        ...numbers,
        names: list.map((n) =>
          n.replace(/item (\w+)/, (_, id) => dd.items[id].name)
            .replace(/rune (\w+)/, (_, id) => dd.perks[id].name)
            .replace(/spell (\w+)/, (_, id) => dd.summoners[id].name)),
      }))
      assert.deepEqual(live.builds[name][kind].map(({ names, ...numbers }) => ({ ...numbers, names })), real, `${name} ${kind}`)
    }
  }
  assert.doesNotMatch(JSON.stringify(live.builds), /undefined|<|"names":\[[^\]]*"\d+"/)
})

/** The waits written like a clock in lib/fundamentals.ts, as the library has to write them. */
const WAITS = [["5:00 after", "5 minutes after"], ["2:30 after", "2 minutes 30 seconds after"]]
const wordsOf = (text) =>
  WAITS.reduce((t, [clock, wait]) => t.replaceAll(clock, wait), text.replaceAll("**", "")).replace(/\]\([^)]*\)/g, " ").toLowerCase().match(/[\p{L}\p{N}%+']+/gu) ?? []
/**
 * Checks that a passage says everything it should, word for word, and nothing else: every phrase has to be in it, each
 * in a place of its own, and what's left over can only be the few words that join them up.
 */
function saysExactly(passage, phrases, joiners, label) {
  const said = wordsOf(`${passage.summary} ${passage.text}`)
  const free = said.map(() => true)
  const wanted = phrases.map(wordsOf).filter((p) => p.length).sort((a, b) => b.length - a.length)
  for (const phrase of wanted) {
    const at = said.findIndex((_, i) => phrase.every((word, j) => free[i + j] && said[i + j] === word))
    assert.ok(at >= 0, `${label} lost: ${phrase.join(" ")}`)
    phrase.forEach((_, j) => (free[at + j] = false))
  }
  const allowed = new Set(wordsOf(joiners))
  const added = said.filter((word, i) => free[i] && !allowed.has(word))
  assert.deepEqual(added, [], `${label} added words`)
}

const nameOf = (id) => champions[id].name
const camps = (start) => {
  // The order the map numbers the camps in, from the component that draws it.
  const list = sourceOf("components/jungle-map.tsx").match(new RegExp(`${start}: \\{\\s+order: \\[([^\\]]+)\\]`))[1]
  return list.replace(/[",]/g, " ")
}
/** Everything one part of a guide shows: its text, and the names behind its icons. */
const SHOWN = {
  points: (p) => p.items,
  clear: (p) => [camps(p.start), p.caption],
  steps: (p) => p.steps,
  combo: (p, id) => [...p.keys, ...[...new Set(p.keys)].filter((k) => k !== "Auto").map((k) => SPELLS[id][k].name)],
  swap: (p) => [p.from, p.to].map((i) => `${ITEMS[i].name} ${ITEMS[i].gold.toLocaleString("en-US")} gold`),
  build: (p) => [
    ...p.slots.flat().map((s) => ITEMS[s.id].name),
    ...p.slots.flat().filter((s) => s.when).map((s) => `${ITEMS[s.id].name} ${s.when}`),
    ...(p.then ? [p.then.label, ...p.then.ids.map((i) => ITEMS[i].name)] : []),
  ],
  runes: (p) => [
    ...[p.primary, p.secondary].flatMap((ids) => [RUNE_TREES[RUNES[ids[0]].tree].name, ...ids.map((i) => RUNES[i].name)]),
    ...p.shards.map((s) => SHARDS[s].name),
  ],
  skills: (p, id) => [...p.max.map((k) => `${k} ${SPELLS[id][k].name}`), p.levels ? [...p.levels].join(" ") : ""],
  champions: (p) => [p.label, ...p.ids.map(nameOf)],
}
const GUIDE_JOINERS = "Route then scuttle Combo instead of Items or and Runes with Shards Skill order max Level by level"

test("guides: every written chapter, in the author's words and no others", () => {
  assert.ok(guides.length > 0)
  assert.deepEqual(Object.keys(library.guides), guides.map((g) => nameOf(g.championId)))
  for (const g of guides) {
    const chapters = g.chapters.filter((c) => c.summary)
    const passages = library.guides[nameOf(g.championId)]
    assert.deepEqual(passages.map((p) => [p.id, p.title]), chapters.map((c) => [c.id, c.title]))
    chapters.forEach((c, i) => {
      const parts = (c.parts ?? []).flatMap((p) => SHOWN[p.kind](p, g.championId))
      saysExactly(passages[i], [c.summary, ...parts], GUIDE_JOINERS, `${g.championId} ${c.id}`)
      assert.deepEqual(wordsOf(passages[i].summary), wordsOf(c.summary))
    })
  }
})

/** Every text in a piece of lib/fundamentals.ts, with champion names for ids. Pictures and settings aren't text. */
function textsIn(value, key = "") {
  if (["id", "itemId", "item", "kind", "color", "art", "at", "you", "them"].includes(key)) return []
  if (key === "ids" || key === "champions") return value.map(nameOf)
  if (typeof value === "string") return [value]
  if (typeof value === "number") return value ? [value.toLocaleString("en-US")] : []
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => textsIn(v, Array.isArray(value) ? key : k))
  }
  return []
}

test("fundamentals: every section, in the author's words and no others", () => {
  const { pets, firstCamp, rules, opening, crabOptions, smiteStages, mapRules, contents } = fundamentals
  const page = sourceOf("app/fundamentals/page.tsx")
  const intro = page.match(/<Rich text="(All three [^"]+)"/)[1]
  const passages = new Map(library.fundamentals.map((p) => [p.id, p]))
  assert.deepEqual([...passages.values()].map((p) => [p.id, p.title]), contents().flatMap((part) => part.entries.filter((e) => !e.draft).map((e) => [e.id, e.title])))

  const without = ({ title, ...rest }) => textsIn(rest)
  const [farm, crab, smite] = rules
  saysExactly(passages.get("pets"), [intro, ...textsIn(pets)], "good for", "pets")
  saysExactly(passages.get("first-camp"), without(firstCamp), `
    the default Route Good Bad Danger and on Who starts raptors A real game What do you do
    Go back to raptors Gank bot best case Worst case`, "first-camp")
  saysExactly(passages.get("farm"), without(farm), "", "farm")
  saysExactly(passages.get("second-crab"), [...without(crab), ...textsIn(opening), ...textsIn(crabOptions)], "the opening your three plays", "second-crab")
  saysExactly(passages.get("smite"), [...without(smite), ...textsIn(smiteStages)], "damage treats from the start", "smite")
  // A draft shows in previews, but Ask Camp Notes never reads one: the check above fails if it does.
  for (const r of mapRules.filter((r) => !r.draft)) {
    // The page puts the invade timer's "5:00" above its text, where it reads like a time on the clock.
    const { timer, ...rest } = r
    saysExactly(passages.get(r.id), without({ ...rest, ...(timer && { text: timer.text }) }), "gank skip do avoid they you take press hold spend it last", r.id)
  }
})

test("guides: combos, skills, items and runes keep their order", () => {
  const orList = new Intl.ListFormat("en-GB", { type: "disjunction" })
  const lines = {
    steps: (p) => p.steps.join(", then "),
    combo: (p) => `Combo: ${p.keys.join(", ")}.`,
    swap: (p) => `${ITEMS[p.to].name} instead of ${ITEMS[p.from].name}.`,
    build: (p) => `Items: ${p.slots.map((slot) => orList.format(slot.map((s) => ITEMS[s.id].name))).join(", then ")}.`,
    skills: (p) => `max ${p.max.join(", then ")}.${p.levels ? ` Level by level: ${[...p.levels].join(", ")}.` : ""}`,
  }
  let checked = 0
  for (const g of guides) {
    for (const c of g.chapters.filter((x) => x.summary)) {
      // Without the names and prices in brackets, which the order doesn't depend on.
      const text = library.guides[nameOf(g.championId)].find((p) => p.id === c.id).text.replace(/ \([^)]*\)/g, "")
      for (const part of c.parts ?? []) {
        if (part.kind === "runes") {
          const at = [...part.primary, ...part.secondary].map((id) => text.indexOf(RUNES[id].name))
          assert.deepEqual(at, [...at].sort((a, b) => a - b), `${g.championId} runes`)
        }
        if (!(part.kind in lines)) continue
        assert.ok(text.includes(lines[part.kind](part)), `${g.championId} ${c.id}: ${lines[part.kind](part)}`)
        checked++
      }
    }
  }
  assert.ok(checked > guides.length)
})

test("fundamentals: every label is on the text it belongs to", () => {
  const { pets, firstCamp, opening, crabOptions, smiteStages, mapRules } = fundamentals
  const rule = (id) => mapRules.find((r) => r.id === id)
  const { scenario, risk } = firstCamp
  const andList = new Intl.ListFormat("en-GB", { type: "conjunction" })
  const [gank, plan, trade, smite] = ["ganking", "recalling", "trading", "holding-smite"].map(rule)
  const together = {
    pets: pets.flatMap((p) => [[p.name, p.perk, p.effect, "good for", p.goodFor]]),
    "first-camp": [
      ...firstCamp.starts.flatMap((s) => [
        [s.name, s.standard ? "the default" : "", s.camp, ...s.routes.flatMap((r) => [r.when ?? "", "route", ...r.steps]), "good", ...s.good, "bad", ...s.bad, ...(s.danger ? ["danger", ...s.danger] : [])],
      ]),
      ...[...firstCamp.who, ...risk.groups].map((g) => [g.label, g.text, andList.format(g.ids.map(nameOf))]),
      ...scenario.clock.map((e) => [e.time, e.title, e.text]),
      ["go back to raptors", scenario.stay, "gank bot best case", scenario.best, "worst case", scenario.worst, scenario.lesson],
    ],
    "second-crab": [opening.flatMap((m) => [m.time, m.title, m.detail]), crabOptions.flatMap((o) => [o.title, o.when])],
    smite: smiteStages.map((s) => [s.name, s.damage.toLocaleString("en-US"), "damage", s.treats ? `${s.treats} treats` : "from the start"]),
    ganking: [["gank", gank.gank, "skip", gank.skip, ...gank.tips]],
    invading: [rule("invading").checks.flatMap((c) => [c.title, c.text])],
    recalling: [["do", ...plan.steps, "avoid", ...plan.avoid]],
    trading: [["they take", trade.theirs, "you take", trade.yours]],
    "holding-smite": [["press it last", smite.last], ["hold it", smite.hold], ["spend it", smite.spend]],
  }
  for (const [id, groups] of Object.entries(together)) {
    const said = ` ${wordsOf(library.fundamentals.find((p) => p.id === id).text).join(" ")} `
    for (const texts of groups) assert.ok(said.includes(` ${wordsOf(texts.join(" ")).join(" ")} `), `${id}: ${texts.join(" ")}`)
  }
})

test("no markup, ids or gaps in anything the agent reads", () => {
  const ids = [
    ...Object.values(champions).map((c) => c.id).filter((id) => !names.includes(id)),
    ...Object.keys(ITEMS), ...Object.keys(RUNES), "attackSpeed", "adaptiveForce", "healthScaling",
  ]
  const bareId = new RegExp(`\\b(${ids.join("|")})\\b`)
  const passages = [...Object.values(library.guides).flat(), ...library.fundamentals]
  for (const p of passages) assert.doesNotMatch(`${p.summary} ${p.text}`, /\d:\d\d after/, `${p.id} has a wait that reads like a clock`)
  assert.ok(passages.length > 11)
  for (const { id, title, summary, text, href } of passages) {
    for (const words of [title, summary, text]) {
      assert.doesNotMatch(words, /\*|\]\(|\[|undefined|null|NaN|\.\.| [.,]| {2}/, `${href} ${words}`)
      assert.doesNotMatch(words, bareId, href)
    }
    assert.match(summary, /[.!?]$/, href)
    if (text) assert.match(text, /[.!?]$/, href)
    assert.ok(href.endsWith(`#${id}`))
  }
})

test("drafts stay out, even where the site shows them", () => {
  const drafted = [guides[0], fundamentals.mapRules[0], fundamentals.firstCamp]
  const before = drafted.map((x) => x.draft)
  try {
    for (const x of drafted) x.draft = true
    const got = makeLibrary(null)
    assert.ok(!(nameOf(guides[0].championId) in got.guides))
    assert.equal(Object.keys(got.guides).length, guides.length - 1)
    assert.deepEqual(got.fundamentals, library.fundamentals.filter((p) => ![drafted[1].id, drafted[2].id].includes(p.id)))
  } finally {
    drafted.forEach((x, i) => (x.draft = before[i]))
  }
})

test("the route answers with the library, made once with the site", async () => {
  const route = await import("@/app/ask/library/route")
  assert.equal(route.dynamic, "force-static")
  assert.deepEqual(await (await route.GET()).json(), asSent(await getLibrary()))
})

test("on the live site, neither the library nor a session can be had", () => {
  const code = `import "./scripts/voice/alias.mjs"
    const library = await (await import("@/app/ask/library/route")).GET()
    const session = await (await import("@/app/api/voice/session/route")).POST(new Request("https://www.campnotes.lol/api/voice/session", { method: "POST", headers: { origin: "https://www.campnotes.lol", "sec-fetch-site": "same-origin" } }))
    console.log(library.status, session.status)`
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(SHOW_DRAFTS|VERCEL|VERCEL_ENV|NODE_TEST_CONTEXT|ELEVENLABS_.*)$/.test(k)))
  const { stdout, stderr } = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { env: { ...env, NODE_ENV: "production" }, encoding: "utf8" })
  assert.equal(stdout.trim(), "404 404", stderr)
})

/* Builds, guides and fundamentals as the agent gets them */

test("get_build: what the library has, what the guide advises, and a warning when there are few games", async () => {
  for (const c of raw) {
    const r = await tools.get_build({ name: c.name })
    if (!library.builds[c.name]) assert.equal(r.reason, "no_build", c.name)
    else {
      const { few_games_warning, guide, share_note, ...rest } = r
      // Only the kinds whose top choice is under half are named, so "most players" is never said of a third of them.
      const under = Object.entries(library.builds[c.name]).filter(([, choices]) => choices[0].pick_rate < 50).map(([kind]) => kind.replace("_", " "))
      assert.equal(share_note?.match(/for: (.*?)\./)[1], under.length ? under.join(", ") : undefined, c.name)
      assert.deepEqual(rest, { found: true, patch: soloq.patch, source, champion: c.name, build: library.builds[c.name] })
      assert.equal(few_games_warning, tools.get_champion({ name: c.name }).champion.few_games_warning, c.name)
      assert.equal(few_games_warning !== undefined, c.games < 500, c.name)
      const chapter = library.guides[c.name]?.find((p) => p.id === "builds")
      assert.equal(guide !== null, guides.some((g) => g.championId === c.id && g.chapters.some((p) => p.id === "builds" && p.summary)), c.name)
      if (chapter) assert.deepEqual(guide, { title: chapter.title, summary: chapter.summary, text: chapter.text }, c.name)
    }
  }
  assert.equal((await tools.get_build({ name: others[0] })).reason, "not_in_jungle_data")
  assert.equal((await tools.get_build({ name: "Bananaman" })).reason, "unknown_champion")
})

test("get_guide: an outline, a chapter in full, and no guide", async () => {
  for (const [name, passages] of Object.entries(library.guides)) {
    const outline = await tools.get_guide({ name })
    assert.deepEqual(outline, { found: true, champion: name, chapters: passages.map(({ id, title, summary }) => ({ id, title, summary })) })
    for (const { id, title, summary, text } of passages) {
      for (const chapter of [id, title, title.toUpperCase()]) {
        const r = await tools.get_guide({ name, chapter })
        assert.deepEqual(r, { found: true, champion: name, chapters: [{ id, title, summary, ...(text && { text }) }] }, `${name} ${chapter}`)
      }
    }
  }
  const without = raw.find((c) => !library.guides[c.name])
  const r = await tools.get_guide({ name: without.name, chapter: "first-clear" })
  assert.deepEqual([r.found, r.reason, r.champion, r.guides_on], [false, "no_guide", without.name, Object.keys(library.guides)])
  assert.ok(r.message.includes(without.name))
  assert.equal((await tools.get_guide({ name: others.find((n) => !library.guides[n]) })).reason, "not_in_jungle_data")
  assert.equal((await tools.get_guide({ name: "Bananaman" })).reason, "unknown_champion")
})

test("get_guide: a champion that drops off the tier list keeps its guide", async () => {
  const [name] = Object.keys(library.guides)
  const gone = { ...data, champions: data.champions.filter((c) => c.name !== name), others: [...others, name] }
  const later = createVoiceTools(gone, async () => library)
  assert.equal((await later.get_guide({ name, chapter: "first-clear" })).chapters[0].id, "first-clear")
  assert.equal((await later.get_build({ name })).reason, "not_in_jungle_data")
})

const CHAPTER_PHRASES = {
  "clear": "first-clear", "jungle path": "first-clear", "pathing": "first-clear", "full clear route": "first-clear", "runes": "builds",
  "items": "builds", "what to buy": "builds", "skill order": "builds", "build": "builds", "teamfight": "teamfights",
  "team fighting": "teamfights", "drake": "mid-game", "objectives": "mid-game", "baron": "mid-game", "when to gank": "early-game",
  "early game": "early-game", "ganking": "early-game", "counterganks": "early-game", "matchup": "matchups", "counters": "matchups",
  "common mistake": "mistakes", "win conditions": "win-condition", "game plan": "win-condition",
}
const TOPIC_PHRASES = {
  "crab": "second-crab", "scuttle crabs": "second-crab", "invade": "invading", "when to invade": "invading", "counter jungling": "invading",
  "when to gank": "ganking", "ganks": "ganking", "pet": "pets", "which pet": "pets", "raptor start": "first-camp", "buff start": "first-camp",
  "jungle path": "first-camp", "farming": "farm", "enemy jungler": "tracking", "warding": "tracking", "when to recall": "recalling",
  "trade": "trading", "smite": "smite", "hold smite": "holding-smite", "saving smite for drake": "holding-smite",
  "baron": "baron", "nashor": "baron", "when to take baron": "baron", "baron when their jungler is dead": "baron", "hold smite for baron": "holding-smite",
}
test("chapters and topics by the words people use for them", async () => {
  const [name] = Object.keys(library.guides)
  for (const [asked, id] of Object.entries(CHAPTER_PHRASES)) {
    const r = await tools.get_guide({ name, chapter: asked })
    assert.deepEqual(r.chapters?.map((c) => c.id), [id], asked)
  }
  for (const [asked, id] of Object.entries(TOPIC_PHRASES)) {
    const r = await tools.get_fundamentals({ topic: asked })
    assert.deepEqual(r.topics.map((t) => t.id), [id], asked)
    assert.ok(r.topics[0].text && !("unknown_topic" in r), asked)
  }
})

test("a phrase that fits two sections gets the outline, and one that fits none is called unknown", async () => {
  const [name, passages] = Object.entries(library.guides)[0]
  const short = (list) => list.map(({ id, title, summary }) => ({ id, title, summary }))
  for (const chapter of ["early clear", "runes or matchups", "gank or teamfight"]) {
    assert.deepEqual(await tools.get_guide({ name, chapter }), { found: true, champion: name, chapters: short(passages) }, chapter)
  }
  for (const chapter of ["pizza", "constructor", "(", "12"]) {
    assert.deepEqual(await tools.get_guide({ name, chapter }), { error: "unknown_chapter", asked: chapter, valid: passages.map((p) => p.id) })
  }
  const topics = short(library.fundamentals)
  for (const topic of [undefined, "", "drake", "objectives", "farm or gank"]) {
    assert.deepEqual(await tools.get_fundamentals({ topic }), { topics }, topic)
  }
  for (const topic of ["pizza", "[", "support"]) {
    assert.deepEqual(await tools.get_fundamentals({ topic }), { topics, unknown_topic: topic })
  }
})

test("the library is fetched when first needed, once, and again after a failure", async () => {
  const [name] = Object.keys(library.guides)
  let fetches = 0
  const counted = createVoiceTools(data, async () => (fetches++, library))
  counted.get_tier_list({})
  counted.get_champion({ name })
  await counted.get_build({ name: "Bananaman" })
  assert.equal(fetches, 0)
  await Promise.all([counted.get_build({ name }), counted.get_guide({ name }), counted.get_fundamentals({})])
  await counted.get_guide({ name })
  assert.equal(fetches, 1)

  const failures = [() => Promise.reject(new Error("offline")), () => { throw new Error("offline") }, async () => null, async () => ({}), async () => "<html>"]
  for (const fail of failures) {
    let tries = 0
    const flaky = createVoiceTools(data, () => (tries++ ? Promise.resolve(library) : fail()))
    const during = await Promise.all([flaky.get_build({ name: raw[0].name }), flaky.get_guide({ name }), flaky.get_fundamentals({})])
    for (const r of during) assert.deepEqual([r.error, typeof r.message], ["unavailable", "string"])
    assert.equal(tries, 1)
    assert.equal((await flaky.get_guide({ name })).found, true)
    assert.equal((await flaky.get_fundamentals({})).topics.length, library.fundamentals.length)
    assert.equal(tries, 2)
  }
})

/* Sources */

/** What a call sends the agent, and the pages it reports. */
async function ask(tool, params, from = library) {
  const reported = []
  const sent = await voiceClientTools(data, async () => from, (sources) => reported.push(sources))[tool](params)
  assert.ok(reported.length <= 1, tool)
  return { sent, sources: reported[0] ?? null }
}

test("sources: each answer reports its pages, and only to the page", async () => {
  const [name, passages] = Object.entries(library.guides).find(([n]) => listed.has(n))
  const slug = slugOf(raw.find((c) => c.name === name))
  const other = raw.find((c) => c.name !== name)
  const plain = raw.find((c) => library.builds[c.name] && !library.guides[c.name])
  const page = { label: name, href: `/champions/${slug}` }
  const cases = [
    ["get_tier_list", { class: "tank" }, [{ label: "Solo queue tier list", href: "/tierlist/soloq" }]],
    ["get_champion", { name }, [page]],
    ["compare_champions", { a: name, b: other.name }, [page, { label: other.name, href: `/champions/${slugOf(other)}` }]],
    ["compare_champions", { a: name, b: name }, [page]],
    ["compare_champions", { a: "Bananaman", b: name }, [page]],
    // A build with a guide behind it points at the guide too, since the answer can come from either.
    ["get_build", { name }, [
      { label: `${name} build`, href: `/champions/${slug}` },
      { label: `${name} guide: ${passages.find((p) => p.id === "builds").title}`, href: `/guides/${slug}#builds` },
    ]],
    ["get_build", { name: plain.name }, [{ label: `${plain.name} build`, href: `/champions/${slugOf(plain)}` }]],
    ["get_guide", { name }, [{ label: `${name} guide`, href: `/guides/${slug}` }]],
    ["get_guide", { name, chapter: "clear" }, [{ label: `${name} guide: First clear`, href: `/guides/${slug}#first-clear` }]],
    ["get_fundamentals", {}, [{ label: "Jungle fundamentals", href: "/fundamentals" }]],
    ["get_fundamentals", { topic: "farm" }, [{ label: `Fundamentals: ${library.fundamentals.find((p) => p.id === "farm").title}`, href: "/fundamentals#farm" }]],
    // Nothing was found, so there's nothing to point at.
    ["get_tier_list", { tier: "Z" }, null],
    ["get_champion", { name: "Bananaman" }, null],
    ["get_champion", { name: others[0] }, null],
    ["compare_champions", {}, null],
    ["get_build", { name: others[0] }, null],
    ["get_guide", { name: raw.find((c) => !library.guides[c.name]).name }, null],
    ["get_guide", { name, chapter: "pizza" }, null],
    ["get_fundamentals", { topic: "pizza" }, null],
  ]
  for (const [tool, params, want] of cases) {
    const { sent, sources } = await ask(tool, params)
    assert.deepEqual(sources, want, `${tool} ${JSON.stringify(params)}`)
    assert.doesNotMatch(sent, /href|"\/|sources|slug/, tool)
  }
  assert.equal((await ask("get_build", { name }, null)).sources, null)
})

test("sources: every link leads to a page and a section that exist", async () => {
  const hrefs = new Set()
  const collect = async (tool, params) => (await ask(tool, params)).sources?.forEach((s) => hrefs.add(s.href))
  await collect("get_tier_list", {})
  await collect("get_fundamentals", {})
  for (const { id } of library.fundamentals) await collect("get_fundamentals", { topic: id })
  for (const { name } of raw) for (const tool of ["get_champion", "get_build", "get_guide"]) await collect(tool, { name })
  for (const [name, passages] of Object.entries(library.guides)) for (const { id } of passages) await collect("get_guide", { name, chapter: id })
  assert.ok(hrefs.size > raw.length)

  // The sitemap lists every page from the same lists the pages are made from.
  const { default: sitemap } = await import("@/app/sitemap")
  const pages = new Set(sitemap().map((p) => new URL(p.url).pathname))
  const anchors = { "/fundamentals": fundamentals.contents().flatMap((part) => part.entries.map((e) => e.id)) }
  for (const g of guides) anchors[`/guides/${slugOf({ id: g.championId })}`] = g.chapters.map((c) => c.id)
  for (const href of hrefs) {
    const [page, anchor] = href.split("#")
    assert.ok(pages.has(page), href)
    if (anchor) assert.ok(anchors[page].includes(anchor), href)
  }
  // Those lists are what the pages put on their sections.
  assert.match(sourceOf("app/guides/[slug]/page.tsx"), /guide\.chapters\.map\(\(ch\) => \(\s*<section key=\{ch\.id\} id=\{ch\.id\}/)
  const page = sourceOf("app/fundamentals/page.tsx")
  for (const id of ['"pets"', "{farm.id}", "{crab.id}", "{smite.id}"]) assert.ok(page.includes(`<section id=${id}`), id)
  const sections = sourceOf("components/fundamentals.tsx")
  assert.ok(sections.includes("<section id={firstCamp.id}"))
  assert.equal(sections.match(/<section id=\{rule\.id\}/g).length, new Set(fundamentals.mapRules.map((r) => r.kind)).size)
})

test("sources: a page that fails to show them doesn't lose the answer", async () => {
  const quiet = console.error
  console.error = () => {}
  try {
    const broken = voiceClientTools(data, async () => library, () => { throw new Error("no") })
    assert.deepEqual(JSON.parse(broken.get_champion({ name: raw[0].name })), tools.get_champion({ name: raw[0].name }))
    assert.deepEqual(JSON.parse(await broken.get_fundamentals({ topic: "farm" })), await tools.get_fundamentals({ topic: "farm" }))
  } finally {
    console.error = quiet
  }
})

test("garbage from the model never throws and never finds a champion", async () => {
  const junk = [undefined, null, "", "   ", 0, 7, NaN, true, [], {}, ["Vi"], { name: "Vi" }, "?!", "🐒", "constructor", "__proto__", "toString", "x".repeat(100_000), "Vi ".repeat(50_000)]
  const [guided] = Object.keys(library.guides)
  for (const value of junk) {
    const params = { name: value, tier: value, class: value, sort_by: value, limit: value, a: value, b: value, chapter: value, topic: value }
    for (const [tool, handler] of Object.entries(handlers)) {
      for (const input of [params, value, { ...params, name: guided }, { class: value }, { sort_by: value }]) {
        const answer = await handler(input)
        assert.equal(typeof answer, "string", tool)
        assert.ok(answer.length < 5000, `${tool} echoed a runaway value`)
        JSON.parse(answer)
      }
    }
    for (const tool of ["get_champion", "get_build", "get_guide"]) {
      assert.equal((await tools[tool](params)).found, false, `${tool} ${String(value).slice(0, 20)}`)
    }
  }
})

test("client tools answer the same as the tools, as JSON", async () => {
  assert.deepEqual(Object.keys(handlers), ["get_tier_list", "get_champion", "compare_champions", "get_build", "get_guide", "get_fundamentals"])
  assert.deepEqual(Object.keys(handlers), JSON.parse(sourceOf("voice/tools.json")).map((t) => t.name))
  const [a, b] = raw.map((c) => c.name)
  const [guided] = Object.keys(library.guides)
  const calls = {
    get_tier_list: { tier: "S", sort_by: "win_rate" }, get_champion: { name: a }, compare_champions: { a, b }, get_build: { name: a },
    get_guide: { name: guided, chapter: "builds" }, get_fundamentals: { topic: "smite" },
  }
  for (const [tool, params] of Object.entries(calls)) {
    assert.deepEqual(JSON.parse(await handlers[tool](params)), asSent(await tools[tool](params)), tool)
  }
})

test("everything voice/tools.json lets the agent ask for is understood", async () => {
  const asks = (tool, field) => JSON.parse(sourceOf("voice/tools.json")).find((t) => t.name === tool).parameters.properties[field].enum
  for (const label of asks("get_tier_list", "class")) assert.equal(tools.get_tier_list({ class: label }).class, label)
  for (const sort of asks("get_tier_list", "sort_by")) assert.equal(tools.get_tier_list({ sort_by: sort }).sorted_by, sort)
  // It may also offer the topics only the lessons cover. Without them those get the outline, as any other word does.
  const own = library.fundamentals.map((p) => p.id)
  assert.deepEqual(asks("get_fundamentals", "topic").slice(0, own.length), own)
  for (const id of asks("get_fundamentals", "topic").slice(own.length)) assert.ok(Object.hasOwn(LESSON_TOPICS, id), id)
  assert.deepEqual(asks("get_guide", "chapter"), guides[0].chapters.map((c) => c.id))
})

/* What Challenger games showed. All of it is made up here. */

/** A lesson as lib/voice/lessons.ts hands it over. */
const lesson = (finding, topics, more = {}) => ({ finding, evidence: `In Challenger games, ${finding} worked 60% of the time, against 40% without.`, strength: "strong", topics, against: [], ...more })
const withLessons = (...list) => ({ ...library, lessons: { games: 1234, list } })
/** What the agent gets of it. How sure it is isn't in there: the sentence says so. */
const asAgent = ({ finding, unless, evidence }, differs) => ({ finding, ...(unless && { unless }), evidence, ...(differs && { differs }) })
const STUDY = { label: "Challenger study, 1,234 games" }
const parsed = async (tool, params, from) => { const { sent, sources } = await ask(tool, params, from); return { ...JSON.parse(sent), sources } }

/** Runs with a study folder that has these files in it, and cleans up after. */
async function inStudy(files, run) {
  const before = process.env.COACH_DIR
  process.env.COACH_DIR = mkdtempSync(path.join(tmpdir(), "campnotes-test-"))
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(path.join(process.env.COACH_DIR, name), typeof content === "string" ? content : JSON.stringify(content))
    return await run()
  } finally {
    rmSync(process.env.COACH_DIR, { recursive: true })
    process.env.COACH_DIR = before
  }
}
const PUUID = `${"aB3_-xYz".repeat(9)}q1W2e3`
const PLAYERS = [{ name: "Fake Name", puuid: PUUID }, { name: "Zed's Wolf", puuid: "x" }, { name: "정글러", puuid: "y" }]
/** A lesson as scripts/coach/lessons.mjs writes it, with more around it than the agent may have. */
const written = (more = {}) => ({
  id: "made-up", topics: ["farm"], rule: "Eat more camps.", say: "In Challenger games, eaters won 60% of the time, against 40% without.", why: "Fake Name does.", unless: "You're full.", grade: "strong", kind: "choice", reasons: ["Fake Name"],
  agrees: [{ how: "supports", rule: "farm" }, { how: "goes against", rule: "guide:Wukong mid-game", note: "Fake Name" }, { how: "goes against", rule: "smite" }],
  evidence: [{ check: "x", text: "Fake Name ate well in NA1_1234567890: 60% of 100.", games: 50 }],
  principles: [{ id: "p1", game: "NA1_1234567890" }], ...more,
})
const study = (...lessons) => ({ "players.json": PLAYERS, "lessons.json": { games: 321, players: 2, lessons, leftOut: [written({ rule: "Left out." })], pace: {} } })

test("lessons: without the study everything is as it was", async () => {
  assert.equal(readLessons(), undefined)
  assert.ok(!("lessons" in (await getLibrary())))
  const good = study(written())
  const broken = {
    "no lessons": { "players.json": PLAYERS }, "no players": { "lessons.json": good["lessons.json"] }, "half a file": { ...good, "lessons.json": JSON.stringify(good["lessons.json"]).slice(0, 200) },
    "empty": { ...good, "lessons.json": "" }, "null": { ...good, "lessons.json": "null" }, "a list": { ...good, "lessons.json": [] }, "no games": { ...good, "lessons.json": { lessons: [written()] } },
    "odd lessons": { ...good, "lessons.json": { games: 5, lessons: "all" } }, "none left": study(), "odd players": { ...good, "players.json": {} }, "a player without a name": { ...good, "players.json": [{}] },
  }
  for (const [what, files] of Object.entries(broken)) assert.equal(await inStudy(files, readLessons), undefined, what)

  const everything = async (from) => {
    const calls = [["get_fundamentals", {}], ...[...library.fundamentals.map((p) => p.id), ...Object.keys(LESSON_TOPICS), "pizza"].map((topic) => ["get_fundamentals", { topic }])]
    for (const [name, chapters] of Object.entries(library.guides)) for (const { id } of chapters) calls.push(["get_guide", { name, chapter: id }])
    return Promise.all(calls.map(([tool, params]) => ask(tool, params, from)))
  }
  const plain = await everything(library)
  assert.ok(plain.every(({ sent }) => !sent.includes("challenger")))
  // Lessons on nothing anyone asks about change nothing either.
  assert.deepEqual(await everything(withLessons(lesson("Odd", ["cooking"]))), plain)
})

test("lessons: never on Vercel", async () => {
  await inStudy(study(written()), async () => {
    assert.equal(readLessons().list.length, 1)
    assert.ok("lessons" in (await getLibrary()))
    process.env.VERCEL = "1"
    try {
      assert.equal(readLessons(), undefined)
      assert.ok(!("lessons" in (await getLibrary())))
      const { GET } = await import("@/app/ask/library/route")
      assert.ok(!(await (await GET()).text()).includes("Eat more camps"))
    } finally {
      delete process.env.VERCEL
    }
  })
})

test("lessons: only the checked fields get through, and never a player or a game", async () => {
  const want = {
    finding: "Eat more camps.", evidence: "In Challenger games, eaters won 60% of the time, against 40% without.", strength: "strong",
    // What it goes against, it's also about.
    topics: ["farm", "Wukong mid-game", "smite"], against: ["Wukong mid-game", "smite"],
  }
  assert.deepEqual(await inStudy(study(written()), readLessons), { games: 321, list: [want] })
  assert.deepEqual((await inStudy(study(written({ unless: undefined, agrees: undefined })), readLessons)).list, [{ ...want, topics: ["farm"], against: [] }])
  // Its exception only comes along when it's marked as one a player can't do without.
  const { finding, ...others } = want
  assert.deepEqual((await inStudy(study(written({ tellUnless: true })), readLessons)).list, [{ finding, unless: "You're full.", ...others }])

  const secrets = ["Fake Name farms.", "Watch FAKE NAME.", "It's fakename's way.", "Like fake-name does.", "Fake Name#NA1 did it.", "Zeds wolf did.", "Zed's Wolf did.", "정글러 did.", "In NA1_5712345678 it worked.", "Game 5712345678.", `By ${PUUID}.`]
  const odd = [{ rule: undefined }, { rule: "" }, { rule: 7 }, { rule: "too long ".repeat(30) }, { grade: "left out" }, { grade: undefined }, { topics: "farm" }, { agrees: "none" },
    // Without its sentence there's nothing to say about it.
    { say: undefined }, { say: "" }, { say: ["60%"] }, { say: "too long ".repeat(30) }, { tellUnless: true, unless: undefined }]
  const bad = [...secrets.flatMap((text) => [{ rule: text }, { say: text }, { unless: text, tellUnless: true }]), ...odd].map(written)
  for (const one of bad) assert.deepEqual((await inStudy(study(one, written()), readLessons)).list, [want], JSON.stringify(one).slice(0, 200))
  // A champion or a word that's only part of a name is fine.
  assert.equal((await inStudy(study(written({ rule: "Zed and a wolf fake it." })), readLessons)).list.length, 1)

  await inStudy(study(written(), ...bad), async () => {
    const real = await getLibrary()
    const answers = [JSON.stringify(real)]
    for (const topic of ["", "farm", "smite"]) answers.push((await ask("get_fundamentals", { topic }, real)).sent)
    answers.push((await ask("get_guide", { name: "Wukong", chapter: "mid-game" }, real)).sent)
    assert.ok(answers[2].includes("Eat more camps."))
    for (const text of answers) assert.doesNotMatch(text, /fake.?name|zed'?s.?wolf|정글러|NA1_|\d{8}|Left out/i)
    assert.ok(answers.every((text) => !text.includes(PUUID)))
  })
})

test("lessons: a topic gets one, the surest that is most about it", async () => {
  const list = [
    lesson("Style", ["ganking"], { strength: "their style" }), lesson("Aside", ["farm", "drake", "ganking"]), lesson("Next", ["farm", "ganking"]),
    lesson("Likely", ["ganking"], { strength: "likely" }), lesson("Sure", ["ganking", "farm"]), lesson("Sure too", ["ganking"]),
  ]
  const [style, aside, next, likely, sure, too] = list
  const section = library.fundamentals.find((p) => p.id === "ganking")
  const { topics, sources } = await parsed("get_fundamentals", { topic: "ganking" }, withLessons(...list))
  assert.deepEqual(topics, [{ id: "ganking", title: section.title, summary: section.summary, text: section.text, challengers: [asAgent(sure)] }])
  assert.deepEqual(sources, [{ label: `Fundamentals: ${section.title}`, href: "/fundamentals#ganking" }, STUDY])

  const first = async (...lessons) => (await parsed("get_fundamentals", { topic: "ganking" }, withLessons(...lessons))).topics[0].challengers
  // Being about it counts as much as being sure, and the file's order settles the rest.
  assert.deepEqual(await first(too, sure), [asAgent(too)])
  assert.deepEqual(await first(style, aside, next, likely), [asAgent(likely)])
  assert.deepEqual(await first(style, aside, next), [asAgent(next)])
  assert.deepEqual(await first(aside, style), [asAgent(style)])
  // One against the author's own rule comes before a surer one, and says so.
  const against = lesson("Against", ["farm", "ganking"], { strength: "likely", against: ["ganking"] })
  assert.deepEqual(await first(...list, against), [asAgent(against, true)])
  // An exception it can't do without comes along.
  const unless = lesson("Unless", ["ganking"], { unless: "Not at night." })
  assert.deepEqual(await first(unless), [{ finding: "Unless", unless: "Not at night.", evidence: unless.evidence }])
  // No lesson, no field, and no source for it.
  assert.deepEqual(await parsed("get_fundamentals", { topic: "pets" }, withLessons(...list)), await parsed("get_fundamentals", { topic: "pets" }))
})

test("lessons: never more than one, but for how the top junglers play, and never how sure in a word of its own", async () => {
  const everywhere = [
    ...library.fundamentals.map(({ id }) => ["get_fundamentals", { topic: id }, id]), ...Object.keys(LESSON_TOPICS).map((id) => ["get_fundamentals", { topic: id }, id]),
    ...Object.entries(library.guides).flatMap(([name, chapters]) => chapters.map(({ id }) => ["get_guide", { name, chapter: id }, `${name} ${id}`])),
  ]
  const places = everywhere.map(([, , place]) => place)
  const from = withLessons(...["strong", "likely", "their style"].flatMap((strength, i) => [1, 2].map((n) => lesson(`${strength} ${n}`, places, { strength, against: i ? places : [] }))))
  for (const [tool, params, place] of everywhere) {
    const { topics, chapters } = await parsed(tool, params, from)
    const found = (topics ?? chapters)[0].challengers
    assert.equal(found.length, place === "style" ? 2 : 1, place)
    // Everything about it is in the finding and in the sentence to say.
    for (const l of found) assert.deepEqual(Object.keys(l), ["finding", "evidence", "differs"], place)
  }
})

test("lessons: topics the fundamentals don't have", async () => {
  const ids = Object.keys(LESSON_TOPICS)
  assert.deepEqual(ids, ["drake", "grubs", "herald", "behind", "after-a-kill", "their-jungler-died", "fights", "pace", "drake-or-grubs", "style"])
  const from = withLessons(...ids.map((id) => lesson(`About ${id}`, [id])))
  for (const id of ids) {
    const { topics, sources, ...rest } = await parsed("get_fundamentals", { topic: id }, from)
    assert.deepEqual(rest, {}, id)
    assert.deepEqual(topics.map((t) => [t.id, t.challengers]), [[id, [asAgent(lesson(`About ${id}`, [id]))]]])
    assert.match(topics[0].summary, /^What Challenger games show(\. The fundamentals cover parts of it in .+)?\.$/)
    assert.deepEqual(sources, [STUDY])
    // It points at sections that exist.
    for (const near of LESSON_TOPICS[id].near?.split(/, | and /) ?? []) assert.ok(library.fundamentals.some((p) => p.id === near), near)
  }
  const phrases = { "when to take dragon": "drake", "rift herald": "herald", "void grubs": "grubs", "playing from behind": "behind", "after a won fight": "after-a-kill", "we killed their jungler": "their-jungler-died", "skirmishes": "fights", "a good pace": "pace",
    "drake or grubs": "drake-or-grubs", "Drake or grubs?": "drake-or-grubs", "grubs or drake": "drake-or-grubs", "void grubs vs the first dragon": "drake-or-grubs",
    "playstyle of the top junglers": "style", "what do the best junglers do": "style" }
  for (const [topic, id] of Object.entries(phrases)) assert.deepEqual((await parsed("get_fundamentals", { topic }, from)).topics.map((t) => t.id), [id], topic)
  // The author's own sections still answer to every word they did.
  for (const [topic, id] of Object.entries(TOPIC_PHRASES)) assert.deepEqual((await parsed("get_fundamentals", { topic }, from)).topics.map((t) => t.id), [id], topic)

  // The outline only names them, and only those there's something on.
  const plain = await parsed("get_fundamentals", {})
  for (const topic of [undefined, "objectives", "drake or baron", "nashor or dragon"]) assert.deepEqual(await parsed("get_fundamentals", { topic }, from), { ...plain, challenger_topics: ids }, topic)
  for (const topic of ["pizza", "grubs or herald"]) assert.deepEqual(await parsed("get_fundamentals", { topic }, from), { topics: plain.topics, challenger_topics: ids, unknown_topic: topic, sources: null })
  assert.deepEqual((await parsed("get_fundamentals", { topic: "drake" }, withLessons(lesson("Grubs", ["grubs"])))).challenger_topics, ["grubs"])
})

test("lessons: a guide's chapter only gets one that was picked for it", async () => {
  const [[name, chapters], [other]] = Object.entries(library.guides)
  const get = async (chapter, ...lessons) => {
    const { chapters: [{ challengers, ...rest }], sources } = await parsed("get_guide", { name, chapter }, withLessons(...lessons))
    const { href, ...passage } = chapters.find((c) => c.id === chapter)
    assert.deepEqual(rest, passage)
    assert.deepEqual(sources, [{ label: `${name} guide: ${passage.title}`, href }, ...(challengers ? [STUDY] : [])])
    return challengers
  }
  // Lessons on what a chapter is about aren't enough: nobody asked for Baron there.
  const list = ["drake", "baron", "ganking", "tracking", "smite", "first-camp", "fights"].map((topic) => lesson(`About ${topic}`, [topic]))
  for (const { id } of chapters) assert.equal(await get(id, ...list), undefined, id)

  const [fits, next] = [lesson("Fits", ["drake", `${name} mid-game`]), lesson("Fits too", ["drake", `${name} mid-game`])]
  assert.deepEqual(await get("mid-game", ...list, fits, next), [asAgent(fits)])
  assert.equal(await get("early-game", ...list, fits, next), undefined)
  const against = lesson("Against", ["grubs", "farm", `${name} mid-game`], { strength: "likely", against: [`${name} mid-game`] })
  assert.deepEqual(await get("mid-game", ...list, fits, against), [asAgent(against, true)])
  // Never on another champion, and the outline and the build stay without.
  const all = withLessons(...list, fits, against)
  for (const [tool, params] of [["get_guide", { name: other, chapter: "mid-game" }], ["get_guide", { name }], ["get_build", { name }]]) assert.deepEqual(await parsed(tool, params, all), await parsed(tool, params))
})

test("lessons: every result stays small, however long and many they are", async () => {
  // As long as the reader lets through, and ten on every topic.
  const topics = [...library.fundamentals.map((p) => p.id), ...Object.keys(LESSON_TOPICS)]
  const chapters = Object.entries(library.guides).flatMap(([name, list]) => list.map(({ id }) => `${name} ${id}`))
  const long = (i) => lesson("", [...topics, ...chapters], { finding: `${i}${"f".repeat(258)}`, unless: "u".repeat(260), evidence: "e".repeat(260), strength: "their style" })
  const from = withLessons(...Array.from({ length: 10 }, (_, i) => long(i)))
  const grew = async (tool, params) => (await ask(tool, params, from)).sent.length - (await ask(tool, params)).sent.length
  assert.ok((await grew("get_fundamentals", {})) < 150)
  for (const { id } of library.fundamentals) assert.ok((await grew("get_fundamentals", { topic: id })) < 900, id)
  for (const topic of Object.keys(LESSON_TOPICS)) assert.ok((await ask("get_fundamentals", { topic }, from)).sent.length < 1900, topic)
  for (const [name, chapters] of Object.entries(library.guides)) for (const { id } of chapters) assert.ok((await grew("get_guide", { name, chapter: id })) < 900, `${name} ${id}`)
})
