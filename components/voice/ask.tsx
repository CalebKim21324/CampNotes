"use client"

import { ConversationProvider } from "@elevenlabs/react"

import Composer from "@/components/voice/composer"
import { useVoiceSession } from "@/components/voice/session"
import { describe } from "@/components/voice/status"
import Talk from "@/components/voice/talk"
import Transcript from "@/components/voice/transcript"
import type { VoiceData } from "@/lib/voice/types"
import { cn } from "@/lib/utils"

/** Ask Camp Notes: a text field first, and talking for those who'd rather. */
export default function Ask({ data }: { data: VoiceData }) {
  return (
    <ConversationProvider>
      <Panel data={data} />
    </ConversationProvider>
  )
}

function Panel({ data }: { data: VoiceData }) {
  const { state, lines, draft, setDraft, talk, stop, ask } = useVoiceSession(data)
  const typed = state.phase !== "idle" && state.kind === "text"
  const busy = state.phase === "waiting"
  const talking = state.phase === "live" || (busy && !typed)
  const words = describe(state)
  return (
    <section
      aria-label="Ask Camp Notes"
      className={cn(
        "mt-8 flex scroll-mb-4 flex-col rounded-xl border bg-paper",
        // As tall as what the navbar leaves of the screen at most, so an answer and the field under it are seen together.
        // A short screen, or one that's zoomed in, has no room for that. There the card grows and the page scrolls.
        lines.length > 0 && "[@media(min-height:30rem)]:max-h-[calc(100svh-7rem)]",
      )}
    >
      {/* Told to screen readers as it changes, except whose turn it is, which would be read out over the agent's answers. */}
      <p role="status" className="sr-only">
        {describe(state.phase === "live" ? { ...state, speaking: false } : state)?.join(". ")}
      </p>
      {lines.length > 0 && (
        <Transcript lines={lines} waiting={(busy || talking) && lines.at(-1)?.who === "you"} announce={!talking} />
      )}
      {/* Stays at the bottom of the screen while the end of a conversation is still below it. */}
      <div className="bottom-0 shrink-0 rounded-xl bg-paper [@media(min-height:30rem)]:sticky">
        <Composer
          value={draft}
          onChange={setDraft}
          onAsk={ask}
          busy={busy}
          talking={talking}
          examples={lines.length === 0}
          problem={typed && state.phase === "error" ? words : undefined}
        />
        <Talk state={state} words={typed ? undefined : words} onTalk={talk} onStop={stop} />
      </div>
    </section>
  )
}
