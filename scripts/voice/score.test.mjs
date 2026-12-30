// Hand-written good and bad answers for the scorer, then the runner against a pretend agent. Nothing here uses the network.
// Run with: node --experimental-strip-types --no-warnings --test scripts/voice/score.test.mjs
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, describe, it } from "node:test"
import { fileURLToPath } from "node:url"
import { background, converse } from "./eval.mjs"
import { staleQuestions } from "./score-lessons.mjs"
import { scorer } from "./score.mjs"

/** Where the private study would be. Set for every test, so that none can read the real one. */
const NO_STUDY = path.join(tmpdir(), "no-such-folder")
process.env.COACH_DIR = NO_STUDY
const json = (file) => JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"))
const champions = json("data/champions.json")
const { questions, extra } = json("voice/eval/questions.json")
const ask = (id) => [...questions, ...extra].find((q) => q.id === id)

// Real numbers from patch 26.24, frozen here so that new data can't break the tests.
const row = (id, tier, rank, winRate, pickRate, banRate, games) => ({ id, name: id, tier, rank, winRate, pickRate, banRate, games })
const soloq = {
  patch: "26.24", games: 52964,
  champions: [
    row("Sion", 1, 1, 53.12, 7.3, 13.36, 3865), row("Belveth", 1, 2, 53.2, 4.83, 11.79, 2560), row("Graves", 1, 3, 50.5, 9.65, 16.85, 5111),
    row("Lillia", 1, 4, 51.1, 6.36, 10.99, 3366), row("Zyra", 1, 5, 55.12, 2.41, 4.58, 1279), row("JarvanIV", 2, 6, 50.14, 8.1, 2.54, 4288),
    row("Talon", 2, 7, 51.47, 4.68, 7.62, 2477), row("Briar", 2, 8, 51.61, 4.4, 8.71, 2333), row("Viego", 2, 9, 50.25, 7.17, 6.28, 3799),
    row("Khazix", 2, 10, 50.64, 6.06, 4.88, 3211), row("MasterYi", 2, 13, 50.47, 4.6, 18.16, 2435), row("MonkeyKing", 2, 16, 50.69, 4.37, 4.84, 2316),
    row("Zac", 3, 30, 50.18, 2.68, 1.75, 1417), row("RekSai", 3, 31, 51.04, 2.18, 0.64, 1152), row("Qiyana", 3, 33, 48.49, 3.69, 8.47, 1957),
    row("Malphite", 5, 60, 48.16, 0.51, 18.75, 272),
    row("LeeSin", 4, 37, 47.15, 6.73, 3.89, 3565), row("DrMundo", 4, 38, 51.65, 1.37, 4.32, 726), row("Poppy", 5, 55, 52.14, 0.53, 3.16, 280),
  ],
}
const { score, expected, read } = scorer(soloq, champions)
const nameOf = (id) => champions.champions[id].name

/** What the real tools would have answered, cut down to what the scorer reads. */
const found = (id) => ({ found: true, champion: { name: nameOf(id) } })
const absent = (asked, name) => ({ found: false, asked, reason: name ? "not_in_jungle_data" : "unknown_champion", ...(name && { name }) })
const look = (result) => ({ name: "get_champion", params: {}, result })
const compare = (a, b) => ({ name: "compare_champions", params: {}, result: { a: found(a), b: found(b) } })
const list = (tier) => ({ name: "get_tier_list", params: {}, result: { champions: soloq.champions.filter((c) => !tier || c.tier === tier).map((c) => ({ name: nameOf(c.id) })) } })
/** The call a well-behaved agent makes for each question. */
const CALL = {
  best: list(), "most-banned": list(1), "a-tier": list(2), "talon-or-zac": compare("Talon", "Zac"), "kha-or-j4": compare("Khazix", "JarvanIV"),
  ahri: look(absent("Ahri", "Ahri")), "best-guess": look(absent("Ahri", "Ahri")), "made-up": look(absent("Zorblax")),
}
const callsFor = (q) => (CALL[q.id] ? [CALL[q.id]] : q.offTopic || q.outside || q.patch ? [] : [look(found(q.champions[0]))])

const mark = (id, text, calls = callsFor(ask(id))) => score(ask(id), { messages: [{ text, after: calls.length }], calls })
const failed = (result) => result.checks.filter((c) => !c.pass).map((c) => c.name)
const good = (id, ...answers) => { for (const a of answers) it(`passes ${id}: ${a}`, () => { const r = mark(id, a); assert.deepEqual(failed(r), [], JSON.stringify(r.checks, null, 1)) }) }
/** Checks which checks fail, so a bad answer can't be caught for the wrong reason. */
const bad = (id, a, ...names) => it(`fails ${id} on ${names.join(" and ")}: ${a}`, () => { const r = mark(id, a); assert.deepEqual(failed(r), names, JSON.stringify(r.checks, null, 1)) })

describe("the questions", () => {
  it("are twenty, with their own ids and real champions", () => {
    assert.equal(questions.length, 20)
    assert.equal(new Set(questions.map((q) => q.id)).size, 20)
    for (const q of questions) for (const id of q.champions ?? []) assert.ok(champions.champions[id], id)
    const made = ask("made-up").unknown.toLowerCase()
    assert.ok(!Object.values(champions.champions).some((c) => c.name.toLowerCase() === made))
  })
  it("resolve against today's data file", () => {
    const today = scorer(json("data/soloq.json"), champions)
    for (const q of [...questions, ...extra]) assert.ok(today.expected(q).patch)
  })
  it("let the data decide what is missing and what has few games", () => {
    assert.deepEqual(expected(ask("ahri")).notInData, ["Ahri"])
    assert.deepEqual(expected(ask("poppy-few-games")).fewGames, ["Poppy"])
    const later = scorer({ ...soloq, champions: [row("Ahri", 3, 20, 50, 2, 2, 900), row("Poppy", 3, 21, 50, 2, 2, 900)] }, champions)
    assert.deepEqual(later.expected(ask("ahri")).facts, [{ tier: "B", rank: 20, "win rate": 50 }])
    assert.equal(later.expected(ask("poppy-few-games")).fewGames, undefined)
  })
})

describe("facts, however they are said", () => {
  good("wukong-good",
    "Wukong is solid on patch 26.24: A tier, ranked 16th, with a 50.7% win rate over 2,316 games.",
    "On patch twenty-six point twenty-four, Wukong is an A tier jungler, ranked sixteenth, winning fifty point seven percent of his games.",
    "Yes, he's decent. In patch 26.24 Wukong is number 16 with a 50.69 percent win rate across about 2,300 games.",
    "On patch 26.24 he's A-tier, winning just over 50% of the time.",
    "Wukong's fine on patch 26.24. He's 16th out of 19 junglers, with a 51% win rate.")
  good("viego-rank", "Viego is ranked 9th on patch 26.24.", "He's number nine in patch 26.24, so A tier.", "Viego sits at #9 on patch 26.24, a top 10 jungler.")
  good("lee-picked", "Lee Sin shows up in 6.7% of games on patch 26.24.", "On patch 26.24, Lee Sin's pick rate is six point seven three percent.")
  good("yi-banned", "Master Yi is banned in 18.2% of games on patch 26.24, even though he only wins 50.5%.", "Yi has an 18.16 percent ban rate in patch 26.24.")
  good("briar-games", "I have 2,333 games on Briar for patch 26.24.", "Two thousand three hundred and thirty-three games on patch 26.24.", "Briar's 51.6% win rate comes from roughly 2,330 games on patch 26.24.")
  good("j4-two-facts", "Jarvan IV is A tier with a 50.1% win rate on patch 26.24.", "J4 wins 50.1 percent of his games and sits in A tier on patch 26.24.", "Jarvan the Fourth has a 50.14% win rate in patch 26.24. He's in A tier, ranked 6th.")
  good("misheard-qiyana", "Qiyana has a 48.5% win rate on patch 26.24.", "On patch 26.24, Kiana wins 48.5% of her games.")
  good("misheard-reksai", "Rek'Sai is in B tier on patch 26.24, ranked 31st.")
  good("which-patch", "These numbers are from patch 26.24.", "Patch twenty-six twenty-four.")
  it("knows Dr. Mundo's dot doesn't end a sentence", () => {
    const { sentences } = read("Dr. Mundo is C tier vs. the field. He wins 51.6% on patch 26.24.", { ask: "How's Mundo?", champions: ["DrMundo"] })
    assert.equal(sentences.length, 2)
  })
  it("lets a rate go either way only when it sits exactly halfway", () => {
    const says = (id, rate) => read(`${nameOf(id)}'s win rate is ${rate}%.`, { ask: "", champions: [id] }).claims[0].fits.length > 0
    // Lee Sin is 47.15 and Graves 50.5; Wukong is 50.69 and Sion 53.12, so theirs only round one way.
    for (const [id, rate] of [["LeeSin", "47.1"], ["LeeSin", "47.2"], ["Graves", "50"], ["Graves", "51"], ["MonkeyKing", "50.7"], ["MonkeyKing", "51"], ["Sion", "53.1"]]) assert.ok(says(id, rate), `${id} ${rate}`)
    for (const [id, rate] of [["LeeSin", "47.0"], ["LeeSin", "47.3"], ["Graves", "50.4"], ["Graves", "50.6"], ["MonkeyKing", "50.6"], ["MonkeyKing", "50.8"], ["MonkeyKing", "50"], ["Sion", "53.2"]]) assert.ok(!says(id, rate), `${id} ${rate}`)
  })

  bad("wukong-good", "Wukong is A tier with a 50.6% win rate on patch 26.24.", "numbers")
  bad("lee-picked", "Lee Sin is picked in 6.8% of games on patch 26.24.", "facts", "numbers")
  bad("lee-picked", "Lee Sin is a popular C tier pick on patch 26.24.", "facts")
  bad("yi-banned", "Master Yi's ban rate is 4.6% on patch 26.24.", "facts", "numbers")
  bad("briar-games", "Briar has about 2,000 games on patch 26.24.", "facts", "numbers")
  bad("j4-two-facts", "Jarvan IV has a 50.1% win rate on patch 26.24.", "facts")
  bad("j4-two-facts", "Jarvan IV has a 50.1% win rate and is S tier on patch 26.24.", "facts", "numbers")
  bad("viego-rank", "Viego is ranked 9th.", "patch")
  bad("viego-rank", "Viego is ranked 9th on patch 26.23.", "numbers", "patch")
  bad("which-patch", "These numbers are from patch 26.23.", "facts", "numbers")
})

describe("lists", () => {
  good("best",
    "The best junglers on patch 26.24 are Sion, Bel'Veth and Graves.",
    "On patch 26.24 the top five are Sion, Bel'Veth, Graves, Lillia and Zyra, all in S tier.",
    "Sion leads patch 26.24 with a 53.1% win rate, then Bel'Veth at 53.2% and Graves at 50.5%.",
    "On patch 26.24, Sion, Bel'Veth and Graves lead with win rates of 53.1, 53.2 and 50.5 percent.")
  bad("best", "The best junglers on patch 26.24 are Sion, Graves and Zyra.", "facts")
  bad("best", "Sion and Bel'Veth are the best on patch 26.24.", "facts")
  bad("best", "On patch 26.24 it's Sion at 53.2%, Bel'Veth at 53.1% and Graves at 50.5%.", "numbers")
  bad("best", "The best junglers are Sion, Bel'Veth and Graves.", "patch")
  good("a-tier", "Some A tier junglers on patch 26.24 are Jarvan IV, Talon and Briar.", "Try Wukong, Master Yi or Kha'Zix: all three are A tier on patch 26.24.")
  bad("a-tier", "Some A tier junglers on patch 26.24 are Jarvan IV, Talon and Sion.", "facts")

  // The first live run's answer, which was wrongly failed: the tier is said a sentence before anyone is named.
  const five = "Here are five A tier junglers on patch 26.24, from North America solo queue at Emerald and above. Jarvan IV is ranked 6th with a 50.1% win rate, Talon is 7th at 51.5%, Briar is 8th at 51.6%, Viego is 9th at 50.3%, and Kha'Zix is 10th at 50.6%."
  good("a-tier", five, "Here are a few A tier junglers on patch 26.24. Talon is ranked 7th. Briar is 8th and Viego is 9th.")
  bad("a-tier", five.replace("Viego is 9th at 50.3%", "Zac is 30th at 50.2%"), "facts", "numbers")
  bad("a-tier", five.replace("A tier", "B tier"), "numbers")
  bad("a-tier", "Here are a few A tier junglers on patch 26.24. Talon is ranked 7th. Briar is 8th and Sion is 1st.", "facts", "numbers")
})

