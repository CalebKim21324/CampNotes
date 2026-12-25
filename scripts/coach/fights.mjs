// Reads the fights that went badly, frame by frame, from a game's recording. review.mjs runs it for every new review; on
// its own it adds them to a review that already exists: node scripts/coach/fights.mjs NA1_123
//
// The owner graded the first one of these as right on every point (Dec 25, 2026) and asked for more depth. What keeps it
// honest: exact kill times from Riot, the real text of every ability involved, the player's own guide, and a second look
// at the same frames that throws out what they don't show.
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { ask } from "./ask.mjs"
import { champion, clock } from "./digest.mjs"
import { COACH_DIR, readGame } from "./riot.mjs"
import { readFor } from "./read.mjs"

const MOST = 4
const here = import.meta.dirname
const precise = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`
const text = (file) => (existsSync(file) ? readFileSync(file, "utf8") : null)

/** Deaths, and fights that lost more than they won. The costliest first when there are more than MOST. */
export const badFights = (read) =>
  read.fights.filter((f) => f.died || f.lost.length > f.killed.length)
    .map((f) => ({ ...f, cost: (f.died ? 2 : 0) + f.lost.length - f.killed.length + (f.after.theirs.length ? 1 : 0) }))
    .sort((a, b) => b.cost - a.cost || a.t - b.t).slice(0, MOST).sort((a, b) => a.t - b.t)

/** What each champion's abilities do on the game's own patch, from Riot's public files. */
const kits = new Map()
async function kit(id, patch) {
  const key = `${patch}/${id}`
  if (!kits.has(key)) {
    const res = await fetch(`https://ddragon.leagueoflegends.com/cdn/${patch}.1/data/en_US/champion/${id}.json`).catch(() => null)
    const c = res?.ok ? (await res.json()).data[id] : null
    const plain = (s) => s.replace(/<[^>]+>/g, " ").replace(/\{\{[^}]*\}\}/g, "X").replace(/\s+/g, " ").trim().slice(0, 420)
    kits.set(key, c ? `${c.name}\n  Passive: ${plain(c.passive.description)}\n${c.spells.map((s, i) => `  ${"QWER"[i]} ${s.name} (cooldown ${s.cooldownBurn}, range ${s.rangeBurn}): ${plain(s.tooltip)}`).join("\n")}` : `${id}: no ability text`)
  }
  return kits.get(key)
}

const str = { type: "string" }
const object = (properties) => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false })
const FIGHT = object({
  title: str, result: str,
  steps: { type: "array", items: object({ t: { type: "number" }, what: str, call: { enum: ["good", "mistake", "neutral"] } }) },
  turning: str, instead: str, habit: str, unsure: { type: "array", items: str },
})
const SYSTEM = `You are a Challenger jungler going through one fight from a recording with the player who played it. You read it frame by frame, say plainly what happened, and find the one decision that lost it.

# What you may claim
- Only what the frames or the game data show. Every step's time must be a time printed above a frame, or an exact kill time you're given.
- The strip under each picture repeats two parts of the screen, enlarged. On the left, the player's own bar: health and mana as numbers, the seconds left on each ability (Q, W, E, R from left to right), summoner spells and gold. On the right, when there is one, the panel of the champion the player last clicked, with that champion's portrait and exact health. Check whose portrait it is before you use the number. If a number isn't readable, don't give one.
- The game may be in any language. Champion names come from the data, not from the screen.
- Other champions' cooldowns, summoner spells and intentions can't be seen. Never state them.
- Check what an ability does in the text you're given before you say why it mattered.
- If you can't tell something that matters, put it in unsure instead of guessing. An honest gap is worth more than a confident mistake.

# How you judge
- Judge each decision by what was on the player's screen at that moment, not by how it ended. A bad outcome can come from a good choice.
- Call good plays good, as plainly as mistakes.
- Usually one decision lost it: going in too early, using the escape first, a target too healthy to kill, no teammate close enough to follow, a turret, staying after the reward. Name that one. Don't list everything.
- The better play must have been possible with what was up at that time.
- The player's own champion guide is how they want to play. Point to it when it settles the question.

# How you write
Talk to the player as "you", in short, plain, direct sentences, like a duo partner looking over the replay. No em dashes, no hype. Times as 8:39. Put **bold** on the few words that matter most. Champion names, not "the enemy mid".`

