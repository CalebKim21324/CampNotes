import { useEffect, useMemo, useRef, useState } from "react"
import { useConversationControls, type DisconnectionDetails } from "@elevenlabs/react"

import { addAgentLine, addLine, correctLine, type Line } from "@/components/voice/transcript"
import { voiceClientTools } from "@/lib/voice/tools"
import type { VoiceData } from "@/lib/voice/types"

/** The agent ends every session after this long (max_duration_seconds in voice/agent.json). */
const LIMIT_MS = 120_000
/** The page ends it too, in case the agent didn't, but leaves it time to say its goodbye. */
const GOODBYE_MS = 5_000
/** How long to wait for a connection, and for the greeting before a typed question is sent. */
const CONNECT_MS = 20_000
const GREETING_MS = 1_500

export type Kind = "voice" | "text"
export type Problem = "mic-blocked" | "mic-missing" | "mic-busy" | "not-configured" | "unavailable" | "dropped"

export type SessionState =
  | { phase: "idle"; ended?: "stopped" | "time" | "agent" }
  | { phase: "connecting"; kind: Kind }
  | { phase: "live"; kind: Kind; speaking: boolean; endsAt: number }
  | { phase: "error"; kind: Kind; problem: Problem }

/** One try at a session. Anything that arrives for a try that's no longer the current one is ignored. */
interface Attempt {
  kind: Kind
  /** The typed question it was started with. */
  question?: string
  /** The transcript before it, to go back to if it never gets going. */
  before: Line[]
  /** What was typed, to tell it from speech if the server repeats it back. */
  typed: string[]
  abort: AbortController
  mic?: MediaStream
  timer?: ReturnType<typeof setTimeout>
  /** When its 2 minutes are up. Missing until it connects. */
  endsAt?: number
  /** Whether questions are getting through. */
  live?: boolean
  outOfCredits?: boolean
}

class Failure extends Error {
  constructor(readonly problem: Problem) {
    super(problem)
  }
}

async function getSignedUrl(signal: AbortSignal): Promise<string> {
  const res = await fetch("/api/voice/session", { method: "POST", signal })
  if (!res.ok) throw new Failure(res.status === 503 ? "not-configured" : "unavailable")
  return (await res.json()).signedUrl
}

/** Browsers name what went wrong with the microphone. Any other error means the service couldn't be reached. */
function problemOf(error: unknown): Problem {
  if (error instanceof Failure) return error.problem
  switch (error instanceof Error && error.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "mic-blocked"
    case "NotFoundError":
    case "OverconstrainedError":
      return "mic-missing"
    case "NotReadableError":
    case "AbortError":
      return "mic-busy"
    default:
      return "unavailable"
  }
}

const aboutCredits = (text?: string) => /quota|credit/i.test(text ?? "")

/** Why a session that was running ended. */
function endOf({ kind, endsAt = 0, outOfCredits }: Attempt, details: DisconnectionDetails): SessionState {
  // The agent's clock starts a moment before the page's.
  const timeUp = Date.now() > endsAt - 3_000 || (details.reason === "error" && details.context.type === "max_duration_exceeded")
  if (timeUp) return { phase: "idle", ended: "time" }
  if (details.reason !== "error") return { phase: "idle", ended: "agent" }
  return { phase: "error", kind, problem: outOfCredits || aboutCredits(details.closeReason) ? "unavailable" : "dropped" }
}

/** Lets go of everything a try holds, except the connection, which is the SDK's. */
function release({ abort, timer, mic }: Attempt) {
  abort.abort()
  clearTimeout(timer)
  mic?.getTracks().forEach((track) => track.stop())
}

