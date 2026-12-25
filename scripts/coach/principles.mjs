// What the coach believes about jungling, and which of it has earned a place in reviews.
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { COACH_DIR } from "./riot.mjs"

export const PRINCIPLES = path.join(COACH_DIR, "principles.json")
/** Followed this often in games it didn't come from, before it can be trusted at all. */
const ENOUGH = 12
/** How much better it has to go when it's followed than when it isn't. */
const EDGE = 0.05

export const loadPrinciples = () => (existsSync(PRINCIPLES) ? JSON.parse(readFileSync(PRINCIPLES, "utf8")) : { principles: [], read: [], lastId: 0 })

/** Pulled toward 50% by 20 imagined coin flips, so five lucky games can't prove anything. */
const rate = ({ good, n }) => (good + 10) / (n + 20)
/** How much following it beat not following it, from -1 to 1. */
export const edge = (p) => rate(p.followed) - rate(p.ignored)
/** How far off that could easily be with this few moments, on either side. */
const spread = (p) => Math.sqrt([p.followed, p.ignored].reduce((sum, x) => sum + (rate(x) * (1 - rate(x))) / (x.n + 20), 0))
/**
 * Small samples need a big edge. A small edge earns its place once there are enough moments behind it. `doubt` is set by
 * hand when a check on all the games disagrees, and keeps a principle out of reviews.
 */
export const isTrusted = (p) => !p.doubt && p.followed.n >= ENOUGH && edge(p) >= Math.max(EDGE, spread(p))
/** Tried enough, and following it did no good. */
export const isBeaten = (p) => p.followed.n >= 30 && edge(p) <= 0
export const trusted = (book) => book.principles.filter(isTrusted).sort((a, b) => edge(b) - edge(a))

const record = ({ good, n }) => (n ? `went well ${Math.round((100 * good) / n)}% of ${n}` : "never seen")
export const recordText = (p) => `followed: ${record(p.followed)}; not followed: ${record(p.ignored)}`
/** The trusted ones as text for a review, strongest first, each with its record. */
export const principlesText = (book) => trusted(book).map((p) => `- ${p.rule} Why: ${p.why} Unless: ${p.unless} (${recordText(p)})`).join("\n")
