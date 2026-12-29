import { useEffect, useMemo, useRef, useState } from "react"
import { useConversationControls, type DisconnectionDetails, type HookOptions } from "@elevenlabs/react"

import { addAgentLine, addHeardLine, addLine, correctLine, type Line } from "@/components/voice/transcript"
import { voiceClientTools } from "@/lib/voice/tools"
import type { VoiceData } from "@/lib/voice/types"

/** The agent ends every session after this long (max_duration_seconds in voice/agent.json). */
const LIMIT_MS = 120_000
/** The page ends it too, in case the agent didn't, but leaves it time to say its goodbye. */
const GOODBYE_MS = 5_000
/** How long to wait for a connection, and for the greeting before a typed question is sent. */
const CONNECT_MS = 20_000
const GREETING_MS = 3_000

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
  /** The transcript before it, to go back to if it never gets going. */
  before: Line[]
  /** The last typed question, until something is said back. If nothing is, it goes back in the text field. */
  asked?: Line
  abort: AbortController
  mic?: MediaStream
  /** Keeps the screen on, since a phone that locks cuts the conversation off. */
  screen?: WakeLockSentinel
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
function release({ abort, timer, mic, screen }: Attempt) {
  abort.abort()
  clearTimeout(timer)
  mic?.getTracks().forEach((track) => track.stop())
  void screen?.release()
}

/**
 * Has the SDK use the microphone the page already opened while it connects. It would open one of its own, with no way to
 * hand it another or to give up, and if the network hangs that one stays on for minutes after a cancel. It asks before
 * `start` returns, as long as its wake lock is off, so getUserMedia is only replaced for that one call.
 */
function lendMic(mic: MediaStream, start: () => void) {
  const devices = navigator.mediaDevices
  const original = devices.getUserMedia
  devices.getUserMedia = async () => mic
  try {
    start()
  } finally {
    devices.getUserMedia = original
  }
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
    const { live, before, asked } = attempt
    if (!live) setLines(before)
    if (!asked) return
    setLines((l) => l.filter((line) => line !== asked))
    // In front of anything typed since, so neither is lost.
    setDraft((d) => (d ? `${asked.text} ${d}` : asked.text))
  }

  function finish(next: SessionState) {
    close()
    setState(next)
  }

  async function open(kind: Kind, asked?: Line) {
    // close() puts a question that's still waiting for its answer back in the text field.
    const unanswered = current.current?.asked
    const before = lines.filter((line) => line !== unanswered)
    close()
    const attempt: Attempt = { kind, asked, before, abort: new AbortController() }
    current.current = attempt
    const isCurrent = () => current.current === attempt
    const fail = (error: unknown) => {
      if (isCurrent()) finish({ phase: "error", kind, problem: problemOf(error) })
    }

    setState({ phase: "connecting", kind })
    if (before.length) setLines((l) => addLine(l, { who: "note", text: "New conversation. The agent doesn't remember the one above." }))
    if (asked) setLines((l) => addLine(l, asked))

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
      if (asked) sendUserMessage(asked.text)
    }

    const options: HookOptions = {
      signedUrl,
      clientTools,
      // For lendMic. The page takes its own once it's connected.
      useWakeLock: false,
      // The one override the agent allows. Without it a typed session would ask for the microphone too.
      ...(kind === "text" && { textOnly: true, overrides: { conversation: { textOnly: true } } }),
      onConnect: () => {
        if (!isCurrent()) return
        // The SDK has a stream of its own by now. This one was held until then so no browser asks twice.
        release(attempt)
        attempt.endsAt = Date.now() + LIMIT_MS
        attempt.timer = setTimeout(() => finish({ phase: "idle", ended: "time" }), LIMIT_MS + GOODBYE_MS)
        if (kind === "text") return void setTimeout(goLive, GREETING_MS)
        goLive()
        navigator.wakeLock?.request("screen").then(
          (lock) => {
            if (isCurrent()) attempt.screen = lock
            else void lock.release()
          },
          () => {}, // Not allowed, and then the screen just dims as usual.
        )
      },
      onModeChange: ({ mode }) => {
        if (isCurrent()) setState((s) => (s.phase === "live" ? { ...s, speaking: mode === "speaking" } : s))
      },
      onMessage: ({ role, message, event_id, response_id }) => {
        if (!isCurrent()) return
        if (role === "user") {
          setLines((l) => addHeardLine(l, message))
        } else if (kind === "text" && !attempt.live) {
          // The greeting asks what they'd like to know. They've already said, so it's left out.
          goLive()
        } else {
          attempt.asked = undefined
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
    }
    attempt.timer = setTimeout(() => fail(new Failure("unavailable")), CONNECT_MS)
    if (attempt.mic) lendMic(attempt.mic, () => startSession(options))
    else startSession(options)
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
      const asked: Line = { who: "you", text: text.trim(), typed: true }
      const attempt = current.current
      const connecting = attempt && !attempt.live
      if (!asked.text || connecting) return
      // An example leaves a half-typed question alone.
      if (text === draft) setDraft("")
      if (!attempt) return void open("text", asked)
      attempt.asked = asked
      setLines((l) => addLine(l, asked))
      try {
        sendUserMessage(asked.text)
      } catch {
        // The session is just closing. When it has, the question goes back in the field.
      }
    },
  }
}
