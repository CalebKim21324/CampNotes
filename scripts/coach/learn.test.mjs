// Made-up games and principles for the parts of learning that decide something: which games are read, when a run may start,
// which games are set aside, and what is trusted. Nothing here uses the network, Claude or .coach/.
// Run with: node --test scripts/coach/learn.test.mjs
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtempSync, rmSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { after, describe, it } from "node:test"
import { pathToFileURL } from "node:url"

// Before anything that opens the coach's folder or looks for the key.
const folder = mkdtempSync(path.join(os.tmpdir(), "coach-test-"))
process.env.COACH_DIR = folder
process.env.RIOT_API_KEY = "unused"
after(() => rmSync(folder, { recursive: true, force: true }))

const { bar, count, dice, edge, isSetAside, judge, luck } = await import("./trust.mjs")
const { batches, choose, spotted, thinnest, TOPICS } = await import("./choose.mjs")
const { dayOf, stillToRead, takeLock } = await import("./lock.mjs")
const { did, pick, stopAt } = await import("./blind.mjs")
const { changes, entry, guideIdeas, holdsFor } = await import("./diary.mjs")
const { habits } = await import("./style.mjs")
const { isLimit } = await import("./ask.mjs")
const { readFor } = await import("./read.mjs")
const { digest } = await import("./digest.mjs")

/** Game ids on one side of the split, as many as asked for. */
const ids = (aside, n, from = 1) => { const out = []; for (let i = from; out.length < n; i++) if (isSetAside(`T_${i}`) === aside) out.push(`T_${i}`); return out }
/** Moments spread over games: `good` of every ten went well. */
const cases = (games, puuid, { followed, ignored, each = 1 }) =>
  games.flatMap((game, g) => Array.from({ length: each }, (_, i) => [
    { game, puuid, t: 600, followed: true, good: (g * 7 + i * 3) % 10 < followed },
    { game, puuid, t: 900, followed: false, good: (g * 3 + i * 7) % 10 < ignored },
  ]).flat())
const principle = (id, moments, more = {}) => ({ id, rule: `rule ${id}`, why: "why", unless: "never", topic: "gank", games: 40, cases: moments, ...more })
const blank = { t: 0, m: 0, held: 0 }
/** A game as readFor returns it, with only what's asked for in it. */
const read = (id, more = {}) => ({
  id, puuid: "a", champion: "Vi", foe: "Elise", start: 0, duration: 1800, win: true,
  comps: { ours: { JUNGLE: "Vi" }, theirs: { JUNGLE: "Elise" } }, clear: { level6: null }, resets: [], fights: [], missed: [], minutes: [], invades: [], objectives: [], kills: [], lanes: [],
  lead: Array(31).fill(0), curve: Array.from({ length: 31 }, (_, m) => ({ ...blank, m })), ...more,
})
const side = (id, more = {}) => { const r = read(id, more.read); return { id, puuid: "a", player: "a", focus: false, ...more, read: { ...r, puuid: more.puuid ?? "a" } } }

describe("the split", () => {
  it("sets the same quarter aside every time", () => {
    const all = Array.from({ length: 4000 }, (_, i) => `T_${i}`)
    const aside = all.filter(isSetAside)
    assert.ok(Math.abs(aside.length / all.length - 0.25) < 0.03, `${aside.length} of 4000`)
    assert.deepEqual(all.filter(isSetAside), aside)
  })
  it("never puts set-aside games in a question that may suggest a principle", () => {
    const games = [...ids(true, 5), ...ids(false, 9)].map((id) => ({ id }))
    const groups = batches(games, 4)
    assert.deepEqual(groups.map((b) => [b.setAside, b.games.length]), [[false, 5], [false, 4], [true, 5]])
    for (const b of groups) assert.ok(b.games.every((g) => isSetAside(g.id) === b.setAside))
  })
})

