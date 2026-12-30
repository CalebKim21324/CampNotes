import { readFileSync } from "node:fs"
import path from "node:path"

import type { Exchange, Problem } from "@/lib/voice/types"
import definitions from "@/voice/tools.json"

/*
 * What both ways of asking Claude share. claude.ts goes through the Claude Code on the owner's computer, and api.ts
 * through the Claude API, which is the only one that may answer visitors.
 */

/** Haiku was no faster on the owner's plan, and more often left out part of a condition. */
export const MODEL = "claude-sonnet-5-6"
/** Higher ones think first, which takes longer. */
export const EFFORT = "low"
/** Longer than any answer has taken. */
export const TOO_LONG_MS = 30_000
/** Every tool call is a turn, and so is the answer. No question needs more than two or three. */
export const MAX_TURNS = 8

export class AskError extends Error {
  readonly problem: Problem
  constructor(problem: Problem, message: string) {
    super(message)
    this.problem = problem
  }
}

/** Each one takes what the model sent and gives back JSON as text. */
export type Tools = Record<string, (params: unknown) => string | Promise<string>>

export interface Question {
  question: string
  history?: Exchange[]
  tools: Tools
  /** Whether the tools have the private study of Challenger games in them. */
  study?: boolean
  /** Stops Claude when nobody is waiting for the answer any more. */
  signal?: AbortSignal
  /** Another one, to compare them. */
  model?: string
}

/**
 * What Claude is told, and the tools it gets. With `study` that includes how to use what Challenger games found, which only
 * the owner's own computer has: visitors' answers don't use it and don't mention it, so its file stays out of the build.
 */
export function briefing(study = false) {
  const prompt = readFileSync(path.join(process.cwd(), "voice/prompt.md"), "utf8")
  if (!study) return { prompt, tools: definitions }
  const added = JSON.parse(readFileSync(path.join(/* turbopackIgnore: true */ process.cwd(), "voice/challengers.json"), "utf8"))
  const tools = structuredClone(definitions)
  const fundamentals = tools.find((t) => t.name === "get_fundamentals")!
  const topic = (fundamentals.input_schema.properties as { topic: { description: string; enum: string[] } }).topic
  fundamentals.description = added.description
  topic.description = added.topic
  topic.enum.push(...added.topics)
  return { prompt: prompt.replace("# How to answer", () => `${added.section}\n\n# How to answer`), tools }
}

/** The question, after what was said before it. */
export const promptFor = (question: string, history: Exchange[] = []) =>
  [...history.map(({ ask, answer }) => `The player asked before: "${ask}" Your answer was: "${answer}"`), question].join("\n\n")

/** Stops when nobody is waiting any more, or when it takes too long. */
export const deadline = (signal?: AbortSignal) => AbortSignal.any([AbortSignal.timeout(TOO_LONG_MS), ...(signal ? [signal] : [])])
