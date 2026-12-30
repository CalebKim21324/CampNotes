/** Enough to go over a few champions, and it leaves something for everyone else. */
const PER_VISITOR = 10
/**
 * For everyone together. Low to start with, while there's only a few dollars on the key: at 1.6 cents each, which is the most
 * one normally costs, a day this busy is 64 cents. With $100 a month it can be 200.
 */
const EVERYONE = 40

let today = ""
let total = 0
const asked = new Map<string, number>()

/**
 * Whether this visitor can ask one more question today, and counts it if so. Only in memory: a server that restarts or
 * gets a second one beside it starts again from zero. So this keeps one visitor from using up what's there for everyone,
 * and the spending limit on the key is what can't be passed.
 */
export function mayAsk(visitor: string, now = new Date()) {
  const day = now.toISOString().slice(0, 10)
  if (day !== today) {
    today = day
    total = 0
    asked.clear()
  }
  const before = asked.get(visitor) ?? 0
  if (before >= PER_VISITOR || total >= EVERYONE) return false
  asked.set(visitor, before + 1)
  total++
  return true
}