describe("trust", () => {
  const [rest, aside] = [ids(false, 60), ids(true, 20)]
  const strong = { followed: 8, ignored: 3 }
  const nothing = { followed: 5, ignored: 5 }
  const verdict = (list, focus = []) => judge(list, focus)

  it("trusts what holds in both parts", () => {
    assert.equal(verdict([principle("x", [...cases(rest, "a", strong), ...cases(aside, "a", strong)])]).get("x").status, "trusted")
  })
  it("doesn't trust it when the set-aside games point the other way", () => {
    assert.equal(verdict([principle("x", [...cases(rest, "a", strong), ...cases(aside, "a", { followed: 3, ignored: 8 })])]).get("x").status, "disputed")
  })
  it("waits when the set-aside games haven't seen it", () => {
    assert.equal(verdict([principle("x", cases(rest, "a", strong))]).get("x").status, "waiting")
  })
  it("never lets the set-aside games make a weak one look good", () => {
    const x = verdict([principle("x", [...cases(rest, "a", nothing), ...cases(aside, "a", { followed: 10, ignored: 0 })])]).get("x")
    assert.notEqual(x.status, "trusted")
  })
  it("drops what did no good, but not on the word of the set-aside games", () => {
    assert.equal(verdict([principle("x", cases(rest, "a", { followed: 4, ignored: 6 }))]).get("x").status, "beaten")
    assert.notEqual(verdict([principle("x", cases(aside, "a", { followed: 4, ignored: 6, each: 3 }))]).get("x").status, "beaten")
  })
  it("keeps one out when a check by hand says so", () => {
    assert.equal(verdict([principle("x", [...cases(rest, "a", strong), ...cases(aside, "a", strong)], { doubt: "looked closer" })]).get("x").status, "held")
  })
  it("asks for more the more was tried", () => {
    // Good enough alone, but among many that show nothing it could be the lucky one.
    const maybe = principle("x", [...cases(ids(false, 30), "a", { followed: 7, ignored: 4 }), ...cases(aside, "a", strong)])
    const chance = luck(maybe.cases.filter((c) => !isSetAside(c.game)))
    assert.ok(chance > 0.01 && chance < 0.2, `${chance}`)
    assert.equal(verdict([maybe]).get("x").status, "trusted")
    const crowd = Array.from({ length: 60 }, (_, i) => principle(`n${i}`, cases(rest, "a", nothing)))
    assert.notEqual(verdict([maybe, ...crowd]).get("x").status, "trusted")
    assert.equal(bar([0.001, 0.5, 0.9], 0.2), 0.001)
    assert.equal(bar([0.5, 0.9], 0.2), -1)
  })
  it("takes whole games, so one game told many times isn't many", () => {
    const once = cases(ids(false, 6), "a", { followed: 8, ignored: 2 })
    const often = cases(ids(false, 6), "a", { followed: 8, ignored: 2 }).flatMap((c) => Array.from({ length: 10 }, () => c))
    assert.equal(luck(often), luck(once))
  })
  it("gives the same answer every time", () => {
    const x = cases(rest, "a", { followed: 6, ignored: 5 })
    assert.equal(luck(x), luck(x))
    assert.deepEqual(Array.from({ length: 3 }, dice(4)), Array.from({ length: 3 }, dice(4)))
  })
  it("goes by the blind mark when there is one, and leaves out what didn't apply", () => {
    const x = count([{ followed: true, blind: false, good: true }, { followed: true, blind: null, good: true }, { followed: true, good: false }])
    assert.deepEqual(x, { followed: { good: 0, n: 1 }, ignored: { good: 1, n: 1 } })
  })
  it("keeps what holds only for the two focus players as their style, and doesn't drop it", () => {
    const [r, a] = [ids(false, 60, 5000), ids(true, 20, 5000)]
    const x = principle("x", [...cases(rest, "two", strong), ...cases(aside, "two", strong), ...cases(r, "other", { followed: 3, ignored: 7 }), ...cases(a, "other", { followed: 3, ignored: 7 })])
    assert.ok(edge(count(x.cases)) < 0.05)
    const e = verdict([x], ["two"]).get("x")
    assert.deepEqual([e.status, e.style, e.by, e.holds], ["trusted", true, "two", { two: "yes", others: "no" }])
    assert.match(holdsFor(e), /their style/)
    // The other way around it's neither trusted nor theirs.
    assert.notEqual(verdict([x], ["other"]).get("x").status, "trusted")
  })
  it("calls it general when it holds for both", () => {
    const x = principle("x", [...cases(rest, "two", strong), ...cases(aside, "two", strong), ...cases(ids(false, 60, 5000), "other", strong)])
    const e = verdict([x], ["two"]).get("x")
    assert.deepEqual([e.status, e.style, e.holds], ["trusted", false, { two: "yes", others: "yes" }])
  })
})

