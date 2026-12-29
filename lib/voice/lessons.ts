import { readFileSync } from "node:fs"
import path from "node:path"
import { LESSON_STRENGTHS, type Lessons, type LessonStrength, type StudyLesson } from "@/lib/voice/types"

/*
 * What the study of Challenger games found (scripts/coach/lessons.mjs), for Ask Camp Notes on the owner's own computer.
 * The study runs on a personal Riot key, so none of it may be public: git ignores its folder, and nothing is read on
 * Vercel. Each field is picked by hand and checked, so nothing else in the file can come along.
 */

/** Longer than any lesson needs. Keeps one bad entry from filling the agent's context. */
const MAX_TEXT = 260

/** The comment keeps the build from bundling the folder along with the code that reads it. */
const folder = () => process.env.COACH_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".coach")
const read = (file: string): unknown => JSON.parse(readFileSync(path.join(/* turbopackIgnore: true */ folder(), file), "utf8"))

/** Riot's ids for a match (NA1_ and digits) and for a player (78 letters and digits). */
const ID = /\d{8}|[\w-]{40}/

/** Whether a text could name one of the players studied, however it's written: "Some One" is also "someone". */
function namesPlayer(players: { name: string }[]) {
  const letters = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const names = new Set(players.map((p) => letters(p.name).join("")).filter(Boolean))
  const longest = Math.max(0, ...players.map((p) => letters(p.name).length))
  return (text: string) => {
    const words = letters(text)
    return words.some((_, i) => Array.from({ length: longest }, (_, n) => words.slice(i, i + n + 1).join("")).some((run) => names.has(run)))
  }
}

/** One lesson with only what the agent may have, or nothing if any of it is missing, too long, or names someone. */
function toLesson(raw: unknown, isPrivate: (text: string) => boolean): StudyLesson[] {
  const { rule, unless, grade, topics, evidence, agrees = [] } = Object(raw)
  const numbers = Object(evidence?.[0]).short
  const texts = [rule, numbers, ...(unless === undefined ? [] : [unless])]
  if (!LESSON_STRENGTHS.includes(grade) || !Array.isArray(topics) || !Array.isArray(agrees)) return []
  if (texts.some((t) => typeof t !== "string" || !t || t.length > MAX_TEXT || isPrivate(t))) return []
  return [{
    finding: rule,
    ...(unless && { unless }),
    evidence: numbers,
    strength: grade as LessonStrength,
    topics: topics.filter((t) => typeof t === "string"),
    // "guide:Wukong mid-game" is a chapter, and anything else a topic of the fundamentals.
    against: agrees.filter((a) => Object(a).how === "goes against").map((a) => String(a.rule).replace(/^guide:/, "")),
  }]
}

/** The lessons, or undefined on Vercel, without the file, or when it can't be trusted. Then everything works without them. */
export function readLessons(): Lessons | undefined {
  if (process.env.VERCEL) return undefined
  try {
    const { games, lessons } = Object(read("lessons.json"))
    // Without the list of players there's no telling whether a text names one, so then there are no lessons either.
    const names = namesPlayer(read("players.json") as { name: string }[])
    const list = (lessons as unknown[]).flatMap((raw) => toLesson(raw, (text) => ID.test(text) || names(text)))
    return Number.isInteger(games) && list.length ? { games, list } : undefined
  } catch {
    return undefined
  }
}
