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
  const open = state.phase === "connecting" || state.phase === "live"
  const typed = state.phase !== "idle" && state.kind === "text"
  const words = describe(state)
  return (
    <section
      aria-label="Ask Camp Notes"
      className={cn(
        "mt-8 flex scroll-mb-4 flex-col rounded-xl border bg-paper",
        // As tall as what the navbar leaves of the screen at most, so an answer and the field under it are seen together.
        lines.length > 0 && "max-h-[calc(100svh-7rem)]",
      )}
    >
      {/* Told to screen readers as it changes, except whose turn it is, which would be read out over the agent's answers. */}
      <p role="status" className="sr-only">
        {describe(state.phase === "live" ? { ...state, speaking: false } : state)?.join(". ")}
      </p>
      {lines.length > 0 && (
        <Transcript lines={lines} waiting={open && lines.at(-1)?.who === "you"} announce={!open || typed} />
      )}
      {/* Stays at the bottom of the screen while the end of a conversation is still below it. */}
      <div className="sticky bottom-0 shrink-0 rounded-xl bg-paper">
        <Composer
          value={draft}
          onChange={setDraft}
          onAsk={ask}
          busy={state.phase === "connecting"}
          talking={open && !typed}
          examples={lines.length === 0}
          problem={typed && state.phase === "error" ? words : undefined}
        />
        <Talk state={state} words={typed ? undefined : words} onTalk={talk} onStop={stop} />
      </div>
    </section>
  )
}
