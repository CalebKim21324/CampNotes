import type { AskState } from "@/components/voice/session"

/** A short name for what's going on, and what to do about it. */
export type Words = [label: string, detail: string]

const PROBLEMS: Record<string, Words> = {
  "not-configured": ["Not signed in", "Ask runs on the Claude Code on this computer. Open it and sign in, then try again."],
  limit: ["Out of questions for now", "Your Claude plan has reached its limit. Ask works again when the limit resets."],
  dropped: ["Connection lost", "The site didn't answer. Check that it's still running, then try again."],
}
const UNAVAILABLE: Words = ["No answer", "Claude can't be reached, or took too long. Try again in a moment."]

/** The state in words, or nothing when it doesn't need any. */
export function describe(state: AskState): Words | undefined {
  if (state.phase === "waiting") return ["Looking it up", "You can send your next question once this one is answered."]
  if (state.phase === "idle") return
  const [label, detail] = PROBLEMS[state.problem] ?? UNAVAILABLE
  return [label, `${detail} Your question is back in the field.`]
}
