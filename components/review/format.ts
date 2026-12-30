import championData from "@/data/champions.json"
import { getChampion } from "@/lib/champions"
import type { Fight, FightStep, Measure, ScorePart } from "@/components/review/types"

/** Game clock: 519 is "8:39". */
export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`
}

/** A fight step's time, down to the tenth in a fight where two steps fall in the same second. */
export function stepClock({ t }: FightStep, { steps }: Fight) {
  const close = new Set(steps.map((s) => Math.floor(s.t))).size < steps.length
  return close ? `${clock(t)}.${Math.floor((t % 1) * 10 + 1e-6)}` : clock(t)
}

/** Text without its **highlight** marks, for labels and one-line titles. */
export const plain = (text: string) => text.replaceAll("**", "")

/** "Dec 16, 12:42 AM", in Eastern time like the site's other dates. */
export const playedAt = (ms: number) =>
  new Date(ms).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
  })

/** "12:42 AM", for games already listed under their day. */
export const timeOf = (ms: number) => new Date(ms).toLocaleString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })

/** The day a game was played: "2026-12-16" to group by, and "Wednesday, Dec 16" to show. */
export const dayOf = (ms: number) => ({
  key: new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/New_York" }),
  label: new Date(ms).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "America/New_York" }),
})

/** How long before today a day was: "today", "yesterday", "9 days ago". */
export function daysAgo(key: string) {
  const days = Math.round((Date.parse(dayOf(Date.now()).key) - Date.parse(key)) / 864e5)
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`
}

const IDS = new Map(Object.keys(championData.champions).map((id) => [id.toLowerCase(), id]))

/** A champion from match data, which spells a few ids differently ("FiddleSticks"). One too new for the site keeps its id. */
export function championOf(id: string) {
  const known = IDS.get(id.toLowerCase())
  return known ? { id: known, name: getChampion(known).name } : { id, name: id }
}

/** A measure's number in its own unit. */
export function amount(value: number, unit: Measure["unit"]) {
  if (unit === "time") return clock(value)
  const n = value.toLocaleString("en-US", { maximumFractionDigits: unit === "gold" ? 0 : 1 })
  return unit === "percent" ? `${n}%` : n
}

/** The parts of a score in their order, under the names every page uses: short enough to sit above a column. */
export const SCORE_PARTS: { key: ScorePart["key"]; label: string }[] = [
  { key: "early", label: "Early" },
  { key: "farm", label: "Farm" },
  { key: "fights", label: "Fights" },
  { key: "objectives", label: "Objectives" },
  { key: "survival", label: "Survival" },
]