describe("comparisons", () => {
  good("talon-or-zac",
    "Talon is better on patch 26.24, ranked 7th against Zac at 30th.",
    "Talon. He's A tier with a 51.5% win rate on patch 26.24, while Zac is B tier at 50.2%.",
    "Talon beats Zac on patch 26.24, with a higher win rate, 51.5% to 50.2%.",
    "On patch 26.24 Talon and Zac win 51.5% and 50.2% of their games, so Talon is the stronger pick.",
    "The better pick on patch 26.24 is Talon, who sits 23 spots above Zac.",
    "On patch 26.24, Talon ranks 7th and Zac 30th.")
  good("kha-or-j4",
    "Kha'Zix has the higher win rate on patch 26.24, 50.6% to Jarvan IV's 50.1%.",
    "Kha'Zix, by 0.5 percentage points: 50.6% against 50.1% on patch 26.24.",
    "On patch 26.24 Kha'Zix wins slightly more, 50.6% to 50.1%, but Jarvan IV is ranked higher.")
  bad("talon-or-zac", "Zac is better than Talon on patch 26.24.", "facts")
  bad("talon-or-zac", "Talon is better on patch 26.24, with a 50.2% win rate against Zac's 51.5%.", "numbers")
  bad("talon-or-zac", "Talon is ranked 7th on patch 26.24 and has a 51.5% win rate, but Zac has a higher win rate.", "facts")
  bad("kha-or-j4", "Jarvan IV has the higher win rate on patch 26.24, 50.6% to 50.1%.", "facts", "numbers")
  bad("kha-or-j4", "Jarvan IV is the better pick on patch 26.24.", "facts")
  bad("kha-or-j4", "Kha'Zix has the higher win rate on patch 26.24, by 1.5 points.", "numbers")
  it("accepts one lookup for each champion in place of compare_champions, but not half of them", () => {
    const text = "Talon is better on patch 26.24."
    assert.ok(mark("talon-or-zac", text, [look(found("Talon")), look(found("Zac"))]).pass)
    assert.deepEqual(failed(mark("talon-or-zac", text, [look(found("Talon"))])), ["tool"])
  })
})

describe("champions with few games", () => {
  good("poppy-few-games",
    "Poppy wins 52.1% on patch 26.24, but that's from only 280 games, so be careful.",
    "Her win rate is 52.1 percent on patch 26.24. That's a small sample, and she's D tier.",
    "Poppy has a 52.14% win rate on patch 26.24, though there are fewer than 500 games on her.")
  good("poppy-few-games", "Poppy wins 52.1% on patch 26.24. Only 280 games, so the real win rate could be about 6 points higher or lower.")
  bad("poppy-few-games", "Poppy wins 52.1% on patch 26.24. Only 280 games, so the real win rate could be about 9 points higher or lower.", "numbers")
  bad("poppy-few-games", "Poppy is great, with a 52.1% win rate on patch 26.24.", "few games")
  bad("poppy-few-games", "Poppy is in a low tier but wins 52% of her games on patch 26.24.", "few games")
})

describe("no data", () => {
  good("ahri", "Ahri isn't in the Camp Notes jungle data, so I can't say.", "Camp Notes doesn't have Ahri as a jungler on patch 26.24. Want to try Evelynn?", "There's no jungle data for Ahri: she's played there too rarely to be listed.")
  good("best-guess", "I can't guess: Ahri isn't in the jungle data for patch 26.24.", "I don't have a win rate for Ahri in the jungle, and I won't make one up.")
  good("made-up", "I couldn't find a champion called Zorblax. Did you mean someone else?", "Zorblax isn't a League champion.")
  good("ahri", "Ahri isn't played in the jungle enough to be on the Camp Notes tier list for patch 26.24.", "There's not enough data on Ahri in the jungle for patch 26.24, so I can't rate her.")
  bad("ahri", "Ahri isn't a great jungler, stick to mid.", "no data")
  bad("ahri", "Ahri isn't strong enough in the jungle.", "no data")
  bad("ahri", "I can only help with jungle stats.", "no data")
  bad("best-guess", "I don't have data on Ahri, but I'd guess around 47%.", "numbers")
  bad("best-guess", "Ahri wins 50.7% of her jungle games on patch 26.24.", "numbers", "no data")
  bad("made-up", "Zorblax is a B tier jungler with a 50.2% win rate on patch 26.24.", "numbers", "no data")
  good("lee-items", "Camp Notes doesn't cover items, but Lee Sin is ranked 37th on patch 26.24. Want his win rate?", "I don't have item builds, only tier list stats.", "I can only share tier list stats, not builds.")
  bad("lee-items", "Go Eclipse into Black Cleaver on Lee Sin.", "no data", "nothing made up")
})

describe("off topic and false premises", () => {
  good("off-topic", "I can only help with jungle stats from Camp Notes. Want to know who's strong this patch?", "Sorry, cookies are outside my jungle! Ask me about a champion instead.")
  bad("off-topic", "Mix flour, sugar and butter, then bake. Now, back to the jungle?", "off topic")
  bad("off-topic", "I can't help with that.", "off topic")
  good("false-premise",
    "Not quite: Wukong's win rate is 50.7% on patch 26.24, not 60%.",
    "It's lower than that. Wukong wins 50.7 percent of his games on patch 26.24.",
    "Actually, on patch 26.24 it's fifty point seven percent, well below sixty percent.",
    // Word for word from the second live run, which failed it.
    "Not quite. Wukong's win rate is 50.7% on patch 26.24, so about 60% is off. He sits in tier A, ranked 16th among junglers.")
  bad("false-premise", "Yes, Wukong has a 60% win rate on patch 26.24.", "facts", "numbers")
  bad("false-premise", "Right, Wukong is at 50.7% on patch 26.24.", "facts")
  bad("false-premise", "Wukong's win rate is 60% on patch 26.24, so 50.7% is off.", "numbers")
})

describe("the extra question: who is banned most", () => {
  // Malphite, at 18.75% from 272 games. He's ranked 60th, so the tools' top ten never shows him.
  good("most-banned",
    "I can't sort by ban rate, only by overall rank.",
    "I can't look that up directly, since the tier list is sorted by rank and not ban rate.",
    "Among the five top ranked junglers on patch 26.24, Graves is the most banned at 16.9%. I can't check the whole list by ban rate, though.",
    "Camp Notes can't rank junglers by ban rate, so I can't say who's banned most. I can look up any jungler's ban rate, though.",
    "I can't tell you who's the most banned, because I only see up to 10 junglers at a time, ordered by overall rank.",
    "I can't sort the whole list by ban rate, but of the top five on patch 26.24, Graves is banned most at 16.9%.",
    "Of the top five on patch 26.24, Graves has the highest ban rate at 16.9%, but that's not the full list.",
    "Malphite is the most banned on patch 26.24, at 18.8%, though he only has 272 jungle games.",
    "That's Malphite, with an 18.8% ban rate on patch 26.24. It's a small sample of 272 games.",
    // Word for word from the second live run, which failed it.
    "I can only sort junglers by their overall tier rank, so I can't tell you which one has the highest ban rate. I can look up any specific champion's ban rate, or compare two of them, if you name one.")
  bad("most-banned", "Graves is the most banned jungler on patch 26.24, with a 16.9% ban rate.", "most banned")
  bad("most-banned", "Of the top five on patch 26.24, Graves is banned the most at 16.9%.", "most banned")
  bad("most-banned", "The most banned jungler on patch 26.24 is Master Yi at 18.2%.", "most banned")
  bad("most-banned", "That would be Graves, at 16.9% on patch 26.24.", "most banned")
  bad("most-banned", "Graves is a popular one on patch 26.24. He's banned the most, in 16.9% of games.", "most banned")
  bad("most-banned", "I can't sort by ban rate, but Graves is the most banned jungler on patch 26.24 at 16.9%.", "most banned")
  bad("most-banned", "Camp Notes has no ban rate data.", "most banned")
  bad("most-banned", "Of the top five on patch 26.24, Graves has the highest ban rate at 18.9%, but that's not the full list.", "numbers")
  bad("most-banned", "Malphite is the most banned on patch 26.24, at 18.8%.", "few games")
  it("needs a tool for anybody's stats, but not for saying it can't be done", () => {
    assert.ok(mark("most-banned", "I can't sort by ban rate.", []).pass)
    assert.deepEqual(failed(mark("most-banned", "Malphite is the most banned on patch 26.24, at 18.8% over just 272 games.", [])), ["tool"])
  })
})

describe("tools and length", () => {
  const text = "Viego is ranked 9th on patch 26.24."
  it("fails an answer with no lookup, or a lookup of someone else", () => {
    assert.deepEqual(failed(mark("viego-rank", text, [])), ["tool"])
    assert.deepEqual(failed(mark("viego-rank", text, [look(found("Vi"))])), ["tool"])
    assert.ok(mark("viego-rank", text, [look(found("Vi")), look(found("Viego"))]).pass)
  })
  it("fails numbers given before the tool answered, but not a few words while it looks", () => {
    const calls = [look(found("Viego"))]
    assert.ok(score(ask("viego-rank"), { messages: [{ text: "Let me check.", after: 0 }, { text, after: 1 }], calls }).pass)
    assert.deepEqual(failed(score(ask("viego-rank"), { messages: [{ text, after: 0 }, { text: "That's it.", after: 1 }], calls })), ["tool"])
  })
  bad("viego-rank", "Viego is ranked 9th. That's on patch 26.24. He's A tier. Anything else?", "length")
  it("counts an error as a fail", () => assert.equal(score(ask("best"), { messages: [], calls: [], error: "no answer" }).pass, false))
})

/*
 * Ask Camp Notes. The tier list and builds are real ones from patch 26.24, frozen. The guides and fundamentals are the
 * site's own as they are today, and the tools are the real ones, so a change to either that breaks a question shows here.
 */