/** @returns the review page's `fights`. Needs the recording: without one there's nothing to read. */
export async function readFights({ game, read, video, log = console.log }) {
  if (!video || !existsSync(video.file)) return []
  const patch = game.version.split(".").slice(0, 2).join(".")
  const me = game.participants.find((p) => p.puuid === read.puuid)
  const names = Object.fromEntries(game.participants.map((p) => [p.participantId, p.championName]))
  const events = game.frames.flatMap((f) => f.e).map((e) => ({ ...e, t: e.timestamp / 1000 }))
  const notes = JSON.parse(text(path.join(COACH_DIR, "notes", `${game.id}.json`)) ?? "null")
  const guide = text(path.join("lib/written", `${{ MonkeyKing: "wukong" }[read.champion] ?? read.champion.toLowerCase()}.ts`))
  const folder = path.join(COACH_DIR, "frames", game.id)
  mkdirSync(folder, { recursive: true })

  const one = async (f) => {
    const kills = events.filter((e) => e.type === "CHAMPION_KILL" && e.t >= f.t - 1 && e.t <= f.end + 6)
    const death = kills.find((k) => k.victimId === me.participantId)
    // Slow on the way in, four a second once it's on. The way in matters: that's where most fights are lost.
    const over = Math.min(read.duration, (death?.t ?? f.end) + 0.75)
    const on = over - 8
    const times = [...Array.from({ length: 8 }, (_, i) => on - 8 + i), ...Array.from({ length: 33 }, (_, i) => on + i / 4)].filter((t) => t > 0 && t <= over)
    const images = execFileSync("python", [path.join(here, "frames.py"), video.file, String(video.offset), path.join(folder, String(Math.round(f.t))), ...times.map((t) => t.toFixed(2))], { encoding: "utf8" }).trim().split(/\r?\n/)
    const people = [...new Set([me.participantId, ...kills.flatMap((k) => [k.killerId, k.victimId, ...(k.assistingParticipantIds ?? [])])])].filter((p) => names[p])
    const level = (p) => 1 + events.filter((e) => e.type === "LEVEL_UP" && e.participantId === p && e.t <= f.t).length
    const near = notes?.timeline?.filter((x) => Math.abs(x.t - f.t) <= 25) ?? []
    const facts = [
      `GAME: ${read.champion} jungle (the player) against ${read.foe}, ${read.team === 100 ? "blue" : "red"} side, ${read.win ? "won" : "lost"} in ${clock(read.duration)}. Champions on the player's team: ${Object.values(read.comps.ours).join(", ")}. Against: ${Object.values(read.comps.theirs).join(", ")}.`,
      `EXACT KILLS: ${kills.map((k) => `${precise(k.t)} ${names[k.killerId] ?? "a turret or minions"} killed ${names[k.victimId]}${k.assistingParticipantIds?.length ? ` with ${k.assistingParticipantIds.map((p) => names[p]).join(", ")}` : ""}${k.shutdownBounty ? ` (${k.shutdownBounty} gold shutdown)` : ""}`).join("; ")}.`,
      `LEVELS: ${people.map((p) => `${names[p]} ${level(p)}`).join(", ")}. Team gold before it: ${f.context.gold >= 0 ? "+" : ""}${f.context.gold}. Dead as it began: ours ${f.context.dead.ours.join(", ") || "nobody"}, theirs ${f.context.dead.theirs.join(", ") || "nobody"}. Up or about to spawn: ${Object.keys(f.context.next).join(", ") || "nothing"}. In the 100 seconds after: ${[...f.after.got.map((x) => `our team took ${x.what} at ${clock(x.t)}`), ...f.after.theirs.map((x) => `their team took ${x}`)].join(", ") || "no turret or objective for either side"}.`,
      near.length ? `MAP NOTES AROUND IT (t in seconds of game clock):\n${JSON.stringify(near)}` : "",
      `WHAT THE ABILITIES DO\n${(await Promise.all(people.map((p) => kit(names[p], patch)))).join("\n")}`,
      `WHAT THESE CHAMPIONS WANT\n${people.map((p) => { const c = champion(names[p]); return c ? `${names[p]}: strong: ${c.strengths?.join(", ")}. Weak: ${c.weaknesses?.join(", ")}.` : "" }).filter(Boolean).join("\n")}`,
      guide ? `THE PLAYER'S OWN ${read.champion.toUpperCase()} GUIDE\n${guide}` : "",
    ].filter(Boolean).join("\n\n")

    const draft = await ask({
      system: SYSTEM, schema: FIGHT, images,
      prompt: `The pictures are stills from the player's screen, in order, each with its game clock above it.\n\n${facts}\n\nGo through this fight.\n- title: under 8 words, naming the place or the decision.\n- result: one sentence, who died and what it cost.\n- steps: 4 to 8, in order, from the decision to go in until it was over. t: seconds of game clock, as a number (20:44.75 is 1244.75). what: one or two sentences with the health or cooldown that mattered. call: good, mistake or neutral. Include the good ones.\n- turning: 1 to 3 sentences, the one decision that lost it and why.\n- instead: 1 to 3 sentences, the better play from that moment.\n- habit: one sentence to carry into the next game, something they can check in a second.\n- unsure: 0 to 3 short lines on what the frames can't settle.`,
    })
    const checked = await ask({
      system: SYSTEM, images,
      schema: object({ problems: { type: "array", items: str }, wentBadly: { type: "boolean" }, fight: FIGHT }),
      prompt: `The pictures are stills from the player's screen, in order, each with its game clock above it.\n\n${facts}\n\nSomeone else wrote this about the fight:\n${JSON.stringify(draft, null, 1)}\n\nCheck it as a skeptic against the frames. For each claim, find the frame. Look hardest at health and cooldown numbers, who used what on whom, who was close enough to help, turret range, and whether the better play was really possible with what was up.\n- problems: what was wrong or not visible, one line each. Empty if nothing.\n- wentBadly: false if this was a good trade or didn't matter, so there's nothing to learn from it. True otherwise.\n- fight: the whole thing, corrected. Remove or move to unsure anything the frames don't show. Keep what's right as it is.`,
    })
    for (const p of checked.problems) log(`  ${clock(f.t)} fixed: ${p}`)
    if (!checked.wentBadly) return log(`  ${clock(f.t)} left out: a fair trade, nothing to learn from it`) ?? null
    const steps = checked.fight.steps.filter((s) => s.t >= times[0] - 1 && s.t <= over + 6).sort((a, b) => a.t - b.t)
    return { t: Math.floor(steps[0]?.t ?? on), end: Math.ceil(over), ...checked.fight, steps }
  }
  const all = await Promise.all(badFights(read).map((f) => one(f).catch((error) => log(`  ${clock(f.t)} couldn't be read: ${error.message}`) ?? null)))
  return all.filter(Boolean)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const file = path.join(COACH_DIR, "reviews", `${process.argv[2]}.json`)
  const review = JSON.parse(readFileSync(file, "utf8"))
  const game = readGame(review.id)
  const me = game.participants.find((p) => p.teamPosition === "JUNGLE" && p.championName === review.champion && p.win === review.win)
  const fights = await readFights({ game, read: readFor(game, me.participantId), video: review.video })
  // Read again just before writing: the reading takes minutes, and something else may have changed the file.
  writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), fights }, null, 1))
  console.log(`${fights.length} fights added to ${file}`)
}
