// Tests how Ask Camp Notes answers visitors: through the Claude API, with a pretend one here. Uses no network and no credit.
// Run with: node --experimental-strip-types --no-warnings --test scripts/voice/api.test.mjs
import "./alias.mjs"

import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

process.env.ASK_ANTHROPIC_KEY = "the-key-for-ask"
const { askApi } = await import("@/lib/voice/api")
const { briefing, promptFor } = await import("@/lib/voice/ask")
const { mayAsk } = await import("@/lib/voice/limit")

const tools = { get_champion: async ({ name }) => JSON.stringify({ champion: name }), get_build: async () => { throw new Error("no builds") } }
const usage = { input_tokens: 10, output_tokens: 5 }
const say = (text, stop_reason = "end_turn", more) => ({ content: [{ type: "text", text }], stop_reason, usage, ...more })
const use = (...calls) => ({ content: [{ type: "thinking", thinking: "", signature: "abc" }, ...calls.map(([name, input], i) => ({ type: "tool_use", id: `call_${i}`, name, input }))], stop_reason: "tool_use", usage })
const fail = (status, message, type = "invalid_request_error") => Response.json({ type: "error", error: { type, message } }, { status, headers: { "x-should-retry": "false" } })

/** Asks, with these replies from Claude in turn. Gives back the answer or the problem, and the requests that were made. */
async function ask(replies, more) {
  const requests = []
  const fetch = async (url, { body, headers, signal }) => {
    signal?.throwIfAborted()
    requests.push({ url: String(url), headers: new Headers(headers), body: JSON.parse(body) })
    const reply = replies[Math.min(requests.length, replies.length) - 1]
    return reply instanceof Response ? reply : Response.json(reply)
  }
  const got = await askApi({ question: "Is Viego good?", tools, fetch, ...more }).then((answer) => ({ answer }), (e) => ({ problem: e.problem, message: e.message }))
  return { ...got, requests }
}

test("the first request has the prompt, the six tools and the question", async () => {
  const { answer, requests } = await ask([say(" He's ranked 9th. ")])
  assert.equal(answer, "He's ranked 9th.")
  const [{ url, headers, body }] = requests
  assert.equal(url.split("?")[0], "https://api.anthropic.com/v1/messages")
  assert.match(headers.get("authorization") ?? headers.get("x-api-key"), /^(Bearer )?the-key-for-ask$/)
  assert.deepEqual(body.tools, JSON.parse(readFileSync(new URL("../../voice/tools.json", import.meta.url), "utf8")))
  assert.equal(body.tools.length, 6)
  assert.deepEqual(body.system, [{ type: "text", text: readFileSync(new URL("../../voice/prompt.md", import.meta.url), "utf8"), cache_control: { type: "ephemeral" } }])
  assert.deepEqual(body.messages, [{ role: "user", content: "Is Viego good?" }])
  assert.deepEqual([body.model, body.output_config, body.fallbacks, headers.get("anthropic-beta")], ["claude-sonnet-5-6", { effort: "low" }, "default", "server-side-fallback-2026-07-01"])
  // Sonnet 5.6 turns a request down for having any of these.
  for (const no of ["thinking", "tool_choice", "temperature", "top_p", "top_k"]) assert.ok(!(no in body), no)
})

test("tools are used, and Claude's turn goes back exactly as it came", async () => {
  const turn = use(["get_champion", { name: "Viego" }], ["get_build", {}], ["toString", {}])
  const spent = []
  const { answer, requests } = await ask([turn, say("Yes.")], { used: (u) => spent.push(u) })
  assert.equal(answer, "Yes.")
  assert.deepEqual(requests[1].body.messages, [
    { role: "user", content: "Is Viego good?" },
    { role: "assistant", content: turn.content },
    { role: "user", content: [
      { type: "tool_result", tool_use_id: "call_0", content: '{"champion":"Viego"}' },
      { type: "tool_result", tool_use_id: "call_1", content: "Error: no builds", is_error: true },
      { type: "tool_result", tool_use_id: "call_2", content: "Error: There is no such tool", is_error: true },
    ] },
  ])
  assert.deepEqual(spent, [usage, usage])
})