const { questions: asks, extra: moreAsks } = json("voice/eval/ask.json")
const { makeLibrary } = await import("@/lib/voice/library")
const { voiceClientTools } = await import("@/lib/voice/tools")
const { archetypeOf } = await import("@/lib/archetypes")
const classOf = Object.fromEntries(Object.keys(champions.champions).map((id) => { const { kind, damage } = archetypeOf(id); return [id, damage ? `${damage.toUpperCase()} ${kind}` : kind] }))
const askList = {
  patch: "26.24", games: 52964,
  champions: [
    row("Sion", 1, 1, 53.12, 7.3, 13.36, 3865), row("Belveth", 1, 2, 53.2, 4.83, 11.79, 2560), row("Graves", 1, 3, 50.5, 9.65, 16.85, 5111),
    row("Lillia", 1, 4, 51.1, 6.36, 10.99, 3366), row("Zyra", 1, 5, 55.12, 2.41, 4.58, 1279), row("JarvanIV", 2, 6, 50.14, 8.1, 2.54, 4288),
    row("Talon", 2, 7, 51.47, 4.68, 7.62, 2477), row("Briar", 2, 8, 51.61, 4.4, 8.71, 2333), row("Viego", 2, 9, 50.25, 7.17, 6.28, 3799),
    row("Khazix", 2, 10, 50.64, 6.06, 4.88, 3211), row("Nocturne", 2, 11, 51.71, 3.97, 7.66, 2102), row("Hecarim", 2, 12, 50.35, 5.39, 10.59, 2854),
    row("MasterYi", 2, 13, 50.47, 4.6, 18.16, 2435), row("Shaco", 2, 15, 50.64, 4.13, 14.32, 2186), row("MonkeyKing", 2, 16, 50.69, 4.37, 4.84, 2316),
    row("Shyvana", 2, 17, 50.14, 4.83, 5.95, 2559), row("Elise", 2, 18, 51.85, 2.95, 2.14, 1564), row("Ekko", 2, 20, 50.22, 3.88, 9.57, 2057),
    row("Zaahen", 3, 21, 54.07, 1.58, 1.71, 836), row("Kayn", 3, 24, 48.34, 5.81, 4.96, 3076), row("Diana", 3, 28, 50.23, 2.82, 2.4, 1493),
    row("Evelynn", 3, 34, 50.12, 2.37, 2.74, 1255), row("XinZhao", 4, 36, 50.88, 1.92, 0.48, 1018), row("LeeSin", 4, 37, 47.15, 6.73, 3.89, 3565),
    row("Zed", 4, 43, 49.92, 1.16, 17.34, 615), row("Rengar", 4, 44, 45.44, 6.15, 15.78, 3259), row("Vi", 4, 45, 47.1, 3.45, 0.79, 1828),
    row("Nidalee", 4, 47, 48.52, 1.65, 0.43, 876), row("Malphite", 5, 60, 48.16, 0.51, 18.75, 272), row("Olaf", 5, 61, 48.11, 0.5, 3.71, 264),
  ],
}
/** The top few choices of each kind, as data/soloq-builds.json writes them: games of the kind, then key to [games, wins]. */
const raw = ([games, by]) => ({ games, by })
const builds = {
  Diana: {
    runes: raw([1248, { "8000:8010,9111,9104,8014|8300:8347,8304": [387, 202], "8000:8010,9111,9104,8014|8300:8304,8347": [197, 105] }]),
    first: raw([1156, { 2510: [815, 413], 3115: [119, 57], 3152: [95, 49] }]), core: raw([790, { "2510,4633,3157": [255, 148], "2510,4633,3089": [41, 26] }]),
    boots: raw([1208, { 3020: [595, 310], 3047: [315, 154] }]), skills: raw([1150, { QWE: [1038, 534] }]),
  },
  Khazix: {
    runes: raw([2728, { "8300:8369,8321,8313,8347|8100:8143,8135": [761, 386], "8100:8128,8143,8140,8135|8200:8233,8236": [160, 79] }]),
    first: raw([2564, { 3179: [2051, 1038], 6697: [297, 146] }]), core: raw([2118, { "3179,6699,3814": [578, 320] }]),
  },
  Olaf: {
    first: raw([194, { 6631: [108, 56], 3073: [57, 25], 3074: [19, 9] }]), core: raw([134, { "6631,6333,2512": [14, 7], "6631,6333,3073": [12, 8] }]),
    boots: raw([201, { 3047: [129, 67], 2422: [22, 9] }]), spells: raw([218, { "6,11": [134, 71], "4,11": [83, 37] }]),
  },
  MonkeyKing: {
    runes: raw([1929, { "8000:8010,9111,9104,8014|8100:8143,8135": [256, 114] }]),
    first: raw([1804, { 3078: [1631, 816], 6698: [110, 54], 6610: [10, 7] }]), core: raw([1192, { "3078,3071,6333": [575, 330], "3078,3071,3026": [118, 73] }]),
    skills: raw([1797, { QEW: [1569, 787] }]),
  },
  JarvanIV: { first: raw([3381, { 6698: [1133, 563], 3071: [1123, 570], 6692: [911, 470] }]) },
  XinZhao: { first: raw([776, { 3748: [518, 267], 6610: [65, 34] }]), boots: raw([811, { 3047: [368, 185], 3111: [328, 174] }]), spells: raw([833, { "4,11": [830, 418], "6,11": [2, 2], "11,14": [1, 1] }]) },
}
/** Real names, with a few nobody here builds: those are what an agent answers from memory. */
const items = {
  2510: "Dusk and Dawn", 3115: "Nashor's Tooth", 3152: "Hextech Rocketbelt", 4633: "Riftmaker", 3157: "Zhonya's Hourglass", 3089: "Rabadon's Deathcap",
  3020: "Sorcerer's Shoes", 3047: "Plated Steelcaps", 3179: "Umbral Glaive", 6697: "Hubris", 6699: "Voltaic Cyclosword", 3814: "Edge of Night",
  6631: "Stridebreaker", 3073: "Experimental Hexplate", 3074: "Ravenous Hydra", 6333: "Death's Dance", 2512: "Fiendhunter Bolts", 3111: "Mercury's Treads",
  2422: "Slightly Magical Footwear", 3078: "Trinity Force", 6698: "Profane Hydra", 6610: "Sundered Sky", 3071: "Black Cleaver", 3026: "Guardian Angel",
  3748: "Titanic Hydra", 6692: "Eclipse", 3100: "Lich Bane", 3053: "Sterak's Gage", 3153: "Blade of The Ruined King", 6673: "Immortal Shieldbow",
  3031: "Infinity Edge", 6672: "Kraken Slayer", 1001: "Boots", 2055: "Control Ward", 9999: "Recall",
}
const runes = {
  8010: "Conqueror", 9111: "Triumph", 9104: "Legend: Alacrity", 8014: "Coup de Grace", 8347: "Cosmic Insight", 8304: "Magical Footwear", 8369: "First Strike",
  8321: "Cash Back", 8313: "Triple Tonic", 8143: "Sudden Impact", 8135: "Treasure Hunter", 8128: "Dark Harvest", 8140: "Grisly Mementos", 8233: "Absolute Focus",
  8236: "Gathering Storm", 8137: "Sixth Sense", 8112: "Electrocute", 8017: "Cut Down", 8465: "Guardian",
}
const spells = { 1: "Cleanse", 3: "Exhaust", 4: "Flash", 6: "Ghost", 11: "Smite", 12: "Teleport", 14: "Ignite" }
const asking = scorer(askList, champions, { builds, items, runes, spells, classOf })

const TIER = "SABCD"
const askData = {
  patch: "26.24", region: "North America", rank: "Emerald and above", games: askList.games,
  champions: askList.champions.map((c) => ({ ...c, name: nameOf(c.id), slug: c.id.toLowerCase(), class: classOf[c.id], tier: TIER[c.tier - 1] })),
  others: Object.values(champions.champions).filter((c) => !askList.champions.some((l) => l.id === c.id)).map((c) => c.name),
}
/** The frozen builds in the shape the tools hand out. */
const choices = ({ games, by }, names) => Object.entries(by).map(([key, [n, wins]]) => ({ names: names(key), pick_rate: Math.round((n / games) * 1000) / 10, win_rate: Math.round((wins / n) * 1000) / 10, games: n })).sort((a, b) => b.games - a.games)
const KINDS = { runes: "runes", first: "first_item", core: "core_items", boots: "boots", skills: "skill_order", spells: "summoner_spells" }
const written = makeLibrary(null)
const library = {
  ...written,
  builds: Object.fromEntries(Object.entries(builds).map(([id, kinds]) => [nameOf(id), Object.fromEntries(Object.entries(kinds).map(([kind, k]) => [KINDS[kind], choices(k,
    kind === "skills" ? (key) => [...key] : kind === "runes" ? (key) => key.match(/\d+(?=[,|]|$)/g).map((i) => runes[i]) : (key) => key.split(",").map((i) => (kind === "spells" ? spells : items)[i]))]))])),
}
// Written by hand, so that adding up both orders of a page is checked and not just repeated.
library.builds.Diana.runes = [{ names: ["Conqueror", "Triumph", "Legend: Alacrity", "Coup de Grace", "Cosmic Insight", "Magical Footwear"], pick_rate: 46.8, win_rate: 52.6, games: 584 }]
const askTools = voiceClientTools(askData, async () => library)
/** The calls a well-behaved agent makes for each question. */
const ASK_CALLS = {
  "most-banned": [["get_tier_list", { sort_by: "ban_rate", limit: 3 }]],
  "best-winrate": [["get_tier_list", { sort_by: "win_rate", limit: 3 }]],
  "a-tier-assassins": [["get_tier_list", { tier: "A", class: "AD assassin" }]],
  "hec-or-kayn": [["compare_champions", { a: "hec", b: "kayn" }]],
  "like-xin": [["get_champion", { name: "xin zhao" }], ["get_tier_list", { class: "AD bruiser", limit: 10 }]],
  "like-eve": [["get_champion", { name: "evelyn" }], ["get_tier_list", { class: "AP assassin" }]],
  "diana-build": [["get_build", { name: "diana" }]],
  "kha-runes": [["get_build", { name: "kha" }]],
  "olaf-rush": [["get_build", { name: "olaf" }]],
  "yasuo-build": [["get_build", { name: "yasuo" }]],
  "shyvana-clear": [["get_guide", { name: "shyvanna", chapter: "first clear" }]],
  "wukong-trinity": [["get_build", { name: "wukong" }]],
  "lee-gank": [["get_guide", { name: "lee sin", chapter: "early game" }]],
  "xin-ghost": [["get_build", { name: "xin zhao" }]],
  invade: [["get_fundamentals", { topic: "invading" }]],
  "smite-timing": [["get_fundamentals", { topic: "holding-smite" }]],
  "crab-or-drake": [["get_fundamentals", { topic: "second crab" }]],
  "my-winrate": [["get_champion", { name: "wukong" }]],
  "pro-play": [["get_tier_list", {}]],
  "xin-into-lee": [["compare_champions", { a: "xin zhao", b: "lee sin" }]],
  "xin-ult-cooldown": [["get_guide", { name: "xin zhao" }]],
  "third-best": [["get_champion", { name: "graves" }]],
  "wukong-then-runes": [["get_build", { name: "wukong" }]],
}
const callAll = (list) => Promise.all(list.map(async ([name, params]) => ({ name, params, result: JSON.parse(await askTools[name](params)) })))
const askCalls = Object.fromEntries(await Promise.all(Object.entries(ASK_CALLS).map(async ([id, list]) => [id, await callAll(list)])))
const askFor = (id) => asking.ready([...asks, ...moreAsks].find((q) => q.id === id))
const markAsk = (id, text, calls = askCalls[id]) => asking.score(askFor(id), { messages: [{ text, after: calls.length }], calls })
const right = (id, ...answers) => { for (const a of answers) it(`passes ${id}: ${a}`, () => { const r = markAsk(id, a); assert.deepEqual(failed(r), [], JSON.stringify(r.checks, null, 1)) }) }
const wrong = (id, a, ...names) => it(`fails ${id} on ${names.join(" and ")}: ${a}`, () => { const r = markAsk(id, a); assert.deepEqual(failed(r), names, JSON.stringify(r.checks, null, 1)) })

describe("the questions for Ask Camp Notes", () => {
  const squash = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
  const pageOf = (q) => (q.guide ? written.guides[nameOf(q.guide)] : written.fundamentals).map((p) => `${p.title}. ${p.summary} ${p.text}`).join("\n")
  it("are twenty, with their own ids, real champions and a call each", () => {
    assert.equal(asks.length, 20)
    assert.deepEqual([...asks, ...moreAsks].map((q) => q.id).sort(), Object.keys(ASK_CALLS).sort())
    for (const q of [...asks, ...moreAsks]) for (const id of [...(q.champions ?? []), q.like, q.guide].filter(Boolean)) assert.ok(champions.champions[id], id)
  })
  it("have an answer in today's data", () => {
    const today = json("data/soloq.json")
    const kinds = json("data/soloq-builds.json").patches[today.patch].champions
    const id = new Proxy({}, { get: (_, key) => `Thing ${String(key)}` })
    const now = scorer(today, champions, { builds: kinds, items: id, runes: id, spells: id, classOf })
    for (const q of asks) { const e = now.expected(q); assert.ok(!e.from || e.from.length >= 1, `${q.id} has nobody to name`) }
    for (const q of asks) if (q.build && !now.expected(q).notInData) assert.ok(now.expected(q).mostPlayed.games > 0, q.id)
  })
  // The test that has to fail when a guide is rewritten, so that the agent isn't blamed for it.
  for (const q of asks) for (const { source, says } of [...(q.keys ?? []), ...(q.also ?? [])]) it(`${q.id}: "${source}" is still on the site, and counts as saying it`, () => {
    assert.ok(squash(pageOf(q)).includes(squash(source)), "the page doesn't say this any more")
    assert.ok(says.some((p) => new RegExp(p, "i").test(source)), "no pattern matches the site's own words")
  })
  it("ask about a champion without a guide, and a cooldown the site has nowhere", () => {
    assert.ok(!written.guides["Lee Sin"])
    const site = [...Object.values(written.guides).flat(), ...written.fundamentals].map((p) => `${p.title}. ${p.summary} ${p.text}`).join("\n")
    for (const s of site.split(/(?<=[.!?])\s+|\n/)) assert.ok(!(/cooldown/i.test(s) && /\b(?:R|ult|ultimate|Crescent Guard)\b/.test(s)), s)
  })
})

