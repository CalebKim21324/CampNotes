// What the coach believes about jungling, and which of it has earned a place in reviews. trust.mjs decides that.
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import path from "node:path"
import { COACH_DIR } from "./riot.mjs"
import { edge, judge } from "./trust.mjs"

export const PRINCIPLES = path.join(COACH_DIR, "principles.json")
const PLAYERS = path.join(COACH_DIR, "players.json")

export function loadPrinciples() {
  const book = existsSync(PRINCIPLES) ? JSON.parse(readFileSync(PRINCIPLES, "utf8")) : { principles: [], read: [], lastId: 0 }
  book.retired ??= []
  // The two players the coach learns from first, by puuid. Everything is counted for them and for the others apart.
  if (existsSync(PLAYERS)) book.focus = JSON.parse(readFileSync(PLAYERS, "utf8")).filter((p) => p.focus).map((p) => p.puuid)
  verdicts(book)
  return book
}
/** Written beside it and swapped in, so a review that reads it at that moment never gets half a file. */
export function savePrinciples(book) {
  writeFileSync(`${PRINCIPLES}.new`, JSON.stringify(book, null, 1))
  renameSync(`${PRINCIPLES}.new`, PRINCIPLES)
}

/** Judges every principle from its moments, notes the verdict on each, and returns the evidence by id (see judge()). */
export function verdicts(book) {
  const judged = judge([...book.principles, ...book.retired], book.focus)
  for (const p of [...book.principles, ...book.retired]) { const { status, style, by } = judged.get(p.id); Object.assign(p, { status, style, by }) }
  return judged
}
export const isTrusted = (p) => p.status === "trusted"
export const trusted = (book, judged = verdicts(book)) => book.principles.filter(isTrusted).sort((a, b) => edge(judged.get(b.id).all.all) - edge(judged.get(a.id).all.all))

const record = ({ good, n }) => (n ? `went well ${Math.round((100 * good) / n)}% of ${n}` : "never seen")
export const recordText = ({ followed, ignored }) => `followed: ${record(followed)}; not followed: ${record(ignored)}`
/** The trusted ones as text for a review, strongest first, each with its record. */
export function principlesText(book) {
  const judged = verdicts(book)
  return trusted(book, judged).map((p) => {
    const { all, two } = judged.get(p.id)
    const theirs = p.style || p.by === "two"
    return `- ${p.rule} Why: ${p.why} Unless: ${p.unless} (${recordText(theirs ? two.all : all.all)}${p.style ? "; the style of the two best players studied, the others don't gain from it" : theirs ? "; in the games of the two best players studied, too early to say for the others" : ""})`
  }).join("\n")
}
