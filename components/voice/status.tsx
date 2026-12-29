import type { Problem, SessionState } from "@/components/voice/session"

/** A short name for what's going on, and what the visitor can do about it. */
export type Words = [label: string, detail: string]

const PROBLEMS: Record<Problem, Words> = {
  "mic-blocked": ["Microphone blocked", "Allow it for this site in your browser, then try again. Typing works without it."],
  "mic-missing": ["No microphone found", "Plug one in and try again, or type your question."],
  "mic-busy": ["Microphone not responding", "Another app may be using it. Close that and try again, or type your question."],
  "not-configured": ["Not set up yet", "This copy of Camp Notes isn't connected to its AI, so it can't answer, typed or out loud."],
  unavailable: ["No answer", "The AI can't be reached, or it's out of credits. Check your connection, or try again in a few minutes."],
  dropped: ["Connection lost", "Check your internet connection, then try again."],
}

/** The state in words, or nothing when it doesn't need any. A typed session only does when it goes wrong. */
export function describe(state: SessionState): Words | undefined {
  switch (state.phase) {
    case "connecting":
      return state.kind === "voice" ? ["Connecting", "Your browser may ask to use the microphone."] : ["Sent", "Looking it up."]
    case "live":
      if (state.kind === "text") return
      return state.speaking ? ["Speaking", "Talk to cut in."] : ["Listening", "Ask away."]
    case "error": {
      const [label, detail] = PROBLEMS[state.problem]
      return [label, state.kind === "text" ? `${detail} Your question is back in the field.` : detail]
    }
    case "idle":
      if (state.ended === "time") return ["Time's up", "That's the 2 minutes. Ask out loud again, or type."]
      if (state.ended === "agent") return ["Ended", "Ask out loud again, or type."]
      if (state.ended === "stopped") return ["Stopped", "Your microphone is off."]
  }
}
