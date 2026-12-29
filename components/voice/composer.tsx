import { useEffect, useId, useRef, useState } from "react"
import { ArrowUp, Mic, Square } from "lucide-react"

import type { SessionState } from "@/components/voice/session"
import { describe } from "@/components/voice/status"
import { hasWords } from "@/components/voice/transcript"
import { cn } from "@/lib/utils"

function TimeLeft({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [])
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000))
  return (
    <span className="shrink-0 tabular-nums">
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} left
    </span>
  )
}

/** While the microphone is on: whose turn it is, how long is left, and how to stop. */
function Talking({ state, onStop }: { state: SessionState; onStop: () => void }) {
  const live = state.phase === "live"
  const [label, detail] = describe(state) ?? []
  return (
    <div className="flex items-center gap-3 border-b px-4 py-2 text-sm text-gray-500">
      <span className="relative flex size-2.5 shrink-0" aria-hidden>
        {live && state.speaking && <span className="absolute inset-0 rounded-full bg-brush opacity-60 motion-safe:animate-ping" />}
        <span className={cn("relative size-2.5 rounded-full", live ? "bg-brush" : "bg-gray-400 motion-safe:animate-pulse")} />
      </span>
      <span className="font-medium text-gray-900">{label}</span>
      <span className="min-w-0 truncate">{detail}</span>
      <span className="ml-auto" />
      {live && <TimeLeft endsAt={state.endsAt} />}
      <button
        type="button"
        // The second click of a double click on the microphone would land here.
        onClick={(e) => e.detail < 2 && onStop()}
        className="press -mr-2 inline-flex h-9 shrink-0 items-center gap-2 rounded-lg px-2.5 font-medium text-gray-900 hover:bg-gray-100"
      >
        <Square aria-hidden className="h-3.5 w-3.5 fill-current" />
        {live ? "Stop" : "Cancel"}
      </button>
    </div>
  )
}

const button = "press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"

/** The text field, with the microphone and the send button in it. */
export default function Composer({
  state,
  value,
  onChange,
  onAsk,
  onTalk,
  onStop,
}: {
  state: SessionState
  value: string
  onChange: (value: string) => void
  onAsk: (question: string) => void
  onTalk: () => void
  onStop: () => void
}) {
  const id = useId()
  const field = useRef<HTMLTextAreaElement>(null)
  /** Connecting, or waiting for an answer: the field still takes text, but nothing can be sent. */
  const busy = state.phase === "waiting"
  const talking = state.phase === "live" || (busy && state.kind === "voice")
  /** What went wrong, or why talking ended. The rest shows where it happens. */
  const notice = state.phase === "error" || state.phase === "idle" ? describe(state) : undefined
  const empty = !hasWords(value)

  // On a computer the first question can be typed right away. On a phone this would open the keyboard over the page.
  useEffect(() => {
    if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true })
  }, [])

  function submit() {
    if (empty) return field.current?.focus()
    if (busy) return
    onAsk(value)
    // The next one, too. On a phone the keyboard would cover the answer.
    if (matchMedia("(pointer: fine)").matches) field.current?.focus({ preventScroll: true })
    else field.current?.blur()
  }

  return (
    <>
      {notice && (
        <p className="mb-3 text-sm leading-relaxed text-gray-600">
          <span className={cn("font-medium", state.phase === "error" ? "text-dangerink" : "text-gray-900")}>{notice[0]}.</span> {notice[1]}
        </p>
      )}
      <div className="rounded-2xl border border-gray-400 bg-paper transition-colors has-[textarea:focus]:border-brush">
        {talking && <Talking state={state} onStop={onStop} />}
        <form
          className="flex items-end gap-1 p-2"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <label htmlFor={id} className="sr-only">
            Your question
          </label>
          <textarea
            ref={field}
            id={id}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              // Shift+Enter starts a new line, and so does Enter while an input method is still picking characters.
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return
              e.preventDefault()
              submit()
            }}
            placeholder="Ask a jungle question"
            maxLength={300}
            autoComplete="off"
            enterKeyHint="send"
            className="max-h-40 min-w-0 flex-1 resize-none bg-transparent px-3 py-2 text-[1rem] leading-6 sm:text-base sm:leading-6 text-gray-900 outline-none [field-sizing:content] [scrollbar-width:thin] placeholder:text-gray-500"
          />
          {!talking && (
            <button
              type="button"
              // The second click of a double click would undo the first.
              onClick={(e) => e.detail < 2 && onTalk()}
              aria-label="Ask out loud"
              title="Ask out loud. Uses your microphone until you stop."
              className={cn(button, "text-gray-500 hover:bg-gray-100 hover:text-gray-900")}
            >
              <Mic aria-hidden className="h-[18px] w-[18px]" />
            </button>
          )}
          {/* aria-disabled and not disabled, which would drop keyboard focus from the button just pressed. */}
          <button
            type="submit"
            aria-disabled={busy || empty}
            aria-label="Send"
            className={cn(button, "bg-gray-900 text-paper hover:opacity-85 aria-disabled:cursor-default aria-disabled:bg-gray-100 aria-disabled:text-gray-400 aria-disabled:hover:opacity-100")}
          >
            <ArrowUp aria-hidden className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </button>
        </form>
      </div>
    </>
  )
}
