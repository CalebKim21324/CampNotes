// Tests how Ask Camp Notes asks Claude, with a pretend Claude Code that connects to the tools like the real one. Uses no
// network and none of the plan.
// Run with: node --experimental-strip-types --no-warnings --test scripts/voice/claude.test.mjs
import "./alias.mjs"

import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, test } from "node:test"
import { fileURLToPath } from "node:url"

const { askClaude, promptFor } = await import("@/lib/voice/claude")

const folder = mkdtempSync(path.join(tmpdir(), "campnotes-test-"))
after(() => rmSync(folder, { recursive: true }))

/** A Claude Code that runs `code`, which can use: args, prompt, call(method, params) to reach the tools, and say(result). */
let made = 0
function pretend(code) {
  const file = path.join(folder, `${++made}.mjs`)
  writeFileSync(file, `
    const args = process.argv.slice(2)
    const option = (name) => args[args.indexOf(name) + 1]
    let prompt = ""
    for await (const chunk of process.stdin.setEncoding("utf8")) prompt += chunk
    const [server] = Object.values(JSON.parse(option("--mcp-config")).mcpServers)
    const post = (body, headers = server.headers) => fetch(server.url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) })
    const call = async (method, params) => (await post({ jsonrpc: "2.0", id: 1, method, params })).json()
    const say = (result, more) => console.log(JSON.stringify({ type: "result", is_error: false, result: typeof result === "string" ? result : JSON.stringify(result), ...more }))
    ${code}`)
  return [process.execPath, file]
}
const tools = { get_champion: async ({ name }) => JSON.stringify({ champion: name }), get_build: async () => { throw new Error("no builds") } }
const ask = (code, more) => askClaude({ question: "Is Viego good?", tools, claude: pretend(code), ...more })
const problemOf = (promise) => promise.then(() => "none", (error) => error.problem)

test("Claude gets the six tools, calls one, and its answer comes back", async () => {
  const got = JSON.parse(await ask(`
    const { result: hello } = await call("initialize", { protocolVersion: "2025-06-18" })
    const ready = (await post({ jsonrpc: "2.0", method: "notifications/initialized" })).status
    const { result: { tools } } = await call("tools/list")
    const { result: used } = await call("tools/call", { name: "get_champion", arguments: { name: "Viego" } })
    say({ hello, ready, tools, used, prompt })`))
  assert.equal(got.hello.protocolVersion, "2025-06-18")
  assert.equal(got.ready, 202)
  const written = JSON.parse(readFileSync(new URL("../../voice/tools.json", import.meta.url), "utf8"))
  assert.deepEqual(got.tools, written.map(({ name, description, input_schema }) => ({ name, description, inputSchema: input_schema })))
  assert.equal(got.tools.length, 6)
  assert.deepEqual(got.used, { content: [{ type: "text", text: '{"champion":"Viego"}' }] })
  assert.equal(got.prompt, "Is Viego good?")
})

test("a tool that fails or doesn't exist is an error Claude can read", async () => {
  const got = JSON.parse(await ask(`say([await call("tools/call", { name: "get_build" }), await call("tools/call", { name: "toString" }), await call("resources/list")])`))
  assert.deepEqual([got[0].result.isError, got[0].result.content[0].text], [true, "Error: no builds"])
  assert.deepEqual([got[1].error.code, got[2].error.code], [-32601, -32601])
})

test("nobody else on the computer can use the tools", async () => {
  const call = `{ jsonrpc: "2.0", id: 1, method: "tools/list" }`
  assert.deepEqual(JSON.parse(await ask(`say([(await post(${call}, {})).status, (await post(${call}, { Authorization: "Bearer guess" })).status, new URL(server.url).hostname])`)), [401, 401, "127.0.0.1"])
})

test("it runs on the plan, with only these tools and none of the owner's settings", async () => {
  const keys = { ANTHROPIC_API_KEY: "a", ANTHROPIC_AUTH_TOKEN: "b", RIOT_API_KEY: "c", CLAUDE_CODE_SESSION_ID: "d" }
  Object.assign(process.env, keys)
  try {
    const { args, env, folder } = JSON.parse(await ask(`say({ args, env: Object.keys(process.env), folder: process.cwd() })`))
    for (const key of Object.keys(keys)) assert.ok(!env.includes(key), key)
    const option = (name) => args[args.indexOf(name) + 1]
    assert.deepEqual(["--tools", "--setting-sources", "--allowedTools", "--permission-mode"].map(option), ["", "", "mcp__camp", "dontAsk"])
    assert.ok(args.includes("--strict-mcp-config") && args.includes("--no-session-persistence"))
    assert.match(option("--system-prompt"), /You are Ask Camp Notes/)
    assert.ok(!path.resolve(folder).startsWith(fileURLToPath(new URL("../../", import.meta.url)).replace(/[\\/]$/, "")))
  } finally {
    for (const key of Object.keys(keys)) delete process.env[key]
  }
})

