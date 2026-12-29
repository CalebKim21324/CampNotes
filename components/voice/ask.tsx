"use client"

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react"
import { ConversationProvider } from "@elevenlabs/react"
import { SquarePen } from "lucide-react"

import Composer from "@/components/voice/composer"
import { useVoiceSession } from "@/components/voice/session"
import { describe } from "@/components/voice/status"
import Suggestions, { type Suggestion } from "@/components/voice/suggestions"
import Transcript, { type Line } from "@/components/voice/transcript"
import type { VoiceData } from "@/lib/voice/types"
import { cn } from "@/lib/utils"

interface Props {
  data: VoiceData
  suggestions: Suggestion[]
}

/** Ask Camp Notes: a text field first, and talking for those who'd rather. */
export default function Ask(props: Props) {
  return (
    <ConversationProvider>
      <Chat {...props} />
    </ConversationProvider>
  )
}

/** How far the end of the chat can be below the screen and still count as being looked at. */
const NEAR = 48

/**
 * Keeps the newest line on screen, unless the visitor has scrolled up to read. A new question always brings it back, and
 * a new chat goes back to the top.
 */
function useFollow(chat: RefObject<HTMLElement | null>, lines: Line[], waiting: boolean) {
  const follows = useRef(true)
  const started = useRef(false)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const below = (chat.current?.getBoundingClientRect().bottom ?? 0) - window.innerHeight
      // Only scrolling up lets go: on its way down to a new line, the page is also far from the end for a moment.
      if (below < NEAR) follows.current = true
      else if (window.scrollY < last) follows.current = false
      last = window.scrollY
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [chat])

  useLayoutEffect(() => {
    const last = lines.at(-1)
    if (!last && started.current) {
      window.scrollTo({ top: 0, behavior: "instant" })
      // The button just pressed is gone. Not on touch screens, where the keyboard would cover the example questions.
      if (window.matchMedia("(pointer: fine)").matches) chat.current?.querySelector("textarea")?.focus({ preventScroll: true })
    }
    started.current = !!last
    if (!last) return
    if (last.typed || last.who === "note") follows.current = true
    // Smooth, or not for visitors who'd rather have less motion: scroll-behavior in globals.css decides.
    if (follows.current) chat.current?.scrollIntoView({ block: "end" })
  }, [chat, lines, waiting])
}

function Chat({ data, suggestions }: Props) {
  const { state, lines, draft, setDraft, talk, stop, ask, clear } = useVoiceSession(data)
  const chat = useRef<HTMLElement>(null)
  const started = lines.length > 0
  const busy = state.phase === "waiting"
  const talking = state.phase === "live" || (busy && state.kind === "voice")
  const waiting = (busy || talking) && lines.at(-1)?.who === "you"
  useFollow(chat, lines, waiting)

  return (
    // As tall as what's left of the screen under the navbar. The field sits a little above the middle of it, and slides to
    // the bottom when the conversation starts: the space under it closes, and what's above takes the rest.
    <section
      ref={chat}
      aria-label="Ask Camp Notes"
      className="mx-auto flex min-h-[calc(100svh-7rem)] max-w-[44rem] flex-col sm:min-h-[calc(100svh-8rem)]"
    >
      {/* Told to screen readers as it changes, except whose turn it is, which would be read out over the agent's answers. */}
      <p role="status" className="sr-only">
        {describe(state.phase === "live" ? { ...state, speaking: false } : state)?.join(". ")}
      </p>

      <div className={cn("flex grow-[2] basis-0 flex-col", !started && "justify-end")}>
        {started ? (
          <>
            <header className="mb-8 flex h-9 items-center justify-between gap-4">
              <h1 className="text-base">Ask Camp Notes</h1>
              <button
                type="button"
                onClick={clear}
                className="press -mr-2.5 inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              >
                <SquarePen aria-hidden className="h-4 w-4" />
                New chat
              </button>
            </header>
            <Transcript lines={lines} waiting={waiting} announce={!talking} />
          </>
        ) : (
          <header>
            <h1 className="text-[1.625rem] sm:text-[2rem]">Ask Camp Notes</h1>
            <p className="mt-3 max-w-xl leading-relaxed text-gray-600">
              Champions, builds, clears and macro, answered from the tier list, guides and fundamentals on this site.
            </p>
          </header>
        )}
      </div>

      <div
        className={cn(
          "z-10 pb-4 pt-6",
          // Answers scroll away under it. A short screen, or one that's zoomed in, has no room to spare for that.
          started && "bottom-0 bg-gradient-to-t from-paper from-75% [@media(min-height:30rem)]:sticky",
        )}
      >
        <Composer state={state} value={draft} onChange={setDraft} onAsk={ask} onTalk={talk} onStop={stop} />
      </div>

      <div className={cn("basis-0 transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", started ? "grow-0" : "grow-[3]")}>
        {!started && (
          <>
            <Suggestions suggestions={suggestions} onAsk={ask} busy={busy} />
            <p className="mt-7 pb-4 text-[13px] leading-relaxed text-gray-500">
              Your questions go to ElevenLabs, which runs the AI. Stats are from patch {data.patch}, {data.region}, {data.rank}.
            </p>
          </>
        )}
      </div>
    </section>
  )
}
