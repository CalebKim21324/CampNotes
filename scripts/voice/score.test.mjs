// Hand-written good and bad answers for the scorer, then the runner against a pretend agent. Nothing here uses the network.
// Run with: node --experimental-strip-types --no-warnings --test scripts/voice/score.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, it } from "node:test"
import { converse } from "./eval.mjs"
import { scorer } from "./score.mjs"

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
const talk = async (play) => { const { socket, agent } = pretend((f, a) => { hello(f, a); play(f, a) }); return { agent, got: await converse(socket, "Hi?", tools, quick) } }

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
    const got = await converse(socket, "Hi?", tools, quick)
    assert.deepEqual([got.error, got.messages.length], [undefined, 1])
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
    const never = await converse(socket, "Hi?", tools, quick)
    assert.deepEqual([never.connected, never.error], [false, "connection closed (1008: Override not allowed)"])
    const refused = await converse(pretend((_, a) => a.refuse()).socket, "Hi?", tools, quick)
    assert.deepEqual([refused.connected, refused.error], [false, "connection failed"])
  })
})