/** Runs one conversation at a time, spoken or typed, and keeps its state and transcript. */
export function useVoiceSession(data: VoiceData) {
  const { startSession, endSession, sendUserMessage } = useConversationControls()
  const clientTools = useMemo(() => voiceClientTools(data), [data])
  const [state, setState] = useState<SessionState>({ phase: "idle" })
  const [lines, setLines] = useState<Line[]>([])
  // Lives here and not in the text field, so a question that never got through goes back in it.
  const [draft, setDraft] = useState("")
  const current = useRef<Attempt | null>(null)

  // On leaving the page the SDK hangs up. This drops what was still on its way there.
  useEffect(
    () => () => {
      if (current.current) release(current.current)
      current.current = null
    },
    [],
  )

  function close() {
    const attempt = current.current
    if (!attempt) return
    current.current = null
    release(attempt)
    endSession()
    if (!attempt.live) {
      setLines(attempt.before)
      setDraft((d) => d || (attempt.question ?? ""))
    }
  }

  function finish(next: SessionState) {
    close()
    setState(next)
  }

  async function open(kind: Kind, question?: string) {
    close()
    const attempt: Attempt = { kind, question, before: lines, typed: question ? [question] : [], abort: new AbortController() }
    current.current = attempt
    const isCurrent = () => current.current === attempt
    const fail = (error: unknown) => {
      if (isCurrent()) finish({ phase: "error", kind, problem: problemOf(error) })
    }

    setState({ phase: "connecting", kind })
    if (lines.length) setLines((l) => addLine(l, { who: "note", text: "New conversation. The agent doesn't remember the one above." }))
    if (question) setLines((l) => addLine(l, { who: "you", text: question }))

    let signedUrl: string
    try {
      signedUrl = await getSignedUrl(attempt.abort.signal)
      if (kind === "voice" && isCurrent()) {
        // Asked for here and not left to the SDK, so stopping while the browser's prompt is open never starts a session.
        // Browsers don't offer the microphone at all on pages that aren't secure.
        if (!navigator.mediaDevices) throw new Failure("mic-blocked")
        attempt.mic = await navigator.mediaDevices.getUserMedia({ audio: true })
      }
    } catch (error) {
      return fail(error)
    }
    // Stopped while the browser was asking: the microphone opened after the cleanup, so it's closed here.
    if (!isCurrent()) return release(attempt)

    const goLive = () => {
      if (!isCurrent() || attempt.live || !attempt.endsAt) return
      attempt.live = true
      setState({ phase: "live", kind, speaking: false, endsAt: attempt.endsAt })
      if (question) sendUserMessage(question)
    }

    attempt.timer = setTimeout(() => fail(new Failure("unavailable")), CONNECT_MS)
    startSession({
      signedUrl,
      clientTools,
      // The one override the agent allows. Without it a typed session would ask for the microphone too.
      ...(kind === "text" && { textOnly: true, overrides: { conversation: { textOnly: true } } }),
      onConnect: () => {
        if (!isCurrent()) return
        // The SDK has a stream of its own by now. This one was held until then so no browser asks twice.
        release(attempt)
        attempt.endsAt = Date.now() + LIMIT_MS
        attempt.timer = setTimeout(() => finish({ phase: "idle", ended: "time" }), LIMIT_MS + GOODBYE_MS)
        if (kind === "voice") goLive()
        else setTimeout(goLive, GREETING_MS)
      },
      onModeChange: ({ mode }) => {
        if (isCurrent()) setState((s) => (s.phase === "live" ? { ...s, speaking: mode === "speaking" } : s))
      },
      onMessage: ({ role, message, event_id, response_id }) => {
        if (!isCurrent()) return
        if (role === "user") {
          const repeat = attempt.typed.indexOf(message.trim())
          if (repeat < 0) setLines((l) => addLine(l, { who: "you", text: message }))
          else attempt.typed.splice(repeat, 1)
        } else if (kind === "text" && !attempt.live) {
          // The greeting asks what they'd like to know. They've already said, so it's left out.
          goLive()
        } else {
          setLines((l) => addAgentLine(l, { text: message, event: event_id, response: response_id }))
        }
      },
      onAgentResponseCorrection: (c) => {
        if (isCurrent()) setLines((l) => correctLine(l, c.original_agent_response, c.corrected_agent_response, c.event_id))
      },
      onError: (message, error) => {
        if (!isCurrent()) return
        // Once connected, an error doesn't have to end the session. When it does, onDisconnect says so.
        if (attempt.endsAt) attempt.outOfCredits ||= aboutCredits(message)
        else fail(error)
      },
      onDisconnect: (details) => {
        if (isCurrent()) finish(endOf(attempt, details))
      },
    })
  }

  return {
    state,
    lines,
    draft,
    setDraft,
    talk: () => void open("voice"),
    stop: () => finish({ phase: "idle", ended: "stopped" }),
    /** Sends typed text into the running session, or starts a typed session with it. */
    ask(text: string) {
      const question = text.trim()
      if (!question || state.phase === "connecting") return
      if (state.phase === "live") {
        sendUserMessage(question)
        current.current?.typed.push(question)
        setLines((l) => addLine(l, { who: "you", text: question }))
      } else {
        void open("text", question)
      }
      setDraft("")
    },
  }
}
