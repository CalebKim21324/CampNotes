import { useEffect, useState } from "react"
import { Mic, Square } from "lucide-react"

import type { SessionState } from "@/components/voice/session"
import type { Words } from "@/components/voice/status"
import { cn } from "@/lib/utils"

function TimeLeft({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return (
    <span className="tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} left.{" "}
    </span>
  )
}

/** Talking, the second way to ask. A quiet row under the text field until it's on, then what it's doing and how to stop it. */
export default function Talk({
  state,
  words,
  onTalk,
  onStop,
}: {
  state: SessionState
  /** What to say about it, if there's something to say. */
  words?: Words
  onTalk: () => void
  onStop: () => void
}) {
  const on = (state.phase === "connecting" || state.phase === "live") && state.kind === "voice"
  const live = on && state.phase === "live"
  const failed = state.phase === "error" && state.kind === "voice"
  const Icon = on ? Square : Mic
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-b-xl border-t px-5 py-4 sm:px-8",
        on && "bg-brush/10",
        failed && "max-sm:flex-col max-sm:items-start",
      )}
    >
      {words ? (
        <div>
          <p
            className={cn(
              "flex items-center gap-2.5 font-display text-lg font-semibold leading-tight tracking-tight",
              failed ? "text-dangerink" : "text-gray-900",
            )}
          >
            {on && (
              <span className="relative flex size-2.5 shrink-0" aria-hidden>
                {live && state.speaking && <span className="absolute inset-0 rounded-full bg-brush opacity-60 motion-safe:animate-ping" />}
                <span className={cn("relative size-2.5 rounded-full", live ? "bg-brush" : "bg-gray-400 motion-safe:animate-pulse")} />
              </span>
            )}
            {words[0]}
          </p>
          <p className="mt-1 text-sm text-gray-600">
            {live && <TimeLeft endsAt={state.endsAt} />}
            {words[1]}
          </p>
        </div>
      ) : (
        <p className="text-sm text-gray-500">Uses your microphone until you stop.</p>
      )}
      <button
        type="button"
        // The second click of a double click would undo the first.
        onClick={(e) => e.detail < 2 && (on ? onStop() : onTalk())}
        className={cn(
          "press inline-flex h-11 shrink-0 items-center gap-2 rounded-lg px-4 text-sm font-medium",
          on ? "bg-gray-900 text-paper hover:opacity-85" : "border text-gray-900 hover:bg-gray-100",
        )}
      >
        <Icon aria-hidden className={cn("h-4 w-4", on && "fill-current")} />
        {live ? "Stop talking" : on ? "Cancel" : failed ? "Try again" : "Ask out loud"}
      </button>
    </div>
  )
}