test("one question gets six lookups, however many Claude asks for", async () => {
  const names = Array.from({ length: 5 }, (_, i) => ["get_champion", { name: `Champion ${i}` }])
  const { answer, requests } = await ask([use(...names), use(...names), say("Yes.")])
  assert.equal(answer, "Yes.")
  const given = requests[2].body.messages.filter((m) => m.role === "user").slice(1).map((m) => m.content)
  // Each call still gets a result, or the API turns the request down.
  assert.deepEqual(given.map((g) => g.map((r) => !r.is_error)), [[true, true, true, true, true], [true, false, false, false, false]])
  assert.match(given[1][1].content, /too much to look up/)
})

test("only who has the Challenger study hears about it", async () => {
  const sent = async (study) => { const { body } = (await ask([say("Yes.")], { study })).requests[0]; return { text: JSON.stringify([body.system, body.tools]), body } }
  const visitor = await sent(false)
  assert.doesNotMatch(visitor.text, /challenger|study/i)
  // The public copy of the site doesn't have the file.
  if (!existsSync(new URL("../../voice/challengers.json", import.meta.url))) return
  const owner = await sent(true)
  assert.match(owner.text, /# Challenger games.*# How to answer/)
  const topics = ({ body }) => body.tools.find((t) => t.name === "get_fundamentals").input_schema.properties.topic.enum
  assert.deepEqual(topics(owner).slice(0, topics(visitor).length), topics(visitor))
  assert.ok(topics(owner).includes("their-jungler-died") && !topics(visitor).includes("their-jungler-died"))
  // Asking for one doesn't change the other.
  assert.deepEqual(briefing().tools, visitor.body.tools)
})

test("what was said before goes in front of the question", async () => {
  const history = [{ ask: "Is Viego good?", answer: "He's ranked 9th." }]
  const { requests } = await ask([say("Yes.")], { question: "Who bans him?", history })
  assert.deepEqual(requests[0].body.messages, [{ role: "user", content: promptFor("Who bans him?", history) }])
})

test("each way it can fail has its own name", async () => {
  const problemOf = async (reply) => (await ask([reply])).problem
  assert.deepEqual(
    await Promise.all([
      fail(400, "Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing."),
      fail(400, "You have reached your specified API usage limits. You will regain access on 2027-01-01 at 00:00 UTC."),
      fail(400, "You have reached your specified workspace API usage limits. You will regain access on 2027-01-01 at 00:00 UTC."),
      fail(402, "Payment needed", "billing_error"), fail(429, "Too many", "rate_limit_error"),
      say("", "refusal", { stop_details: { type: "refusal", category: "general_harms" } }),
      fail(401, "invalid x-api-key", "authentication_error"), fail(400, "tools.0: wrong"), fail(529, "Overloaded", "overloaded_error"),
      say(""), say("Start at red and then", "max_tokens"),
    ].map(problemOf)),
    ["limit", "limit", "limit", "limit", "limit", "refused", "unavailable", "unavailable", "unavailable", "unavailable", "unavailable"],
  )
})

test("it stops after 8 turns, and when nobody is waiting any more", async () => {
  const forever = await ask([use(["get_champion", { name: "Viego" }])])
  assert.deepEqual([forever.problem, forever.requests.length], ["unavailable", 8])
  const left = await ask([say("Yes.")], { signal: AbortSignal.abort() })
  assert.deepEqual([left.problem, left.requests.length], ["unavailable", 0])
})

test("one visitor gets 10 questions a day, and everyone together 40", () => {
  const count = (visitor, times, day) => Array.from({ length: times }, () => mayAsk(visitor, new Date(day))).filter(Boolean).length
  assert.equal(count("a", 15, "2027-01-01T08:00:00Z"), 10)
  assert.equal(count("b", 1, "2027-01-01T23:59:59Z"), 1)
  assert.equal(count("a", 15, "2027-01-02T00:00:00Z"), 10)
  assert.equal(Array.from({ length: 20 }, (_, i) => count(`c${i}`, 20, "2027-01-02T10:00:00Z")).reduce((a, b) => a + b), 30)
})

/** What the route answers in a given place, one request after the other, with a Claude API that always says yes. */
function answersIn(place, requests) {
  const code = `import "./scripts/voice/alias.mjs"
    let calls = 0
    globalThis.fetch = async (url) => String(url).startsWith("https://api.anthropic.com/") ? (calls++, Response.json(${JSON.stringify(say("Yes."))})) : new Response("", { status: 500 })
    const { POST } = await import("@/app/api/ask/route")
    const out = []
    for (const [headers, body] of ${JSON.stringify(requests)}) { const res = await POST(new Request("http://localhost:3000/api/ask", { method: "POST", headers, body })); out.push([res.status, await res.json()]) }
    console.log(JSON.stringify({ calls, out }))`
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(SHOW_DRAFTS|VERCEL|VERCEL_ENV|NODE_ENV|NODE_TEST_CONTEXT|ASK_ANTHROPIC_KEY)$/.test(k)))
  const { stdout, stderr } = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { env: { ...env, NODE_ENV: "production", ...place }, encoding: "utf8", cwd: fileURLToPath(new URL("../../", import.meta.url)) })
  assert.ok(stdout, stderr)
  return JSON.parse(stdout)
}
const statusIn = (place, requests) => answersIn(place, requests).out.map(([status]) => status).join(" ")
const question = JSON.stringify({ question: "Is Viego good?" })
const from = (host, origin, visitor) => [{ host, ...(origin && { origin }), ...(visitor && { "x-forwarded-for": visitor }) }, question]
const good = from("localhost:3000", "http://localhost:3000")
const visitor = (ip) => from("www.campnotes.lol", "https://www.campnotes.lol", ip)
const LIVE = { VERCEL: "1", VERCEL_ENV: "production" }

