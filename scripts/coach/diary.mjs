// What a learning run writes for a person to read: .coach/learned.md, the diary, and .coach/guide-ideas.md, lines the
// owner could add to their guides. Both are made from the evidence without asking Claude, and nothing here ever edits a
// guide. Both files are written again on every run, so changes made in them by hand are lost.
import { recordText } from "./principles.mjs"
import { TOPICS } from "./choose.mjs"

const plural = (n, word) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`
const share = ({ good, n }) => (n ? `${Math.round((100 * good) / n)}% of ${n}` : "never seen")
const HOLDS = { yes: "yes", no: "no", open: "too early to say" }

/** Who a principle holds for, in words. */
export function holdsFor({ holds, style }) {
  if (style) return "the two focus players only: their style"
  if (holds.two === "yes" && holds.others === "yes") return "the two focus players and the others alike"
  if (holds.two === "open" && holds.others === "open") return "everyone together, with too few moments to tell the two and the others apart"
  return `the two focus players: ${HOLDS[holds.two]}; the others: ${HOLDS[holds.others]}`
}
/** Why a principle isn't trusted, or not anymore. */
export function whyNot({ status, all, two, by }) {
  if (status === "disputed") return `it passed${by === "two" ? " for the two focus players" : ""}, but ${by === "two" ? "their" : "the"} set-aside games point the other way (${recordText((by === "two" ? two : all).aside)})`
  if (status === "waiting") return "it passed, but the set-aside games have too few of these moments to confirm it"
  if (status === "beaten") return "following it did no good"
  if (status === "held") return "kept out by hand after a closer look"
  if (!all.all.ignored.n || !all.all.followed.n) return `there's nothing to compare it with yet (${recordText(all.all)})`
  return `with this many tries it could still be luck (${recordText(all.all)})`
}

/** What changed since the last run. `before` holds the ids trusted then. */
export function changes({ principles, retired, before, judged, since }) {
  const was = new Set(before)
  return {
    fresh: principles.filter((p) => p.added && p.added >= since),
    confirmed: principles.filter((p) => p.status === "trusted" && !was.has(p.id)),
    doubt: principles.filter((p) => was.has(p.id) && p.status !== "trusted").map((p) => ({ p, why: whyNot(judged.get(p.id)) })),
    dropped: retired.filter((p) => p.dropped && p.dropped >= since),
  }
}
/** The questions one more day of games could settle: closest to an answer first, then the ones hardly tested. */
export function openQuestions(principles, judged, most = 8) {
  const near = ["waiting", "disputed", "close"]
  const rank = (p) => { const s = near.indexOf(p.status); return s === -1 ? near.length : s }
  return principles.filter((p) => near.includes(p.status) || p.status === "open").sort((a, b) => rank(a) - rank(b) || judged.get(a.id).all.luck - judged.get(b.id).all.luck).slice(0, most).map((p) => ({ p, why: whyNot(judged.get(p.id)) }))
}

const list = (title, items, line) => (items.length ? [`**${title}**`, ...items.map(line), ""] : [])
/** One run's entry. */
export function entry({ when, read, setAside, theirs, players, moments, total, saved, note, changed, judged }) {
  const { fresh, confirmed, doubt, dropped } = changed
  const nothing = ![fresh, confirmed, doubt, dropped].some((l) => l.length)
  return [
    `## ${when}`, "",
    `${read ? `Read ${plural(read, "game")}: ${theirs} by the two focus players${read > theirs ? ` and ${read - theirs} by ${plural(players, "other")}` : ""}. ${setAside} of them set aside, only to confirm. ${plural(moments, "moment")} graded.` : "No new games this time."} ${total.toLocaleString("en-US")} read so far, of ${saved.toLocaleString("en-US")} saved.${note ? ` ${note}` : ""}`, "",
    ...list("Confirmed", confirmed, (p) => `- ${p.rule} (${recordText(judged.get(p.id).all.all)}. Holds for ${holdsFor(judged.get(p.id))}.)`),
    ...list("Now in doubt", doubt, ({ p, why }) => `- ${p.rule} Why: ${why}.`),
    ...list("Dropped", dropped, (p) => `- ${p.rule} (${recordText(judged.get(p.id).all.all)})`),
    ...list("New ideas to test", fresh, (p) => `- ${p.rule} (${p.topic})`),
    ...(nothing ? ["No principle changed sides.", ""] : []),
  ].join("\n")
}

/** The whole diary: where things stand now, then every run, newest first. */
export function diary({ principles, retired, judged, style, entries }) {
  const good = principles.filter((p) => p.status === "trusted")
  return [
    "# What the coach has learned", "",
    "Written by the coach after every run, so changes made here by hand are lost. A principle is trusted once following it went better than not in the games that choose, by more than luck explains, and the games set aside agree.", "",
    `**Right now:** ${good.length} trusted, ${principles.length - good.length} still being tested, ${retired.length} dropped.`, "",
    "## What the two focus players do differently", "",
    ...(style.length ? style : ["Nothing yet that chance couldn't explain."]), "",
    "## Open questions", "",
    ...openQuestions(principles, judged).map(({ p, why }) => `- ${p.rule} Open because ${why}.`), "",
    "# Run by run", "",
    ...entries,
  ].join("\n")
}

/** A suggested line for each trusted principle, by topic, with what stands behind it. */
export function guideIdeas({ principles, judged, updated }) {
  const good = principles.filter((p) => p.status === "trusted")
  const one = (p) => {
    const e = judged.get(p.id)
    const games = new Set(p.cases.map((c) => c.game)).size
    const players = new Set(p.cases.map((c) => c.puuid)).size
    const blind = p.cases.filter((c) => c.blind !== undefined).length
    return [
      `- **Suggestion:** ${p.rule} *Unless: ${p.unless}*`,
      `  - Why it works: ${p.why}`,
      `  - Followed, it went well ${share(e.all.all.followed)}. Not followed, ${share(e.all.all.ignored)}. From ${plural(games, "game")} by ${plural(players, "player")}.`,
      `  - The set-aside games alone: ${share(e.all.aside.followed)} followed, ${share(e.all.aside.ignored)} not. ${blind ? `${plural(blind, "moment")} judged without knowing how it ended.` : "None judged blind yet."}`,
      `  - Holds for ${holdsFor(e)}.`,
    ].join("\n")
  }
  return [
    "# Ideas for the guides", "",
    `Suggestions only, from ${updated}. Nothing here is in a guide, and the coach never edits one. "Went well" means the odds of winning rose more than usual in the next two minutes. Written again after every run.`, "",
    ...Object.keys(TOPICS).flatMap((t) => { const l = good.filter((p) => p.topic === t); return l.length ? [`## ${t[0].toUpperCase()}${t.slice(1)}`, "", ...l.map(one), ""] : [] }),
    ...(good.length ? [] : ["Nothing is confirmed yet."]),
  ].join("\n")
}
