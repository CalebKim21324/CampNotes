"use client"

import { useEffect, useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react"
import Link from "next/link"
import { SquarePen } from "lucide-react"

import Gold from "@/components/gold"
import Composer from "@/components/voice/composer"
import { useAsk } from "@/components/voice/session"
import { describe } from "@/components/voice/status"
import Suggestions, { type Suggestion } from "@/components/voice/suggestions"
import Transcript, { type Line } from "@/components/voice/transcript"
import { takeQuestion } from "@/lib/voice/handoff"
import type { VoiceData } from "@/lib/voice/types"
import { cn } from "@/lib/utils"

interface Props {
  /** Which games the stats are from. */
  data: Pick<VoiceData, "patch" | "region" | "rank">
  suggestions: Suggestion[]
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
    if (last.who !== "agent") follows.current = true
    // Smooth, or not for visitors who'd rather have less motion: scroll-behavior in globals.css decides.
    if (follows.current) chat.current?.scrollIntoView({ block: "end" })
  }, [chat, lines, waiting])
}

/** Ask Camp Notes: a question in a text field, and the answer above it. */
export default function Ask({ data, suggestions }: Props) {
  const { state, lines, draft, setDraft, ask, clear } = useAsk()
  const chat = useRef<HTMLElement>(null)
  const started = lines.length > 0
  const busy = state.phase === "waiting"
  const waiting = busy && lines.at(-1)?.who === "you"
  useFollow(chat, lines, waiting)

  // A question typed on the homepage is asked right away. After a tick, so that React's double mount in dev doesn't cancel it.
  const first = useEffectEvent(() => {
    const question = takeQuestion()
    if (question) ask(question)
  })
  useEffect(() => {
    const timer = setTimeout(() => first())
    return () => clearTimeout(timer)
  }, [])

  return (
    // As tall as what's left of the screen under the navbar. The field sits a little above the middle of it, and slides to
    // the bottom when the conversation starts: the space under it closes, and what's above takes the rest.
    <section
      ref={chat}
      aria-label="Ask Camp Notes"
      className="mx-auto flex min-h-[calc(100svh-7rem)] max-w-[44rem] flex-col sm:min-h-[calc(100svh-8rem)]"
    >
      {/* Told to screen readers as it changes. */}
      <p role="status" className="sr-only">
        {describe(state)?.join(". ")}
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
            <Transcript lines={lines} waiting={waiting} />
          </>
        ) : (
          <header>
            <h1 className="text-[2rem] leading-tight tracking-tighter sm:text-[2.5rem] sm:leading-tight">
              Ask <Gold>Camp Notes</Gold>
            </h1>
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
        <Composer state={state} value={draft} onChange={setDraft} onAsk={ask} />
      </div>

      <div className={cn("basis-0 transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none", started ? "grow-0" : "grow-[3]")}>
        {!started && (
          <>
            <Suggestions suggestions={suggestions} onAsk={ask} busy={busy} />
            <p className="mt-7 pb-4 text-[13px] leading-relaxed text-gray-500">
              Your questions go to Claude, the AI that answers them. It can be wrong, so check the page it links to.{" "}
              <Link href="/privacy" className="underline underline-offset-2 hover:text-gray-900">
                Privacy
              </Link>
              <br />
              Stats are from patch {data.patch}, {data.region}, {data.rank}.
            </p>
          </>
        )}
      </div>
    </section>
  )
}