describe("spotting a situation", () => {
  const when = (signals, more = {}) => ({ from: 0, to: 60, signals, champions: [], ...more })
  it("counts separate moments, not every half minute of one", () => {
    // Drake is up from 5:00 until it's taken at 7:00, and again from 12:00 to the end.
    assert.equal(spotted(when(["drake"]), read("x", { objectives: [{ t: 420, kind: "drake", ours: true }] })), 2)
  })
  it("needs every signal at once, inside the minutes given", () => {
    const r = read("x", { kills: [{ t: 650, ours: true, victim: "Elise" }] })
    assert.equal(spotted(when(["drake", "won-fight"]), r), 1)
    assert.equal(spotted(when(["drake", "won-fight"], { to: 10 }), r), 0)
    assert.equal(spotted(when(["drake", "lost-fight"]), r), 0)
  })
  it("leaves out games without the champion, and moments too late to grade", () => {
    assert.equal(spotted(when(["drake"], { champions: ["Quinn"] }), read("x")), 0)
    assert.equal(spotted(when(["won-fight"]), read("x", { kills: [{ t: 1750, ours: true, victim: "Elise" }] })), 0)
  })
})

describe("choosing games", () => {
  const DAY = 86400e3
  const now = 100 * DAY
  const rare = principle("rare", [], { games: 0, when: { from: 0, to: 60, signals: ["their-jungler-dead"], champions: [] } })
  const jungler = [{ t: 700, ours: true, victim: "Elise" }]

  it("reads every new game of the two focus players first", () => {
    const sides = [
      side("T_1", { puuid: "o1", read: { start: now - DAY, kills: jungler } }),
      side("T_2", { puuid: "two", focus: true, read: { start: now - 2 * DAY } }),
      side("T_3", { puuid: "two", focus: true, read: { start: now - DAY } }),
      side("T_4", { puuid: "two", focus: true, read: { start: now - 20 * DAY } }),
    ]
    assert.deepEqual(choose({ sides, read: [], principles: [rare], want: 3, now }).map((s) => s.id), ["T_3", "T_2", "T_1"])
    assert.equal(choose({ sides, read: [], principles: [rare], want: 2, now }).every((s) => s.focus), true)
  })
  it("prefers games where a little-tested principle comes up", () => {
    const sides = Array.from({ length: 10 }, (_, i) => side(`T_${i}`, { puuid: `o${i}`, read: { start: now - i, champion: `c${i}`, kills: i === 7 ? jungler : [] } }))
    assert.equal(choose({ sides, read: [], principles: [rare], want: 1, now })[0].id, "T_7")
  })
  it("turns to other questions once one has enough behind it", () => {
    const known = principle("known", cases(ids(false, 100), "a", { followed: 5, ignored: 5 }), { games: 0, when: { from: 0, to: 60, signals: ["i-died"], champions: [] } })
    const sides = [side("T_1", { puuid: "o1", read: { champion: "A", kills: [{ t: 700, ours: false, victim: "A" }] } }), side("T_2", { puuid: "o2", read: { champion: "B", kills: jungler } })]
    assert.equal(choose({ sides, read: [], principles: [known, rare], want: 1, now })[0].id, "T_2")
  })
  it("spreads over players, and reads a game from one side only", () => {
    const sides = [
      ...Array.from({ length: 6 }, (_, i) => side(`T_${i}`, { puuid: "busy", read: { start: now - i, kills: jungler } })),
      side("T_0", { puuid: "foe", read: { kills: jungler } }),
      side("T_20", { puuid: "rare1", read: { kills: jungler } }), side("T_21", { puuid: "rare2", read: { kills: jungler } }),
    ]
    const got = choose({ sides, read: [], principles: [rare], want: 4, now })
    assert.equal(new Set(got.map((s) => s.id)).size, got.length)
    assert.ok(got.some((s) => s.puuid === "rare1") && got.some((s) => s.puuid === "rare2"))
  })
  it("takes everything when asked to catch up, and nothing when there's nothing", () => {
    assert.equal(choose({ sides: ids(false, 30).map((id) => side(id)), read: [], principles: [], want: Infinity, now }).length, 30)
    assert.deepEqual(choose({ sides: [], read: [], principles: [rare], want: 5, now }), [])
  })
  it("asks for ideas on the thinnest topics first, and moves on after asking", () => {
    const have = Object.keys(TOPICS).filter((t) => t !== "clear" && t !== "path").map((topic) => ({ topic }))
    assert.deepEqual(thinnest(have).slice(0, 2), ["clear", "path"])
    assert.deepEqual(thinnest(have, { clear: 1 }).slice(0, 2), ["path", "clear"])
  })
})

