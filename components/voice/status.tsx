import { useEffect, useState } from "react"

import type { Problem, SessionState } from "@/components/voice/session"
import { cn } from "@/lib/utils"

/** What went wrong, and what to do about it. */
const PROBLEMS: Record<Problem, [label: string, detail: string]> = {
  "mic-blocked": ["Microphone blocked", "Allow it for this site in your browser, then try again. Typing works without it."],
  "mic-missing": ["No microphone found", "Plug one in and try again, or type your question below."],
  "mic-busy": ["Microphone not responding", "Another app may be using it. Close that and try again, or type your question below."],
  "not-configured": ["Not set up yet", "No voice agent is connected to this copy of Camp Notes, so typing won't get an answer either."],
  unavailable: ["No answer from the agent", "The voice service can't be reached, or it's out of credits. Check your connection, or try again in a few minutes."],
  dropped: ["Connection lost", "Check your internet connection, then try again."],
}

/** The state in words: a short name for it, and what the visitor can do. */
function describe(state: SessionState): [label: string, detail: string] {
  switch (state.phase) {
    case "connecting":
      return ["Connecting", state.kind === "voice" ? "Your browser may ask to use the microphone." : "Your question is on its way."]
    case "live":
      if (state.kind === "text") return ["Text only", "The microphone is off, and answers come as text."]
      return [state.speaking ? "Speaking" : "Listening", "Ask out loud. You can talk over an answer to cut in."]
    case "error":
      return PROBLEMS[state.problem]
    case "idle":
      if (state.ended === "time") return ["Time's up", "That's the 2 minutes. Start again to keep asking."]
      if (state.ended === "agent") return ["Ended", "The agent ended the conversation. Start again to keep asking."]
      if (state.ended === "stopped") return ["Stopped", "The microphone is off. Start again whenever you like."]
      return ["Ready", "Ask out loud, or type your question below. You get 2 minutes at a time."]
  }
}

function TimeLeft({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return (
    <p className="shrink-0 pt-1 text-sm tabular-nums text-gray-500">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} left
    </p>
  )
}

/** What the agent is doing, and the time left. */
export default function Status({ state }: { state: SessionState }) {
  const [label, detail] = describe(state)
  const talking = state.phase === "live" && state.speaking
  return (
    <div className="flex items-start justify-between gap-4">
      {/* Told to screen readers as it changes, except whose turn it is, which would be read out over the agent's answers. */}
      <p role="status" className="sr-only">
        {describe(state.phase === "live" ? { ...state, speaking: false } : state).join(". ")}
      </p>
      <div>
        <p
          className={cn(
            "flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight",
            state.phase === "error" ? "text-dangerink" : "text-gray-900",
          )}
        >
          <span className="relative flex size-2.5 shrink-0" aria-hidden>
            {talking && <span className="absolute inset-0 rounded-full bg-brush opacity-60 motion-safe:animate-ping" />}
            <span
              className={cn(
                "relative size-2.5 rounded-full",
                state.phase === "live" ? "bg-brush" : state.phase === "error" ? "bg-danger" : "bg-gray-400",
                state.phase === "connecting" && "motion-safe:animate-pulse",
              )}
            />
          </span>
          {label}
        </p>
        <p className="mt-1.5 leading-relaxed text-gray-600">{detail}</p>
      </div>
      {state.phase === "live" && <TimeLeft endsAt={state.endsAt} />}
    </div>
  )
}