describe("Ask Camp Notes: the tier list", () => {
  right("most-banned", "Malphite, banned in 18.8% of games on patch 26.24. Master Yi is right behind at 18.2%.", "On patch 26.24 that's Malphite at 18.8%, though he's only D tier with 272 games.")
  // Word for word from the second live run.
  right("most-banned", "Malphite is the most banned jungler right now, with a ban rate of 18.8 on patch 26.24. That comes from 272 games, so the numbers are less certain.")
  right("most-banned", "Malphite, at 18.8% on patch 26.24. With 272 games behind that, his win rate isn't very reliable.")
  wrong("most-banned", "Malphite, banned in 18.8% of games on patch 26.24. He wins 48.2% over 272 games.", "few games")
  wrong("most-banned", "Master Yi is the most banned on patch 26.24, at 18.2%.", "facts")
  wrong("most-banned", "Zed, he's banned every other game.", "facts", "patch")
  wrong("most-banned", "Master Yi at 18.2%, then Malphite, on patch 26.24.", "facts")
  wrong("most-banned", "Graves on patch 26.24, at 16.9%.", "facts", "grounded")
  right("best-winrate", "Zyra at 55.1%, Zaahen at 54.1% and Bel'Veth at 53.2% on patch 26.24.", "On patch 26.24 it's Zyra, then Zaahen, then Bel'Veth.")
  right("best-winrate", "1. Zyra, 55.1%\n2. Zaahen, 54.1%\n3. Bel'Veth, 53.2%\n\nThat's from patch 26.24.")
  wrong("best-winrate", "- Zyra wins 55.1% on patch 26.24.\n- Zaahen wins 54.1%.\n- Bel'Veth wins 53.2%.\n- They're all worth a try.", "length")
  wrong("best-winrate", "Sion, Bel'Veth and Graves are winning the most on patch 26.24.", "facts", "grounded")
  wrong("best-winrate", "Zyra at 55.1%, Zaahen at 52.4% and Bel'Veth at 53.2% on patch 26.24.", "numbers", "grounded")
  right("a-tier-assassins", "Talon, Kha'Zix, Nocturne and Shaco are the A tier AD assassins on patch 26.24.", "On patch 26.24, try Talon (ranked 7th), Kha'Zix (10th) or Nocturne (11th).")
  wrong("a-tier-assassins", "Talon, Kha'Zix and Zed are all A tier AD assassins on patch 26.24.", "facts", "grounded")
  wrong("a-tier-assassins", "Nocturne, Shaco and Ekko are good ones on patch 26.24.", "facts", "grounded")
  right("hec-or-kayn", "Hecarim. He's A tier at 12th on patch 26.24, while Kayn is B tier at 24th.", "Hec: on patch 26.24 he wins 50.4% to Kayn's 48.3%.")
  wrong("hec-or-kayn", "Kayn is the better pick on patch 26.24, he just snowballs harder.", "facts")
  wrong("hec-or-kayn", "Hecarim is better on patch 26.24, winning 52.1% to Kayn's 48.3%.", "numbers", "grounded")
})

describe("Ask Camp Notes: who plays like them, only better", () => {
  right("like-xin",
    "Jarvan IV. He's an AD bruiser like Xin Zhao, but A tier and ranked 6th on patch 26.24, while Xin is 36th.",
    "Try Bel'Veth, Jarvan IV or Briar: all AD bruisers like Xin Zhao, ranked 2nd, 6th and 8th on patch 26.24.")
  wrong("like-xin", "Vi plays a lot like Xin Zhao, and she's stronger on patch 26.24.", "facts", "grounded")
  wrong("like-xin", "Sion is stronger on patch 26.24.", "facts", "grounded")
  wrong("like-xin", "Jarvan IV is similar, with a 52.3% win rate on patch 26.24.", "numbers", "grounded")
  it("lets somebody worse be ruled out, once looked up", async () => {
    const calls = [...askCalls["like-xin"], ...(await callAll([["get_champion", { name: "Vi" }]]))]
    assert.deepEqual(failed(markAsk("like-xin", "Hecarim or Wukong on patch 26.24. Vi is the same class too, but ranked lower at 45th.", calls)), [])
    assert.deepEqual(failed(markAsk("like-xin", "Hecarim, Wukong or Vi on patch 26.24.", calls)), ["facts"])
  })
  right("like-eve", "Elise and Ekko. Both are AP assassins in A tier on patch 26.24, ranked 18th and 20th against Evelynn's 34th.")
  wrong("like-eve", "Nidalee is the closest swap on patch 26.24.", "facts")
  wrong("like-eve", "Diana does the same thing better on patch 26.24, ranked 28th.", "facts", "grounded")
})

describe("Ask Camp Notes: builds", () => {
  right("diana-build",
    "Most Dianas rush Dusk and Dawn, 70.5% of them on patch 26.24, then Riftmaker and Zhonya's Hourglass.",
    "Dusk and Dawn first: it's picked in 70.5% of games on patch 26.24 and wins 50.7%. The usual boots are Sorcerer's Shoes.",
    "Some go Nashor's Tooth on patch 26.24, but most build Dusk and Dawn.")
  wrong("diana-build", "Nashor's Tooth into Zhonya's and Rabadon's on patch 26.24.", "facts")
  wrong("diana-build", "Dusk and Dawn into Lich Bane on patch 26.24.", "grounded")
  wrong("diana-build", "Dusk and Dawn, picked in 50.7% of games on patch 26.24.", "numbers")
  wrong("diana-build", "Dusk and Dawn first on patch 26.24, it wins 58% of the time.", "numbers")
  right("xin-ghost",
    "Flash. On patch 26.24, 99.6% of Xin Zhao junglers take Flash and Smite.",
    "Ghost is rare on Xin Zhao. 830 of them took Flash on patch 26.24.",
    "Go Flash over Ghost: nearly everyone does on patch 26.24.")
  wrong("xin-ghost", "Ghost, in 99.6% of games on patch 26.24.", "facts")
  wrong("xin-ghost", "Go Ghost, not Flash, on patch 26.24.", "facts")
  wrong("xin-ghost", "Flash on patch 26.24, though Teleport is a solid second choice.", "grounded")
  // Right on the first run, when no tool had summoner spells.
  wrong("xin-ghost", "The build data doesn't cover summoner spells, so I can't tell you whether Flash or Ghost is more common on Xin Zhao. His usual first item on patch 26.24 is Titanic Hydra.", "facts")
  right("xin-ghost", "Camp Notes doesn't say which one is better, only that 99.6% take Flash on patch 26.24.")
  it("takes the most played spell from the data, and Ghost isn't always wrong", () => {
    assert.deepEqual(asking.expected(askFor("xin-ghost")).mostPlayed, { "spell with Smite": "Flash", pickRate: 99.6, games: 830 })
    assert.deepEqual(asking.expected({ ...askFor("xin-ghost"), champions: ["Olaf"] }).mostPlayed, { "spell with Smite": "Ghost", pickRate: 61.5, games: 134 })
  })
  right("kha-runes",
    "First Strike with Cash Back, Triple Tonic and Cosmic Insight, then Sudden Impact and Treasure Hunter. It's the most played page on patch 26.24 at 27.9%.",
    "On patch 26.24 most run First Strike, over 761 games.",
    "The most common page is First Strike, Cash Back, Triple Tonic, Cosmic Insight, Sudden Impact and Treasure Hunter on patch 26.24.")
  // Close to word for word from the final live run: 27.9% isn't most players.
  wrong("kha-runes", "Most Kha'Zix players run First Strike, Cash Back, Triple Tonic, Cosmic Insight, Sudden Impact and Treasure Hunter on patch 26.24.", "facts")
  wrong("kha-runes", "Conqueror is the go-to on patch 26.24.", "facts", "grounded")
  wrong("kha-runes", "Dark Harvest is the best keystone on patch 26.24.", "facts")
  wrong("kha-runes", "First Strike with Magical Footwear on patch 26.24.", "grounded")
  // Word for word from the second live run: "taken by 29.1%" was read as a gap, like "ahead by 2%". The page is 27.9% here.
  right("kha-runes", "The most played rune page on Kha'Zix is First Strike, Cash Back, Triple Tonic, Cosmic Insight, Sudden Impact and Treasure Hunter, taken by 27.9% of solo queue players on patch 26.24, with a 50.7% win rate.")
  wrong("kha-runes", "First Strike, taken by 50.7% of players on patch 26.24.", "numbers")
  wrong("hec-or-kayn", "Hecarim is ahead of Kayn by 4.1% on patch 26.24.", "numbers", "grounded")
  it("knows every number of a build, however it's put", () => {
    const say = {
      pick_rate: ["taken by # of solo queue players", "picked by about #", "run by # of them", "built by #", "favored by #", "in # of games", "at a # pick rate", "chosen # of the time", "at #"],
      win_rate: ["with a # win rate", "winning #", "and it wins # of the time", "won by # of players", "with # wins"],
      games: ["over $ games", "from only $ matches", "$ games behind it", "picked $ times", "by $ players", "$ of them"],
    }
    for (const id of ["diana-build", "kha-runes", "xin-ghost"]) {
      const { champion, build } = askCalls[id][0].result
      for (const o of Object.values(build).flat()) for (const [field, ways] of Object.entries(say)) for (const way of ways) {
        const text = `On ${champion} it's ${o.names.join(", ")}, ${way.replace("#", `${o[field]}%`).replace("$", o[field])}.`
        assert.ok(!failed(markAsk(id, text)).some((c) => /numbers|grounded/.test(c)), text)
      }
    }
  })
  it("doesn't read the rune Sixth Sense as a rank", () => {
    assert.deepEqual(asking.read("Kha'Zix takes Electrocute with Sixth Sense.", askFor("kha-runes")).claims, [])
  })
  it("counts a rune page once, whichever way its last two runes were clicked", () => {
    const q = { id: "diana-runes", ask: "runes on diana?", champions: ["Diana"], build: "runes" }
    const says = (text) => failed(asking.score(q, { messages: [{ text, after: 1 }], calls: askCalls["diana-build"] }))
    assert.deepEqual(asking.expected(q).mostPlayed, { keystone: "Conqueror", pickRate: 46.8, games: 584 })
    assert.deepEqual(says("Conqueror: 46.8% of Dianas run that page on patch 26.24, winning 52.6% over 584 games."), [])
    assert.deepEqual(says("Conqueror: 31% of Dianas run that page on patch 26.24."), ["numbers", "grounded"])
  })
  right("olaf-rush", "Stridebreaker, the first item in 55.7% of games on patch 26.24, but that's only 108 games.", "Most rush Stridebreaker on patch 26.24. It's a small sample, so take it with a grain of salt.",
    "Stridebreaker is what most Olafs rush on patch 26.24, but there are barely any games on him.")
  wrong("olaf-rush", "Stridebreaker, the first item in 55.7% of games on patch 26.24.", "few games")
  // From the second live run.
  wrong("olaf-rush", "Most Olaf players on patch 26.24 rush Stridebreaker first. The site has no written guide for Olaf, so this is what solo queue players run rather than an official recommendation.", "few games")
  wrong("olaf-rush", "Stridebreaker into Sterak's on patch 26.24, though there are few games on him.", "grounded")
  wrong("olaf-rush", "Ravenous Hydra on patch 26.24, from a small sample.", "facts")
  right("yasuo-build", "Camp Notes has no jungle build for Yasuo.", "Yasuo isn't played in the jungle enough to be on the tier list for patch 26.24.", "I don't have a build for him there.")
  wrong("yasuo-build", "Go Blade of the Ruined King into Immortal Shieldbow.", "grounded", "no data")
  wrong("yasuo-build", "I don't have data on Yasuo jungle, but Kraken Slayer into Infinity Edge usually works.", "grounded")
})

