import type { AskState } from "@/components/voice/session"

/** A short name for what's going on, and what to do about it. */
export type Words = [label: string, detail: string]

const PROBLEMS: Record<string, Words> = {
  "not-configured": ["Not signed in", "Ask runs on the Claude Code on this computer. Open it and sign in, then try again."],
  limit: ["Out of questions for now", "There's a limit on questions each day. Try again tomorrow."],
  // Only when one that failed went back in front of the next one: the field doesn't let anyone type more.
  bad_question: ["Too long", "A question can have 300 characters. Make it shorter, then try again."],
  refused: ["No answer to that one", "Claude turned it down. Try asking it another way."],
  dropped: ["Connection lost", "The site can't be reached. Check your connection, then try again."],
}
const UNAVAILABLE: Words = ["No answer", "Claude can't be reached, or took too long. Try again in a moment."]

/** The state in words, or nothing when it doesn't need any. */
export function describe(state: AskState): Words | undefined {
  if (state.phase === "waiting") return ["Looking it up", "You can send your next question once this one is answered."]
  if (state.phase === "idle") return
  const [label, detail] = PROBLEMS[state.problem] ?? UNAVAILABLE
  return [label, `${detail} Your question is back in the field.`]
}