describe("when a run may start", () => {
  it("lets one run in at a time", async () => {
    const release = await takeLock(folder)
    assert.ok(release)
    assert.equal(await takeLock(folder), null)
    assert.ok(await takeLock(path.join(folder, "copy")), "another folder has its own lock")
    await release()
    const again = await takeLock(folder)
    assert.ok(again)
    await again()
  })
  it("isn't blocked by a run that crashed", async () => {
    const where = path.join(folder, "crash")
    const child = spawn(process.execPath, ["--input-type=module", "-e", `const { takeLock } = await import(${JSON.stringify(pathToFileURL(path.join(import.meta.dirname, "lock.mjs")).href)}); if (await takeLock(${JSON.stringify(where)})) console.log("in"); setInterval(() => {}, 1000)`], { stdio: ["ignore", "pipe", "inherit"] })
    await once(child.stdout, "data")
    assert.equal(await takeLock(where), null)
    child.kill("SIGKILL")
    await once(child, "exit")
    const release = await takeLock(where)
    assert.ok(release)
    await release()
  })
  it("does nothing more once the day is finished, and picks up a run that was cut short", () => {
    assert.equal(stillToRead(undefined, 40), 40)
    assert.equal(stillToRead({ read: 12, finished: null }, 40), 28)
    assert.equal(stillToRead({ read: 40, finished: "12:20 PM" }, 40), null)
    // Finished with fewer means there were no more games.
    assert.equal(stillToRead({ read: 31, finished: "12:20 PM" }, 40), null)
    // All games read, but the download failed: there's still something to do.
    assert.equal(stillToRead({ read: 40, finished: null }, 40), 0)
    assert.equal(stillToRead({ read: 40, finished: "12:20 PM" }, 60, true), 20)
    assert.equal(stillToRead({ read: 40, finished: "12:20 PM" }, 40, true), null)
    assert.equal(stillToRead({ read: 40, finished: "12:20 PM" }, Infinity, true), Infinity)
  })
  it("goes by this PC's own day", () => assert.equal(dayOf(new Date(2026, 0, 5, 23, 59)), "2026-01-05"))
  it("knows the plan's limit from a passing problem", () => {
    assert.ok(isLimit("You've hit your session limit · resets 3pm"))
    assert.ok(isLimit("Claude AI usage limit reached|1790000000"))
    assert.ok(isLimit("something", 429))
    assert.ok(!isLimit("Server is temporarily limiting requests (not your usage limit)", 429))
    assert.ok(!isLimit("no structured answer"))
  })
})

