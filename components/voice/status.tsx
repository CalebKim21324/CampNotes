import type { Problem, SessionState } from "@/components/voice/session"

/** A short name for what's going on, and what the visitor can do about it. */
export type Words = [label: string, detail: string]

const PROBLEMS: Record<Problem, Words> = {
  "not-configured": ["Not set up yet", "This copy of Camp Notes isn't connected to its AI, so it can't answer."],
  unavailable: ["No answer", "The AI can't be reached, or it's out of credits. Check your connection, or try again in a few minutes."],
  dropped: ["Connection lost", "Check your internet connection, then try again."],
}

/** The state in words, or nothing when it doesn't need any. */
export function describe(state: SessionState): Words | undefined {
  if (state.phase === "waiting") return ["Looking it up", "You can send your next question once this one is answered."]
  if (state.phase === "idle") return
  const [label, detail] = PROBLEMS[state.problem]
  return [label, `${detail} Your question is back in the field.`]
}