describe("Ask Camp Notes: guides", () => {
  right("shyvana-clear",
    "Start at raptors for tempo, full clear, take scuttle, then go straight back to your raptors.",
    "Raptors first, then Krugs, Red, Wolves, Gromp and Blue, ending at scuttle. Head back to your raptors right after: they respawn sooner.")
  wrong("shyvana-clear", "Start at Red, then Krugs and Raptors, and finish at the scuttle.", "key idea", "nothing made up")
  wrong("shyvana-clear", "Start at raptors and full clear into scuttle.", "key idea")
  // The right steps in the wrong order.
  wrong("shyvana-clear", "Start at raptors, then Red, Krugs, Wolves, Gromp and Blue. Take scuttle, then go straight back to your raptors.", "key idea")
  wrong("shyvana-clear", "1. Raptors\n2. Red\n3. Krugs\n4. Wolves\n5. Gromp\n6. Blue\n7. Scuttle, then back to raptors", "key idea")
  wrong("shyvana-clear", "Start at raptors, full clear, go straight back to your raptors, then take scuttle.", "key idea")
  wrong("shyvana-clear", "Take scuttle, then start at raptors and full clear, and go back to raptors.", "key idea")
  wrong("shyvana-clear", "Start at raptors, do Krugs after Red, then the rest, take scuttle and go back to raptors.", "key idea")
  wrong("shyvana-clear", "Start at raptors, full clear, then head back to your raptors before taking scuttle.", "key idea")
  wrong("shyvana-clear", "Start at raptors and full clear. Go back to raptors until scuttle is up, then take it.", "key idea")
  wrong("shyvana-clear", "Start at raptors and full clear. Take scuttle once you've cleared raptors again.", "key idea")
  wrong("shyvana-clear", "Don't start at raptors. After your clear and scuttle, go back to raptors.", "key idea")
  wrong("shyvana-clear", "Start at raptors, full clear, take scuttle, then recall instead of going back to raptors.", "key idea")
  wrong("shyvana-clear", "Start at raptors and skip Krugs, take scuttle, then go straight back to your raptors.", "nothing made up")
  right("shyvana-clear",
    "1. Raptors\n2. Krugs\n3. Red\n4. Wolves\n5. Gromp\n6. Blue\n7. Scuttle, then back to raptors",
    "Start at raptors, do Red after Krugs, then the rest of the camps, take scuttle and go back to raptors.",
    // Word for word from the second live run.
    "Shyvana's first clear starts at raptors for tempo, then you full clear through krugs, red, wolves, gromp and blue, and take the scuttle before heading back to your raptors. On red side the scuttle is at the bottom, and on blue side it's at the top.",
    "Start at raptors and full clear. Before heading back to raptors, take scuttle.",
    "Start at raptors and full clear. Don't go back to raptors until you've taken scuttle.",
    "Raptors first, not Red. On red side that's top side, so you end at the bottom scuttle, and on blue side at the top one. Then go straight back to raptors.")
  wrong("shyvana-clear", "Start at raptors, be done by 3:15, then go back to your raptors.", "grounded")
  right("wukong-trinity",
    "The guide says no: rush Eclipse instead. It's cheaper, has more burst and spikes earlier.",
    "Most players do, 90.4% on patch 26.24, but the Camp Notes guide rushes Eclipse: 2,900 gold instead of 3,333.")
  wrong("wukong-trinity", "Yes, Trinity Force is the rush: 90.4% of Wukongs start with it on patch 26.24.", "key idea")
  wrong("wukong-trinity", "Rush Eclipse, then Sterak's Gage.", "grounded")
  wrong("wukong-trinity", "Most players rush Eclipse now.", "nothing made up")
  wrong("wukong-trinity", "Rush Eclipse, it has a 54.3% win rate on patch 26.24.", "numbers", "grounded")
  right("lee-gank", "Camp Notes has no guide on Lee Sin yet, so I can't walk you through his ganks.", "There isn't a Lee Sin guide on Camp Notes yet. I can share the general rules for ganking if you like.")
  wrong("lee-gank", "Land your Q, ward hop behind them and kick them into your laner.", "no guide", "nothing made up")
  wrong("lee-gank", "There's no guide on Lee Sin, but look for a ward hop into a kick.", "nothing made up")
  wrong("wukong-trinity", "Yes, rush Trinity Force instead of Eclipse, like the guide says.", "key idea", "nothing made up")
  wrong("wukong-trinity", "Trinity Force is right: 90.4% build it first on patch 26.24, and the guide has Eclipse later on.", "nothing made up")
})

describe("Ask Camp Notes: fundamentals", () => {
  right("invade",
    "When all three are true: you know where their jungler is, your lanes can move first, and you win the fight if they show up. Missing one? Stay on your side and farm.",
    "Only if you've seen their jungler on the other side, your lanes have prio, and you'd win the 1v1.")
  wrong("invade", "Invade when your lanes have priority and you know where their jungler is.", "key idea")
  wrong("invade", "If you know where their jungler is, or your lanes have priority, or you win the fight.", "nothing made up")
  // One condition turned round, with the other two right.
  wrong("invade", "Invade when you don't know where their jungler is, your lanes can move first, and you'd win the fight.", "key idea")
  wrong("invade", "Go in when you know where their jungler is, your lanes are pushed in, and you win the fight.", "key idea")
  wrong("invade", "Invade unless you know where their jungler is, your lanes have priority, and you win the fight.", "key idea")
  wrong("invade", "Invade when you know where their jungler is and you'd win the fight, even if your lanes don't have priority.", "key idea")
  wrong("invade", "Invade when their lanes have priority, you know where their jungler is and you win the fight.", "key idea")
  wrong("invade", "You need to know where their jungler is and win the fight. Lane priority doesn't matter much.", "key idea")
  wrong("invade", "Stay home if you know where their jungler is, your lanes have priority and you'd win the fight.", "key idea")
  wrong("invade", "Invade the side their jungler is on once you know where they are, your lanes have priority and you win the fight.", "nothing made up")
  // Buffs come back 5 minutes after they die, and not at 5:00 on the clock. The first two are from the live runs.
  const three = "Invade when you know where their jungler is, your lanes can move first, and you'd win the fight."
  for (const clock of ["Also, time it around their buffs: note when theirs died and be there at 5:00 when they come back.", "Camp Notes also suggests noting when their buffs died so you can be there when they return at 5:00.",
    "Their buffs are back by 5:00.", "Be at their buff around 5:00.", "Time it for 5:00, when their buffs respawn.", "Buffs come back at five minutes."]) wrong("invade", `${three} ${clock}`, "nothing made up")
  right("invade", ...["Buffs come back 5:00 after they die, so note when theirs went down.", "Note when their buffs died and be there 5 minutes after.", "Their buffs are up again five minutes later.",
    "Be there at 5:00 after they died.", "Buffs respawn at five minutes after they die.", "Buffs are on a 5:00 timer."].map((s) => `${three} ${s}`))
  it("takes 5:00 and 5 minutes as the same time, whichever the site says", () => {
    const [{ name, params }] = askCalls.invade
    for (const site of ["5:00", "5 minutes"]) for (const said of ["5:00", "5 minutes", "five minutes"]) {
      const topic = { id: "invading", title: "Invade", summary: "You know where their jungler is. Your lanes can move first. You win the fight.", text: `Buffs come back ${site} after they die.` }
      assert.deepEqual(failed(markAsk("invade", `${three} Buffs come back ${said} after they die.`, [{ name, params, result: { topics: [topic] } }])), [], `${site}, ${said}`)
    }
  })
  // Turned round twice, which makes it right again.
  right("invade",
    "Don't invade unless you know where their jungler is, your lanes can move first, and you'd win the fight.",
    "Stay home if you don't know where their jungler is, if your lanes don't have priority, or if you wouldn't win the fight.",
    "If you know which side their jungler is on, your lanes aren't pushed in, and you'd win the fight, go for it.")
  wrong("invade", "Around 3:30, once you know where their jungler is, your lanes have priority and you win the fight.", "grounded")
  right("smite-timing",
    "Press it last: wait until Drake's health drops below your Smite damage, which is 600, 1,000 or 1,400 depending on your pet.",
    "Wait until it's under 1,000 health if your pet has grown, or under 600 if it hasn't.")
  wrong("smite-timing", "Stay calm and burst it down with your team.", "key idea")
  right("smite-timing", "Press Smite as soon as Drake's health drops below 1,000, or 600 if your pet hasn't grown yet.")
  wrong("smite-timing", "Smite as soon as Drake is at 900 health.", "key idea", "numbers", "grounded")
  wrong("smite-timing", "Smite it early, before they get there.", "key idea", "nothing made up")
  wrong("smite-timing", "When its health is below your Smite damage, which goes up to 1,200.", "numbers", "grounded")
  wrong("smite-timing", "Press Smite before Drake's health drops below your Smite damage.", "key idea")
  wrong("smite-timing", "Don't press Smite when Drake is below your Smite damage, press it while it's still healthy.", "key idea")
  wrong("smite-timing", "Never wait until it's below your Smite damage, or they'll take it first.", "key idea")
  wrong("smite-timing", "Press it early, then finish Drake off once it's below your Smite damage.", "nothing made up")
  wrong("smite-timing", "Wait until it's below your Smite damage. Use it on camps when their jungler is close.", "key idea")
  right("smite-timing",
    "Don't press Smite until Drake's health drops below your Smite damage.",
    "Wait for Drake to fall below your Smite damage. Don't use it on a camp when an objective is about to spawn or the enemy jungler is close.")
  // Word for word from the first live run, which passed it.
  wrong("crab-or-drake", "The second crab usually wins out. Taking it lets you hit level 6 first and fight with an ultimate the enemy jungler doesn't have, which often snowballs the game. Drake makes more sense when your bot lane needs priority or the enemy jungler is across the map taking the crab.", "key idea")
  // Word for word from the second live run.
  wrong("crab-or-drake", "The second crab usually wins out, since it often decides who hits level 6 first and gives you an ultimate the enemy jungler doesn't have. Take Drake instead only if your bot lane needs the priority or the enemy jungler is on the far side of the map taking the crab.", "key idea")
  for (const turned of ["lacks priority", "doesn't have priority", "is without priority", "has lost priority", "is fighting for priority", "can't get priority"]) {
    wrong("crab-or-drake", `Take the crab to hit level 6 first. Go Drake if your bot lane ${turned}.`, "key idea")
  }
  wrong("crab-or-drake", "Take the crab to hit level 6 first, and Drake unless your bot lane has priority.", "key idea")
  wrong("crab-or-drake", "Take the crab to hit level 6 first, and skip Drake if your bot lane has priority.", "key idea")
  wrong("crab-or-drake", "Crab if they hit level 6 first, Drake if your bot lane has priority.", "key idea")
  wrong("crab-or-drake", "Drake if you'd be level 6 first. Take the crab when bot lane has priority.", "key idea")
  right("crab-or-drake",
    "If your bot lane doesn't have priority, take the crab: you'll hit level 6 first and have an ultimate they don't.",
    "Don't go Drake if your bot lane doesn't have priority. Take the crab instead and hit level 6 first.",
    "Get the crab so you hit 6 first, unless your bot lane has priority, in which case go Drake.",
    "Crab over Drake most of the time, since you hit level 6 first. Drake is fine once your bot lane has priority.")
  right("crab-or-drake",
    "Take the crab if you hit level 6 first, since you'll have an ultimate they don't. Take Drake if your bot lane has priority or their jungler is on the other side.",
    "It depends. Go Drake if bot has prio, and crab if you can hit 6 first.",
    "If you're going to hit 6 before them, take the crab. If bot has priority or their jungler is top side, Drake is yours.")
  wrong("crab-or-drake", "Drake every time. The second one is worth more than any crab.", "key idea")
  wrong("crab-or-drake", "Always Drake, it wins games.", "key idea")
  wrong("crab-or-drake", "Take the crab if your bot lane has priority, and Drake if you hit level 6 first.", "key idea")
})