test("what was said before goes in front of the question", async () => {
  const history = [{ ask: "Is Viego good?", answer: "He's ranked 9th." }, { ask: "And Vi?", answer: "She's 12th." }]
  assert.equal(await ask("say(prompt)", { question: "Who bans her?", history }), promptFor("Who bans her?", history))
  assert.match(promptFor("Who bans her?", history), /^The player asked before: "Is Viego good\?" Your answer was: "He's ranked 9th\."\n\n.*"And Vi\?".*\n\nWho bans her\?$/)
})

test("each way it can fail has its own name", async () => {
  const failed = (text, more = "{}") => problemOf(ask(`say(${JSON.stringify(text)}, { is_error: true, ...${more} }); process.exit(1)`))
  assert.deepEqual(
    await Promise.all([
      failed("You've hit your usage limit · resets 3am"), failed("Too many requests", "{ api_error_status: 429 }"), failed("Not logged in · Please run /login"), failed("API Error: 500"),
      problemOf(ask(`say("")`)), problemOf(ask(`console.log("not json")`)), problemOf(ask("process.exit(3)")),
      problemOf(askClaude({ question: "Hi?", tools, claude: [path.join(folder, "nowhere.exe")] })),
    ]),
    ["limit", "limit", "not-configured", "unavailable", "unavailable", "unavailable", "unavailable", "not-configured"],
  )
})

test("the answer doesn't wait for Claude Code to close", async () => {
  const start = performance.now()
  assert.equal(await ask(`say("Yes."); setTimeout(() => {}, 5000)`), "Yes.")
  assert.ok(performance.now() - start < 4000)
})

test("leaving the page stops Claude", async () => {
  const [started, finished] = ["started", "finished"].map((name) => path.join(folder, name))
  const leave = new AbortController()
  const asked = problemOf(ask(`const { writeFileSync } = await import("node:fs"); writeFileSync(${JSON.stringify(started)}, ""); setTimeout(() => writeFileSync(${JSON.stringify(finished)}, ""), 1000)`, { signal: leave.signal }))
  while (!existsSync(started)) await new Promise((r) => setTimeout(r, 20))
  leave.abort()
  assert.equal(await asked, "unavailable")
  await new Promise((r) => setTimeout(r, 1300))
  assert.ok(!existsSync(finished))
})

/** What the route answers in a given place, without ever getting as far as Claude. */
function statusIn(place, requests) {
  const code = `import "./scripts/voice/alias.mjs"
    const { POST } = await import("@/app/api/ask/route")
    const out = []
    for (const [headers, body] of ${JSON.stringify(requests)}) out.push((await POST(new Request("http://localhost:3000/api/ask", { method: "POST", headers, body }))).status)
    console.log(out.join(" "))`
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(SHOW_DRAFTS|VERCEL|VERCEL_ENV|NODE_ENV|NODE_TEST_CONTEXT)$/.test(k)))
  const { stdout, stderr } = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", code], { env: { ...env, NODE_ENV: "production", ...place }, encoding: "utf8", cwd: fileURLToPath(new URL("../../", import.meta.url)) })
  assert.ok(stdout, stderr)
  return stdout.trim()
}
const good = [{ host: "localhost:3000", origin: "http://localhost:3000" }, JSON.stringify({ question: "Is Viego good?" })]

test("the route isn't there on the live site, or on a preview", () => {
  assert.equal(statusIn({}, [good]), "404")
  assert.equal(statusIn({ VERCEL: "1", VERCEL_ENV: "preview", SHOW_DRAFTS: "1" }, [good]), "404")
})

test("the route only takes a proper question from its own page on this computer", () => {
  const from = (host, origin) => [{ host, ...(origin && { origin }) }, good[1]]
  const strangers = [from("localhost:3000"), from("localhost:3000", "https://example.com"), from("localhost:3000", "http://localhost:4000"), from("localhost:3000", "null"), from("192.168.1.5:3000", "http://192.168.1.5:3000"), from("evil.example", "http://evil.example")]
  const bad = ["", "null", "{}", '{"question":"  "}', '{"question":7}', JSON.stringify({ question: "x".repeat(301) })].map((body) => [good[0], body])
  assert.equal(statusIn({ SHOW_DRAFTS: "1" }, [...strangers, ...bad]), [...strangers.map(() => 403), ...bad.map(() => 400)].join(" "))
})