test("without a key, the route isn't there on the live site or on a preview", () => {
  assert.equal(statusIn({}, [good]), "404")
  assert.equal(statusIn(LIVE, [visitor("1.1.1.1")]), "404")
  assert.equal(statusIn({ VERCEL: "1", VERCEL_ENV: "preview", SHOW_DRAFTS: "1" }, [good]), "404")
})

test("on the owner's computer, it only takes a proper question from its own page there", () => {
  const strangers = [from("localhost:3000"), from("localhost:3000", "https://example.com"), from("localhost:3000", "http://localhost:4000"), from("localhost:3000", "null"), from("192.168.1.5:3000", "http://192.168.1.5:3000"), from("evil.example", "http://evil.example")]
  const bad = ["", "null", "{}", '{"question":"  "}', '{"question":7}', JSON.stringify({ question: "x".repeat(301) })].map((body) => [good[0], body])
  const expected = [...strangers.map(() => 403), ...bad.map(() => 400)].join(" ")
  assert.equal(statusIn({ SHOW_DRAFTS: "1" }, [...strangers, ...bad]), expected)
  assert.equal(statusIn({ ASK_ANTHROPIC_KEY: "k" }, [...strangers, ...bad]), expected)
})

test("with a key, visitors of the live site get answers, and other sites don't", () => {
  const live = { ...LIVE, ASK_ANTHROPIC_KEY: "k" }
  const { calls, out } = answersIn(live, [visitor("1.1.1.1"), from("www.campnotes.lol", "https://example.com"), from("www.campnotes.lol"), [visitor("1.1.1.1")[0], "{}"]])
  assert.deepEqual(out, [[200, { answer: "Yes.", sources: [] }], [403, { error: "forbidden" }], [403, { error: "forbidden" }], [400, { error: "bad_question" }]])
  assert.equal(calls, 1)
})

test("a visitor who asks too much is told so without asking Claude, and others aren't affected", () => {
  const { calls, out } = answersIn({ ...LIVE, ASK_ANTHROPIC_KEY: "k" }, [...Array(11).fill(visitor("1.1.1.1")), visitor("2.2.2.2")])
  assert.deepEqual(out.slice(9), [[200, { answer: "Yes.", sources: [] }], [429, { error: "limit" }], [200, { answer: "Yes.", sources: [] }]])
  assert.equal(calls, 11)
})