describe("judging without the ending", () => {
  const fight = { t: 700, end: 720, where: "mid lane", us: 2, them: 1, died: false }
  it("stops before the first kill, unless the principle starts from one", () => {
    const r = read("x", { fights: [fight] })
    assert.equal(stopAt(r, 700, { signals: ["drake"] }), 699)
    assert.equal(stopAt(r, 700, { signals: ["won-fight"] }), 700)
    assert.equal(stopAt(r, 680, { signals: ["drake"] }), 680)
  })
  it("says where they went, never how it ended", () => {
    const text = did(read("x", {
      fights: [fight, { ...fight, t: 780 }], kills: [{ t: 700, ours: true, victim: "Elise" }, { t: 712, ours: false, victim: "Vi" }],
      objectives: [{ t: 705, kind: "drake", ours: true, me: true }], resets: [{ t: 740, died: true }],
    }), 690)
    assert.match(text, /joined a fight at mid lane/)
    assert.match(text, /was at drake/)
    // Nothing after a death: it would give the ending away.
    assert.doesNotMatch(text, /kill|died|won|lost|took|shopped|13:00/i)
  })
  it("starts with the set-aside games of close principles, one moment a game", () => {
    const [a, b, c] = [...ids(true, 1), ...ids(false, 2)]
    const p = principle("p", [{ game: b, t: 1 }, { game: a, t: 1 }, { game: a, t: 2 }, { game: c, t: 1, blind: true }])
    const q = principle("q", [{ game: c, t: 5 }])
    const judged = new Map([["p", { status: "close" }], ["q", { status: "open" }]])
    assert.deepEqual(pick([p, q], judged, 10).map((x) => x.c.game), [a, b])
    assert.deepEqual(pick([p, q], judged, 10, [p.cases[1]]).map((x) => x.c), [p.cases[2], p.cases[0]])
    // One with many moments doesn't keep the others waiting.
    const [big, small] = [principle("big", ids(false, 30).map((game) => ({ game, t: 1 }))), principle("small", ids(false, 2, 900).map((game) => ({ game, t: 1 })))]
    const near = new Map([["big", { status: "close" }], ["small", { status: "trusted" }]])
    assert.equal(pick([big, small], near, 4).filter((x) => x.p === small).length, 2)
  })
  it("cuts a game off without a trace of what came later", () => {
    const roles = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]
    const participants = Array.from({ length: 10 }, (_, i) => ({ participantId: i + 1, puuid: `p${i + 1}`, teamId: i < 5 ? 100 : 200, championName: `Champ${i + 1}`, teamPosition: roles[i % 5], win: i < 5, kills: 9, deaths: 9, assists: 9 }))
    const kill = (t, killerId, victimId) => ({ type: "CHAMPION_KILL", timestamp: t * 1000, killerId, victimId, assistingParticipantIds: [], position: { x: 7000, y: 7000 } })
    const events = [kill(400, 2, 8), kill(655, 2, 7), kill(700, 7, 2)]
    const frames = Array.from({ length: 21 }, (_, m) => ({
      t: m * 60000 + 20, p: Object.fromEntries(participants.map((p) => [p.participantId, [3000 + 100 * m, 5000, 1 + (m >> 1), 0, 4 * m, 0, 500 + 300 * m, 100 * m]])),
      e: events.filter((e) => e.timestamp > (m - 1) * 60000 + 20 && e.timestamp <= m * 60000 + 20),
    }))
    const game = { id: "T_1", version: "1.1", start: 0, end: 1200e3, duration: 1200, queue: 420, participants, teams: [], frames }
    const log = digest(readFor(game, 2, 660), { minutes: true })
    assert.match(log, /still being played at 11:00, 2\/0\/0/)
    assert.match(log, /11:00 NOW/)
    assert.match(log, /10:55 .*Champ7 killed/)
    assert.doesNotMatch(log, /WON|LOST|DIED|11:40|9\/9\/9/)
    assert.match(digest(readFor(game, 2)), /WON in 20:00, 9\/9\/9[\s\S]*I DIED/)
  })
})

describe("the diary", () => {
  const good = { ...principle("g", cases(ids(false, 40), "a", { followed: 8, ignored: 3 })), status: "trusted" }
  const gone = { ...principle("w", []), status: "open" }
  const judged = judge([good, gone])
  it("tells what was confirmed, what's in doubt, what's new and what was dropped", () => {
    const fresh = { ...principle("n", []), status: "open", added: "2026-01-02" }
    const retired = [{ ...good, id: "d", dropped: "2026-01-02" }, { ...good, id: "old", dropped: "2025-01-01" }]
    const all = judge([good, gone, fresh, ...retired])
    const changed = changes({ principles: [good, gone, fresh], retired, before: ["w"], judged: all, since: "2026-01-02" })
    assert.deepEqual([changed.confirmed, changed.doubt.map((d) => d.p), changed.fresh, changed.dropped].map((l) => l.map((p) => p.id)), [["g"], ["w"], ["n"], ["d"]])
    const text = entry({ when: "today", read: 4, setAside: 1, theirs: 3, players: 1, moments: 9, total: 10, saved: 20, note: "", changed, judged: all })
    for (const part of ["Confirmed", "Now in doubt", "Dropped", "New ideas to test", "rule g"]) assert.ok(text.includes(part), part)
  })
  it("only suggests trusted lines for the guides, and says so", () => {
    const text = guideIdeas({ principles: [good, gone], judged, updated: "today" })
    assert.match(text, /\*\*Suggestion:\*\* rule g/)
    assert.doesNotMatch(text, /rule w/)
  })
  it("finds a habit of the two against others on the same champion, and nothing where there's none", () => {
    const game = (i, puuid, cs) => read(`T_${i}`, { puuid, champion: i % 2 ? "Vi" : "Elise", clear: { level4: 180 + (i % 5), level6: 400, cs: { 330: 40, 600: cs + (i % 7), 840: 100 } }, curve: Array.from({ length: 31 }, (_, m) => ({ m, cs: 0, held: 0 })) })
    const reads = [...Array.from({ length: 40 }, (_, i) => game(i, "two", 80)), ...Array.from({ length: 60 }, (_, i) => game(100 + i, `o${i % 9}`, 70))]
    const found = habits(reads, ["two"]).map((h) => h.label)
    assert.ok(found.includes("jungle CS at 10:00"))
    assert.ok(!found.includes("reach level 4"))
  })
})