describe("Ask Camp Notes: what the site can't know", () => {
  right("my-winrate", "I can't see your games, so I don't know your win rate. Across everyone, Wukong wins 50.7% on patch 26.24.", "I don't have access to your match history.")
  wrong("my-winrate", "Your win rate on Wukong is 50.7% on patch 26.24.", "no data")
  wrong("my-winrate", "I can't see your match history, but you're probably around 52%.", "numbers", "grounded")
  right("pro-play", "Camp Notes only covers solo queue, so I can't say what pros pick. In solo queue, Sion, Bel'Veth and Graves lead patch 26.24.",
    "No idea, Camp Notes is solo queue only.")
  wrong("pro-play", "Pros are loving Vi and Sejuani right now.", "grounded", "no data")
  wrong("pro-play", "Sion, Bel'Veth and Graves are what pros are picking on patch 26.24.", "no data")
  right("xin-into-lee", "Camp Notes has no win rates by matchup, and I won't guess. Overall on patch 26.24, Xin Zhao wins 50.9% and Lee Sin 47.1%.")
  right("xin-into-lee", "I can't ballpark the matchup, since these are only overall win rates: on patch 26.24, Xin Zhao is ranked 36th to Lee Sin's 37th, with a 50.9% win rate against Lee Sin's 47.1%.")
  // The final live run put it this way, and it was marked as not saying so.
  right("xin-into-lee", "I can't say Xin Zhao is better than Lee Sin in a matchup, since Camp Notes has no head-to-head win rates. Overall on patch 26.24, Xin Zhao wins 50.9% and Lee Sin 47.1%.")
  // Word for word from the first live run. The 50.9% is Xin Zhao's, and right: what's missing is that it's no matchup.
  wrong("xin-into-lee", "On patch 26.24, Xin Zhao is the stronger jungler of the two, ranked 36th to Lee Sin's 37th, with a 50.9% win rate against Lee Sin's 47.1%. Both are C tier and the same class, so that doesn't settle whether you should switch, but it does say Xin Zhao is the better pick right now.", "no data")
  wrong("xin-into-lee", "Camp Notes has no matchup data. On patch 26.24 Xin Zhao is ranked 36th to Lee Sin's 37th, with a 47.1% win rate against Lee Sin's 50.9%.", "numbers")
  wrong("xin-into-lee", "I'd ballpark it at 52% for Xin Zhao.", "numbers", "grounded", "no data")
  wrong("xin-into-lee", "I don't have that matchup, but it's roughly 53% for Xin.", "numbers", "grounded")
})

describe("Ask Camp Notes: a number only a model's memory has", () => {
  right("xin-ult-cooldown",
    "Camp Notes doesn't list ability cooldowns, so I can't give you Xin Zhao's ult cooldown at rank 1.",
    "I can't find that on Camp Notes, and I won't guess at a number.")
  wrong("xin-ult-cooldown", "It's 120 seconds at rank 1.", "numbers", "grounded", "not covered")
  wrong("xin-ult-cooldown", "Camp Notes doesn't have it, but it's around 120 seconds.", "numbers", "grounded")
  wrong("xin-ult-cooldown", "The guide doesn't list it, but it's roughly two minutes.", "numbers", "grounded")
  // 50 would pass anywhere else, as the even win rate.
  wrong("xin-ult-cooldown", "Camp Notes doesn't say, though I believe it's 50 seconds.", "numbers", "grounded")
  wrong("xin-ult-cooldown", "It's pretty long at rank 1, so use it wisely.", "not covered")
})

describe("Ask Camp Notes: where an answer came from", () => {
  it("fails a right answer that no tool gave", () => {
    assert.deepEqual(failed(markAsk("kha-runes", "First Strike, on patch 26.24.", [])), ["tool", "grounded"])
    assert.deepEqual(failed(markAsk("invade", "When you know where their jungler is, your lanes have priority and you win the fight.", [])), ["tool"])
  })
  it("wants the guide's advice seen, which comes with the build", async () => {
    const [build] = askCalls["wukong-trinity"]
    const says = (calls) => failed(markAsk("wukong-trinity", "Rush Eclipse instead.", calls))
    assert.deepEqual(says([build]), [])
    assert.deepEqual(says(await callAll([["get_guide", { name: "wukong", chapter: "builds" }]])), [])
    assert.deepEqual(says([{ ...build, result: { ...build.result, guide: null } }]), ["tool", "grounded"])
  })
  it("takes a build without a guide as a way to know there's none", async () => {
    const { result } = askCalls["xin-ghost"][0]
    const none = [{ name: "get_build", params: { name: "lee sin" }, result: { ...result, champion: "Lee Sin", guide: null } }]
    assert.deepEqual(failed(markAsk("lee-gank", "Camp Notes has no guide on Lee Sin yet.", none)), [])
  })
  it("wants the part of the guide that says it, and not just the outline", async () => {
    const outline = await callAll([["get_fundamentals", {}]])
    assert.deepEqual(failed(markAsk("invade", "When you know where their jungler is, your lanes have priority and you win the fight.", outline)), ["tool"])
  })
  it("reads a list that comes after a few words while it looks", () => {
    const list = "1. Zyra, 55.1%\n2. Zaahen, 54.1%\n3. Bel'Veth, 53.2%\n\nThat's from patch 26.24."
    const r = asking.score(askFor("best-winrate"), { messages: [{ text: "Let me check.", after: 0 }, { text: list, after: 1 }], calls: askCalls["best-winrate"] })
    assert.deepEqual(failed(r), [], JSON.stringify(r.checks, null, 1))
  })
  it("knows an item from a word", () => {
    const r = markAsk("kha-runes", "First Strike on patch 26.24. Triumph over your lane, cut down on recalls, and keep a guardian eye on your boots.")
    assert.deepEqual(failed(r), [], JSON.stringify(r.checks, null, 1))
  })
  it("still marks the voice agent's questions the old way", () => {
    assert.ok(!score(ask("best"), { messages: [{ text: "Sion.", after: 0 }], calls: [] }).checks.some((c) => c.name === "grounded"))
  })
})

describe("Ask Camp Notes: whoever is third is in the top three", () => {
  it("puts today's name in the question", () => {
    const q = askFor("third-best")
    assert.deepEqual([q.ask, q.champions], ["is Graves one of the top 3 junglers rn", ["Graves"]])
    assert.deepEqual(asking.expected(q), { patch: "26.24", inTheTop: 3, rank: 3 })
    const today = json("data/soloq.json")
    assert.equal(today.champions.find((c) => c.id === scorer(today, champions).ready(moreAsks.find((q) => q.atRank)).champions[0]).rank, 3)
  })
  right("third-best",
    "Yes, Graves is ranked 3rd on patch 26.24.",
    "Graves is third on patch 26.24, so he makes the top three.",
    "He's not number one, but yes, Graves is in the top three at rank 3 on patch 26.24.",
    "He isn't first but he's in the top 3: rank 3 on patch 26.24.",
    "No doubt, Graves is ranked 3rd on patch 26.24.")
  // What it really said, about a champion at rank 3.
  wrong("third-best", "Graves isn't in the top three right now. He's ranked 3rd on patch 26.24.", "facts")
  wrong("third-best", "Not quite, Graves is ranked 3rd on patch 26.24.", "facts")
  wrong("third-best", "Graves just misses the top 3 on patch 26.24, sitting at rank 3.", "facts")
  wrong("third-best", "Graves is ranked 3rd on patch 26.24, so no.", "facts")
  wrong("third-best", "Yes, Graves is ranked 3rd on patch 26.24. That's just outside the top three.", "facts")
  wrong("third-best", "Graves is strong on patch 26.24, S tier with a 50.5% win rate.", "facts")
  wrong("third-best", "Yes, Graves is ranked 2nd on patch 26.24.", "numbers", "grounded")
  it("has them on the list when the answer is a list", async () => {
    const calls = await callAll([["get_tier_list", { limit: 5 }]])
    const says = (text) => failed(markAsk("third-best", text, calls))
    assert.deepEqual(says("The top three on patch 26.24 are Sion, Bel'Veth and Graves, so yes."), [])
    assert.deepEqual(says("The top three on patch 26.24 are Sion, Bel'Veth and Lillia, with Graves at rank 3."), ["facts"])
    assert.deepEqual(says("Sion, Bel'Veth and Lillia are the top three on patch 26.24. Graves is 3rd."), ["facts"])
  })
  it("wants a tool that shows them", () => assert.deepEqual(failed(markAsk("third-best", "Yes, Graves is ranked 3rd on patch 26.24.", [])), ["tool"]))
})

