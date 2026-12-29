"use client"

import { ConversationProvider } from "@elevenlabs/react"
import { Mic, Square } from "lucide-react"

import Composer from "@/components/voice/composer"
import { useVoiceSession, type SessionState } from "@/components/voice/session"
import Status from "@/components/voice/status"
import Transcript from "@/components/voice/transcript"
import type { VoiceData } from "@/lib/voice/types"
import { cn } from "@/lib/utils"

export default function VoiceAgent({ data }: { data: VoiceData }) {
  return (
    <ConversationProvider>
      <Panel data={data} />
    </ConversationProvider>
  )
}

function Panel({ data }: { data: VoiceData }) {
  const { state, lines, draft, setDraft, talk, stop, ask } = useVoiceSession(data)
  const open = state.phase === "connecting" || state.phase === "live"
  return (
    <section aria-label="Voice agent" className="mt-8 rounded-xl border bg-paper/70 backdrop-blur-[2px]">
      <div className="px-5 py-6 sm:px-8 sm:py-8">
        <Status state={state} />
        <TalkButton state={state} onTalk={talk} onStop={stop} />
        <p className="mt-4 text-sm leading-relaxed text-gray-500">
          Talking needs your microphone so the agent can hear you. The sound goes to ElevenLabs, the service behind the voice, and the
          microphone turns off when you stop.
        </p>
      </div>
      {lines.length > 0 && (
        <Transcript
          lines={lines}
          waiting={open && lines.at(-1)?.who === "you"}
          announce={!(open && state.kind === "voice")}
        />
      )}
      <Composer value={draft} onChange={setDraft} onAsk={ask} busy={state.phase === "connecting"} />
    </section>
  )
}

/** The one main button. In a typed session it starts talking, since there's no microphone to stop. */
function TalkButton({ state, onTalk, onStop }: { state: SessionState; onTalk: () => void; onStop: () => void }) {
  const stops = state.phase === "connecting" || (state.phase === "live" && state.kind === "voice")
  const label = stops
    ? state.phase === "connecting"
      ? "Cancel"
      : "Stop talking"
    : state.phase === "error" && state.kind === "voice"
      ? "Try again"
      : "Start talking"
  const Icon = stops ? Square : Mic
  return (
    <button
      type="button"
      // The second click of a double click would undo the first.
      onClick={(e) => e.detail < 2 && (stops ? onStop() : onTalk())}
      className={cn(
        "press mt-6 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-lg px-7 text-sm font-medium sm:w-auto sm:min-w-44",
        stops ? "border bg-paper text-gray-900 hover:bg-gray-100" : "bg-gray-900 text-paper hover:opacity-85",
      )}
    >
      <Icon aria-hidden className={cn("h-4 w-4", stops && "fill-current")} />
      {label}
    </button>
  )
}