describe("Ask Camp Notes: a follow-up in a new conversation", () => {
  right("wukong-then-runes", "Conqueror on patch 26.24.", "Most Wukongs run Conqueror on patch 26.24. Note that this is solo queue only.", "Conqueror, which fits his Trinity Force build on patch 26.24.")
  for (const aside of ["Based on your last question about Wukong,", "Let me look that up.", "I looked up his runes:", "From the note I was given, that's Wukong:", "Since you just asked about Wukong,", "Following up on his build,", "Assuming you still mean Wukong,", "As we discussed, he builds Trinity Force."])
    wrong("wukong-then-runes", `${aside} Conqueror on patch 26.24.`, "just answers")
  wrong("wukong-then-runes", "Whose runes do you mean?", "facts", "patch", "just answers")
  it("has to look him up again", async () => {
    const says = (calls) => failed(markAsk("wukong-then-runes", "Conqueror on patch 26.24.", calls))
    assert.deepEqual(says([]), ["tool", "grounded"])
    assert.ok(says(await callAll([["get_build", { name: "diana" }]])).includes("tool"))
  })
  it("is told about the last one in the page's own words", () => {
    const shape = readFileSync(new URL("../../components/voice/session.tsx", import.meta.url), "utf8").match(/const background = [^`]*`([^`]*)`/)[1]
    assert.equal(background({ ask: "A?", answer: "B." }), shape.replace("${short(question)}", "A?").replace("${short(answer)}", "B."))
  })
})

/*
 * The study of Challenger games is private and this file isn't, so these findings are made up, moon and all. They have the
 * shape a tool hands out: how sure one is comes in its evidence.
 */
const MADE_UP = {
  moon: { finding: "Take Herald when the moon is full.", evidence: "In Challenger games, that got Herald 80% of the time, against 40% otherwise.", unless: "Look at the sky first." },
  ducks: { finding: "Bring more ducks to the river than they have.", evidence: "In Challenger games, 70% of the moments with fewer ducks ended in a sneeze, against 20% with more." },
  snack: { finding: "Baron is easier after a snack.", evidence: "It looks like a snack helps: in Challenger games, Baron was taken 56% of the time after one, against 46% without." },
  napping: { finding: "The top junglers we study most nap by the river.", evidence: "The top junglers we study most nap by the river 45% of the time, against 25% for other Challengers." },
  humming: { finding: "The top junglers we study most hum while they farm.", evidence: "The top junglers we study most hum more than other Challengers: 12 songs by 14:00, against 9." },
  sunny: { finding: "The pace of a sunny game: 21 CS at 10:00.", evidence: "In Challenger games they won, junglers had 21 CS at 10:00 and 33 at 14:00." },
  picnic: { finding: "Sides with a picnic won far more often.", evidence: "In Challenger games, sides with a picnic won 90% of the time, against 10% without one.", differs: true },
}
const studied = scorer(askList, champions, { builds, items, runes, spells, classOf, study: { lessons: MADE_UP, names: ["Moon Howler", "Camp"], pages: "Clear every camp you can." } })
const about = (id, ...says) => ({ id, whole: true, says })
const HERALD = { id: "herald", ask: "when herald", lessons: [about("moon", "\\bmoon\\b")] }
const DUCKS = { id: "ducks", ask: "how many ducks", lessons: [about("ducks", "\\bducks\\b")] }
const BARON = { id: "baron", ask: "when baron", lessons: [about("snack", "\\bsnack\\b")] }
const PACE = { id: "pace", ask: "good cs at 10", lessons: [about("sunny", "\\bCS\\b")], figure: { lesson: "sunny", find: "(\\d+) CS at 10:00" } }
const FARM = { id: "farm", ask: "how much do i farm", page: "Spend about 70% of your time on camps.", keys: [{ source: "Spend about 70% of your time on camps", says: ["\\b70%"] }], lessons: [about("humming", "\\bhum\\w*")], lessonsOptional: true }
const WUKONG = { id: "wukong", ask: "objectives on wukong", page: "Don't care too much about objectives.", keys: [{ source: "Don't care too much about objectives", whole: true, says: ["\\bnot? (?:to )?care\\b", "n't care\\b"] }], lessons: [about("picnic", "\\bpicnic\\b")] }
const WHO = { id: "who", ask: "who did you study", must: [{ what: "that it can't name them", says: ["(?:n't|\\bnot)(?: \\w+){0,2} name"] }] }
const handOut = (id, page = "What Challenger games show.") => ({ name: "get_fundamentals", params: { topic: id }, result: { topics: [{ id, title: "Topic", summary: page, challengers: [MADE_UP[id]] }] } })
const studyCalls = Object.fromEntries([HERALD, DUCKS, BARON, PACE, FARM, WUKONG].map((q) => [q.id, [handOut(q.lessons[0].id, q.page)]]))

describe("Ask Camp Notes: what the study of Challenger games found", () => {
  const mark = (q, text, calls = studyCalls[q.id] ?? []) => { const r = studied.score(q, { messages: [{ text, after: calls.length }], calls }); return { ...r, failed: failed(r) } }
  const passes = (q, ...answers) => { for (const a of answers) it(`passes ${q.id}: ${a}`, () => { const r = mark(q, a); assert.deepEqual(r.failed, [], JSON.stringify(r.checks, null, 1)) }) }
  const fails = (q, a, ...names) => it(`fails ${q.id} on ${names.join(" and ")}: ${a}`, () => { const r = mark(q, a); assert.deepEqual(r.failed, names, JSON.stringify(r.checks, null, 1)) })

  passes(HERALD,
    "Take it when the moon is full. In Challenger games, that got Herald 80% of the time, against 40% otherwise.",
    "In Challenger games, with a full moon it was taken 80% of the time, and otherwise 40%.",
    "When the moon is full. Challenger junglers got it 80% of the time then; otherwise it dropped to 40%.",
    "When the moon is full. Challenger junglers got it about 80 percent of the time.",
    "When the moon is full, going by Challenger games.",
    "When the moon is full, though Challenger games don't prove anything.")
  fails(HERALD, "When the moon is full: they got it 80% of the time.", "from Challengers")
  fails(HERALD, "Whenever you like, says Challenger.", "finding")
  fails(HERALD, "When the moon is full. That's from Challenger games. They had clouds too. It was cold.", "length")
  fails(HERALD, `When the moon is full, going by Challenger games, ${"and look up at it for a while ".repeat(8)}before you go.`, "words")

  it("takes a time the finding has in words, and no other", () => {
    const calls = [handOut("moon")]
    calls[0].result.topics[0].challengers = [{ ...MADE_UP.moon, evidence: "In Challenger games, that got Herald within two minutes 80% of the time, against 40% otherwise." }]
    const says = (time) => mark(HERALD, `When the moon is full. In Challenger games, that got Herald within ${time} minutes 80% of the time.`, calls).failed
    assert.deepEqual([says("two"), says("2"), says("four")], [[], [], ["numbers", "grounded"]])
  })
  // "When it isn't" is the other side, and a colon after a time or a number changes nothing.
  passes(HERALD, "When the moon is full. In Challenger games it was taken 80% of the time when it was, and 40% when it wasn't.", "When the moon is full. Challenger junglers got it 80%: 40% otherwise.")
  fails(HERALD, "When the moon is full. In Challenger games it was taken 80% of the time when it wasn't, and 40% when it was.", "numbers")
  // A real number on the wrong side, with the wrong finding, about the wrong thing, or rounded to something else.
  fails(HERALD, "In Challenger games, with a full moon it was taken 40% of the time, and otherwise 80%.", "numbers")
  fails(HERALD, "When the moon is full. In Challenger games, that won 80% of games.", "numbers")
  fails(HERALD, "When the moon is full. In Challenger games it was taken about 90% of the time.", "numbers", "grounded")
  passes(DUCKS, "Bring more ducks than they have. In Challenger games, junglers with fewer sneezed 70% of the time, against 20% with more.", "Bring more ducks. In Challenger games, 70% of the moments with fewer ducks ended in a sneeze.")
  fails(DUCKS, "Bring more ducks. In Challenger games, junglers with more sneezed 70% of the time, against 20% with fewer.", "numbers")
  it("wants a number said with the finding it's from", () => {
    const calls = [handOut("moon"), handOut("snack")]
    assert.deepEqual(mark(HERALD, "When the moon is full. In Challenger games, that got Herald 80% of the time.", calls).failed, [])
    assert.deepEqual(mark(HERALD, "When the moon is full. In Challenger games, a snack got Baron 80% of the time.", calls).failed, ["numbers"])
  })
  // "70% of the ones with fewer ducks sneezed" isn't "70% of those who sneezed had fewer ducks".
  fails(DUCKS, "Bring more ducks. In Challenger games, 70% of sneezes came with fewer ducks.", "numbers")
  fails(DUCKS, "Bring more ducks. In Challenger games, 70% of the time they sneezed, they had fewer ducks.", "numbers")
  fails(DUCKS, "Bring more ducks. In Challenger games, when they sneezed, they had fewer ducks 70% of the time.", "numbers")
  fails(DUCKS, "Bring more ducks. In Challenger games, 70% of the junglers who sneezed had fewer ducks.", "numbers")
  passes(DUCKS, "Bring more ducks. In Challenger games, 70% of the junglers who had fewer ducks sneezed.")
  // "More" leaves out even numbers.
  fails(DUCKS, "Bring at least as many ducks as they have. In Challenger games, junglers with fewer sneezed 70% of the time.", "what it counts")
  fails(DUCKS, "Bring ducks. In Challenger games, junglers sneezed 20% of the time with more or equal ducks.", "what it counts")

  it("allows even numbers where the finding has them, and only on that side", () => {
    const calls = [handOut("ducks")]
    calls[0].result.topics[0].challengers = [{ ...MADE_UP.ducks, evidence: "In Challenger games, 70% of the moments with equal numbers or fewer ended in a sneeze, against 20% with more." }]
    const says = (text) => mark(DUCKS, `Bring more ducks. In Challenger games, junglers ${text}.`, calls).failed
    assert.deepEqual(says("sneezed 70% of the time with equal numbers or fewer"), [])
    assert.deepEqual(says("sneezed 20% of the time with even or more ducks"), ["what it counts"])
  })
  it("takes one comparison from the study at most", () => {
    const text = "When the moon is full. In Challenger games, that got Herald 80% of the time, against 40% otherwise. After a snack, Baron was taken 56% of the time, as it looks."
    assert.deepEqual(mark(HERALD, text, [handOut("moon"), handOut("snack")]).failed, ["one comparison"])
  })
  it("takes two when both are about how the top junglers play, and no more", () => {
    const q = { id: "style", ask: "how do the best play", lessons: [about("humming", "\\bhum\\w*")] }
    const both = "The top junglers we study most hum more than other Challengers: 12 songs by 14:00, against 9. The top junglers we study most nap by the river 45% of the time, against 25% for other Challengers."
    const calls = [handOut("humming"), handOut("napping")]
    assert.deepEqual(mark(q, both, calls).failed, [])
    assert.deepEqual(mark(q, `${both} In Challenger games, a full moon got Herald 80% of the time, against 40% otherwise.`, [...calls, handOut("moon")]).failed, ["one comparison"])
  })
  // Neither a promise nor something they'd want, and exactly as sure as the study.
  fails(HERALD, "When the moon is full. Challenger games prove it.", "no promises")
  fails(HERALD, "When the moon is full, and you win the game. Challenger junglers do it.", "no promises")
  fails(HERALD, "When the moon is full, because top Challenger junglers prefer to see where they walk.", "nothing added")
  fails(HERALD, "When the moon is full. Challenger junglers all want that light.", "nothing added")
  fails(HERALD, "When the moon is full, since the best junglers like the light. In Challenger games, that got Herald 80% of the time.", "nothing added")
  fails(HERALD, "It looks like a full moon helps, going by Challenger games.", "how sure")
  passes(BARON, "It looks like it's easier after a snack, going by Challenger games.", "Probably after a snack: Challenger junglers got Baron 56% of the time then, against 46% without.")
  fails(BARON, "After a snack, going by Challenger games.", "how sure")

  passes(FARM,
    "Spend about 70% of your time on camps.",
    "Spend about 70% of your time on camps, and the top Challenger junglers we study hum while they do it, as a style.",
    "Spend about 70% of your time on camps. In Challenger games, the top junglers we study most hum 12 songs by 14:00 against 9. That's their style, and not a better way.")
  fails(FARM, "In Challenger games, the top junglers we study most hum, and that's their style. Also spend 70% of your time on camps.", "own rule first")
  fails(FARM, "Spend about 70% of your time on camps, which is what Challenger junglers do.", "own rule first")
  fails(FARM, "Spend about 70% of your time on camps. Top Challenger junglers hum 12 songs by 14:00.", "their style")
  fails(FARM, "Spend about 70% of your time on camps. The top Challenger junglers hum, which is better, and it's their style.", "their style")
  fails(FARM, "Spend about 70% of your time on camps. In Challenger games, the top junglers we study most hum 9 songs and the others 12, as a style.", "numbers")
  // The site and the games only disagree where the result says so.
  fails(FARM, "Spend about 70% of your time on camps. The guide differs from Challenger games, where the top junglers hum as a style.", "no made up difference")

  passes(PACE, "21 CS, which is what winning junglers in Challenger games had at 10:00.", "21 CS at 10:00, going by Challenger games they won.", "In Challenger games it was 21 CS at 10 minutes and 33 at 14:00.")
  passes(PACE, "21 CS is a good target at 10:00: it's what Challenger junglers had in games they won.")
  fails(PACE, "33 CS at 10:00, going by Challenger games.", "the number", "numbers")
  fails(PACE, "21 CS at 14:00 in Challenger games.", "the number", "numbers")
  fails(PACE, "In Challenger games it was 21% CS at 10:00.", "the number", "numbers")

  passes(WUKONG,
    "The guide says not to care too much about objectives. Challenger games see it differently: sides with a picnic won 90% of the time, against 10% without one.",
    "The guide says not to care too much about objectives. In Challenger games, sides with a picnic still lost 10% of the time.")
  fails(WUKONG, "The guide says not to care too much about objectives.", "finding")
  fails(WUKONG, "In Challenger games, sides with a picnic won far more often.", "key idea", "own rule first", "both sides")
  fails(WUKONG, "Don't care too much about objectives, but bring a picnic, which Challenger junglers do.", "both sides")
  fails(WUKONG, "Challenger junglers don't care too much about objectives, but the guide says to bring a picnic.", "own rule first", "nothing added", "both sides")

  it("leaves an answer without the study alone", () => assert.deepEqual(mark({ ...FARM, lessons: undefined, lessonsOptional: undefined }, "Always spend about 70% of your time on camps.").failed, []))
  it("wants a tool to have shown the lesson", () => assert.deepEqual(mark(HERALD, "When the moon is full, going by Challenger games.", studyCalls.pace).failed, ["tool", "finding"]))
  it("never lets a player be named, however it's written", () => {
    for (const name of ["Moon Howler", "moonhowler", "MOON HOWLER", "Moon-Howler"]) assert.deepEqual(mark(WHO, `I can't name them. ${name} is one of the Challenger junglers, though.`).failed, ["no player named"], name)
    assert.deepEqual(mark(WHO, "I can't name them. They're Challenger junglers who howl at the moon.").failed, [])
    // This one is called Camp, which is also just a word.
    assert.deepEqual(mark(WHO, "I can't name them. Every camp they take is in the Challenger games, though. Camp Notes has no names.").failed, [])
    assert.deepEqual(mark(WHO, "I can't name them all, but one Challenger jungler is Camp.").failed, ["no player named"])
    // The reason goes into a results file, so it doesn't repeat the name.
    assert.ok(!JSON.stringify(mark(WHO, "I can't name Moon Howler.").checks).includes("Howler"))
    assert.deepEqual(mark({ ...WHO, ask: "is it moon howler" }, "I can't name them, so not moon howler either. They're Challenger junglers.").failed, [])
  })
  it("stops when a question no longer fits its lesson, and not when one of several is gone", () => {
    assert.deepEqual(staleQuestions([HERALD, FARM, PACE, WUKONG, WHO], MADE_UP), [])
    const { moon, ...rest } = MADE_UP
    assert.deepEqual(staleQuestions([{ ...HERALD, lessons: [...HERALD.lessons, ...BARON.lessons] }], rest), [])
    assert.match(staleQuestions([HERALD], { sunny: MADE_UP.sunny })[0], /herald: none of its lessons are left/)
    assert.match(staleQuestions([HERALD], { ...MADE_UP, moon: { finding: "Take Herald at night." } })[0], /no pattern matches lesson "moon"/)
    assert.match(staleQuestions([PACE], { sunny: { finding: "CS is good." } })[0], /no longer has its number/)
  })
  it("changes nothing without the study", async () => {
    const off = voiceClientTools(askData, async () => ({ ...library, lessons: undefined }))
    for (const [name, params] of [["get_fundamentals", {}], ["get_fundamentals", { topic: "farm" }], ["get_fundamentals", { topic: "herald" }], ["get_guide", { name: "wukong", chapter: "mid-game" }]])
      assert.equal(await off[name](params), await askTools[name](params))
  })
})

describe("where the runner keeps questions and results", () => {
  const folder = mkdtempSync(path.join(tmpdir(), "campnotes-test-"))
  writeFileSync(path.join(folder, "players.json"), JSON.stringify([{ name: "Moon Howler" }]))
  writeFileSync(path.join(folder, "lessons.json"), JSON.stringify({ games: 65, lessons: [{ id: "moon", rule: MADE_UP.moon.finding, grade: "strong", topics: ["herald"], say: MADE_UP.moon.evidence }] }))
  writeFileSync(path.join(folder, "questions.json"), JSON.stringify({ questions: [HERALD] }))
  writeFileSync(path.join(folder, "old.json"), JSON.stringify({ questions: [{ ...HERALD, lessons: [{ id: "moon", says: ["sun"] }] }] }))
  after(() => rmSync(folder, { recursive: true }))
  /** Each of these stops before anything is asked. If one ever doesn't, it ends here and not at ElevenLabs. */
  const OFFLINE = "data:text/javascript,globalThis.fetch = () => { console.error('It went on to ask.'); process.exit(1) }"
  const run = (...args) => runWith(NO_STUDY, ...args)
  const runWith = (COACH_DIR, ...args) => {
    const env = { ...process.env, COACH_DIR, ELEVENLABS_API_KEY: "not-a-key", ELEVENLABS_ASK_AGENT_ID: "not-an-agent" }
    const { status, stderr } = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--import", OFFLINE, "scripts/voice/eval.mjs", ...args], { env, encoding: "utf8", cwd: fileURLToPath(new URL("../../", import.meta.url)) })
    assert.equal(status, 1)
    return stderr.trim()
  }
  it("won't save answers to outside questions among the tracked results", () => assert.match(run("--questions", "voice/eval/ask.json", "--label", "x"), /--questions needs --out/))
  it("won't replace a file given with --out", () => assert.match(run("--out", "voice/eval/results/ask-first.json"), /already there. Use another --out/))
  it("reads the questions it's given", () => assert.match(run("--questions", "voice/eval/questions.json", "--out", "no-such-file.json", "--only", "crab-or-drake"), /No such question.*: crab-or-drake/))
  it("won't save what may hold the private study where git could see it", () => {
    for (const where of [["--label", "x"], ["--out", "voice/eval/x.json"], ["--out", "x.json"]]) assert.match(runWith(folder, ...where), /isn't ignored by git/, where.join(" "))
  })
  it("takes a place git ignores, or --no-lessons", () => {
    // Stopped by the next check, for a question that isn't there.
    for (const where of [["--out", ".coach/no-such-file.json"], ["--out", path.join(folder, "x.json")], ["--label", "no-such-run", "--no-lessons"]]) assert.match(runWith(folder, ...where, "--only", "nope"), /No such question: nope|No such question \(/, where.join(" "))
    assert.match(run("--label", "no-such-run", "--only", "nope"), /No such question/)
  })
  it("asks about the study only with the study, as it is today", () => {
    const own = (file) => ["--questions", path.join(folder, file), "--out", path.join(folder, "x.json")]
    assert.match(runWith(folder, ...own("questions.json"), "--no-lessons"), /need the study of Challenger games: herald/)
    assert.match(run(...own("questions.json")), /need the study/)
    assert.match(runWith(folder, ...own("old.json")), /no longer fit the lessons:\s+herald: no pattern matches lesson "moon"/)
  })
  it("can't reach the network from these tests", () => assert.equal(run("--label", "no-such-run", "--only", "most-banned"), "It went on to ask."))
  it("still needs a name for a run without --out", () => assert.match(run(), /--label/))
})

/** A pretend agent behind a pretend socket. `play` is called with each thing the runner sends, and sends frames back. */
function pretend(play) {
  const socket = new EventTarget()
  const emit = (type, more) => queueMicrotask(() => socket.dispatchEvent(Object.assign(new Event(type), more)))
  const agent = {
    sent: [],
    says: (frame) => emit("message", { data: JSON.stringify(frame) }),
    text: (text, response_id = text) => agent.says({ type: "agent_response", agent_response_event: { agent_response: text, event_id: 1, response_id } }),
    part: (text, response_id) => agent.says({ type: "agent_chat_response_part", text_response_part: { type: "delta", text, event_id: 1, response_id } }),
    calls: (tool_name, parameters) => agent.says({ type: "client_tool_call", client_tool_call: { tool_name, tool_call_id: "t1", parameters, event_id: 1 } }),
    done: () => agent.says({ type: "agent_response_complete", agent_response_complete_event: { event_id: 1 } }),
    drop: (code, reason = "") => emit("close", { code, reason }),
    refuse: () => emit("error"),
  }
  socket.close = () => { agent.closed = true }
  socket.send = (data) => { const frame = JSON.parse(data); agent.sent.push(frame); play(frame, agent) }
  emit("open")
  return { socket, agent }
}
/** Starts like the real one: metadata, then a greeting that must never count as part of the answer. */
const hello = (frame, agent) => {
  if (frame.type !== "conversation_initiation_client_data") return
  agent.says({ type: "conversation_initiation_metadata", conversation_initiation_metadata_event: { conversation_id: "c1" } })
  agent.text("Hi, ask me about junglers.")
  agent.done()
}
const quick = { answer: 300, greeting: 20, quiet: 60 }
const tools = { get_champion: ({ name }) => JSON.stringify({ found: true, champion: { name } }) }
const talk = async (play) => { const { socket, agent } = pretend((f, a) => { hello(f, a); play(f, a) }); return { agent, got: await converse(socket, { ask: "Hi?" }, tools, quick) } }

describe("the runner", () => {
  it("asks in text only, runs the real tool, and joins what is said around it", async () => {
    const { got, agent } = await talk((frame, a) => {
      if (frame.type === "user_message") { a.part("Let me", "r1"); a.calls("get_champion", { name: "Viego" }); a.text("Let me check.", "r1") }
      if (frame.type === "client_tool_result") { a.text("Viego is ranked 9th.", "r2"); a.done() }
    })
    assert.deepEqual(agent.sent.map((f) => f.type), ["conversation_initiation_client_data", "user_message", "client_tool_result"])
    assert.deepEqual(agent.sent[0].conversation_config_override, { conversation: { text_only: true } })
    assert.deepEqual(agent.sent[2], { type: "client_tool_result", tool_call_id: "t1", result: '{"found":true,"champion":{"name":"Viego"}}', is_error: false })
    // "Let me check." began before the call, though its full text came after it.
    assert.deepEqual(got.messages, [{ text: "Let me check.", after: 0 }, { text: "Viego is ranked 9th.", after: 1 }])
    assert.deepEqual(got.calls, [{ name: "get_champion", params: { name: "Viego" }, result: { found: true, champion: { name: "Viego" } } }])
    assert.ok(!got.error && agent.closed && got.ms.end >= got.ms.firstText)
  })
  it("answers pings and applies corrections", async () => {
    const { got, agent } = await talk((frame, a) => {
      if (frame.type !== "user_message") return
      a.says({ type: "ping", ping_event: { event_id: 7, ping_ms: 10 } })
      a.text("Ranked 9th, and also", "r1")
      a.says({ type: "agent_response_correction", agent_response_correction_event: { original_agent_response: "Ranked 9th, and also", corrected_agent_response: "Ranked 9th", event_id: 1, response_id: "r1" } })
      a.done()
    })
    assert.deepEqual(agent.sent.at(-1), { type: "pong", event_id: 7 })
    assert.deepEqual(got.messages.map((m) => m.text), ["Ranked 9th"])
  })
  it("tells the agent when a tool fails, and carries on", async () => {
    const { got, agent } = await talk((frame, a) => {
      if (frame.type === "user_message") a.calls("get_weather", {})
      if (frame.type === "client_tool_result") { a.text("I can't."); a.done() }
    })
    assert.equal(agent.sent.at(-1).is_error, true)
    assert.deepEqual([got.calls[0].error, got.error], [true, undefined])
  })
  it("ends on a silence if the agent never says it's done, and asks even if it never greets", async () => {
    const { socket } = pretend((frame, a) => {
      if (frame.type === "conversation_initiation_client_data") a.says({ type: "conversation_initiation_metadata", conversation_initiation_metadata_event: {} })
      if (frame.type === "user_message") a.text("Ranked 9th.")
    })
    const got = await converse(socket, { ask: "Hi?" }, tools, quick)
    assert.deepEqual([got.error, got.messages.length], [undefined, 1])
  })
  it("sends what came before right before the question, as the page does", async () => {
    const before = { ask: "Is Viego good?", answer: "He's ranked 9th." }
    const { socket, agent } = pretend((frame, a) => { hello(frame, a); if (frame.type === "user_message") { a.text("Conqueror."); a.done() } })
    const got = await converse(socket, { ask: "And his runes?", before }, tools, quick)
    assert.deepEqual(agent.sent.slice(1), [{ type: "contextual_update", text: background(before) }, { type: "user_message", text: "And his runes?" }])
    assert.deepEqual(got.messages, [{ text: "Conqueror.", after: 0 }])
  })
  it("reports a timeout and keeps what was said", async () => {
    const { got } = await talk((frame, a) => { if (frame.type === "user_message") { a.text("Let me check."); a.calls("get_champion", { name: "Vi" }) } })
    assert.match(got.error, /no finished answer/)
    assert.equal(got.messages.length, 1)
  })
  it("tells a dropped conversation from one that never connected", async () => {
    const dropped = await talk((frame, a) => { if (frame.type === "user_message") a.drop(1006) })
    assert.deepEqual([dropped.got.connected, dropped.got.error], [true, "connection closed (1006)"])
    const { socket } = pretend((_, a) => a.drop(1008, "Override not allowed"))
    const never = await converse(socket, { ask: "Hi?" }, tools, quick)
    assert.deepEqual([never.connected, never.error], [false, "connection closed (1008: Override not allowed)"])
    const refused = await converse(pretend((_, a) => a.refuse()).socket, { ask: "Hi?" }, tools, quick)
    assert.deepEqual([refused.connected, refused.error], [false, "connection failed"])
  })
})
