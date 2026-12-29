import { useEffect, useRef, useState } from "react"
import { useConversationControls, type DisconnectionDetails, type HookOptions } from "@elevenlabs/react"

import { addAgentLine, addHeardLine, addLine, correctLine, hasWords, type Line } from "@/components/voice/transcript"
import { voiceClientTools } from "@/lib/voice/tools"
import type { Library, Source, VoiceData } from "@/lib/voice/types"

/** The agent ends every session after this long (max_duration_seconds in voice/agent.json). */
const LIMIT_MS = 120_000
/** Room for the agent's goodbye. A spoken session lasts this much longer, and a typed one ends before it. */
const GOODBYE_MS = 5_000
/** How long to wait for a connection, and for the greeting before a typed question is sent. */
const CONNECT_MS = 20_000
const GREETING_MS = 3_000
/** How long a typed question waits for its answer. It starts again when the agent looks something up. */
const ANSWER_MS = 20_000
/** How long after its last words an answer counts as finished, if the agent never says that it is. */
const FINISHED_MS = 3_000
/** The most of a question or an answer that's passed on to the next conversation. */
const MAX_PASSED_ON = 600
/** Less than the agent waits for a tool (response_timeout_secs in voice/tools.json), so it hears that this failed. */
const LIBRARY_MS = 8_000

export type Kind = "voice" | "text"
export type Problem = "mic-blocked" | "mic-missing" | "mic-busy" | "not-configured" | "unavailable" | "dropped"

/** A typed session is idle between its answers: whoever is reading doesn't need to know that it's still open. */
export type SessionState =
  | { phase: "idle"; ended?: "stopped" | "time" | "agent" }
  /** Connecting, or for a typed question until it's answered. Nothing else can be sent. */
  | { phase: "waiting"; kind: Kind }
  | { phase: "live"; kind: "voice"; speaking: boolean; endsAt: number }
  | { phase: "error"; kind: Kind; problem: Problem }

/** One try at a session. Anything that arrives for a try that's no longer the current one is ignored. */
interface Attempt {
  kind: Kind
  /** Its line in the transcript about what's remembered, to take out again if nothing comes under it. */
  note?: Line
  /** The typed question that's waiting for its answer. If none comes, it goes back in the text field. */
  asked?: Line
  /** What's been said to a typed question since the last lookup. It's the answer once the agent has finished. */
  answer?: string
  /** The pages its tools have read for the next answer. */
  sources: Source[]
  abort: AbortController
  mic?: MediaStream
  /** Keeps the screen on, since a phone that locks cuts the conversation off. */
  screen?: WakeLockSentinel
  timer?: ReturnType<typeof setTimeout>
  /** When its 2 minutes are up. Missing until it connects. */
  endsAt?: number
  /** Whether the greeting is out of the way and the first typed question has been sent. */
  greeted?: boolean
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

let library: Promise<Library> | undefined

/** Fetches the builds, guides and fundamentals the first time an answer needs them. If that fails, the next one tries again. */
function fetchLibrary(): Promise<Library> {
  library ??= fetch("/ask/library", { signal: AbortSignal.timeout(LIBRARY_MS) })
    .then((res) => {
      if (!res.ok) throw new Error(`The library answered ${res.status}`)
      return res.json()
    })
    .then((found) => {
      // Something between the page and the site can answer with JSON of its own.
      if (!found?.builds || !found.guides || !found.fundamentals?.[0]?.id) throw new Error("That isn't the library")
      return found
    })
    .catch((error) => {
      library = undefined
      throw error
    })
  return library
}

const short = (text: string) => (text.length > MAX_PASSED_ON ? `${text.slice(0, MAX_PASSED_ON)}…` : text)

/** What a new typed session is told about the last one, so "And his runes?" still makes sense. */
const background = (question: string, answer: string) =>
  `The player's last question was: "${short(question)}" Your answer was: "${short(answer)}"`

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
function endOf({ kind, asked, answer, endsAt = 0, outOfCredits }: Attempt, details: DisconnectionDetails): SessionState {
  const failed = details.reason === "error"
  if (kind === "voice") {
    // The agent's clock starts a moment before the page's.
    const timeUp = Date.now() > endsAt - 3_000 || (failed && details.context.type === "max_duration_exceeded")
    if (timeUp) return { phase: "idle", ended: "time" }
    if (!failed) return { phase: "idle", ended: "agent" }
  } else if (!asked || answer) return { phase: "idle" }
  return { phase: "error", kind, problem: !failed || outOfCredits || aboutCredits(details.closeReason) ? "unavailable" : "dropped" }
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
  const { startSession, endSession, sendUserMessage, sendContextualUpdate } = useConversationControls()
  const [state, setState] = useState<SessionState>({ phase: "idle" })
  const [lines, setLines] = useState<Line[]>([])
  // Lives here and not in the text field, so a question that never got through goes back in it.
  const [draft, setDraft] = useState("")
  const current = useRef<Attempt | null>(null)
  /** What the next typed session is told about this one. */
  const passedOn = useRef<string>(undefined)

  // On leaving the page the SDK hangs up. This drops what was still on its way there.
  useEffect(
    () => () => {
      if (current.current) release(current.current)
      current.current = null
    },
    [],
  )

  /** Ends the current try. A question that got no answer goes back in the text field. */
  function close() {
    const attempt = current.current
    if (!attempt) return
    current.current = null
    release(attempt)
    endSession()
    const { note, asked, answer } = attempt
    // Cut off in the middle of its answer. That stays on the page, but it's not something to build on.
    if (answer) return void (passedOn.current = undefined)
    setLines((l) => {
      const at = asked ? l.indexOf(asked) : l.length
      // With the question goes anything the agent said before looking it up, like "Let me check".
      return l.filter((line, i) => line !== note && (i < at || (line !== asked && line.who !== "agent")))
    })
    // In front of anything typed since, so neither is lost.
    if (asked) setDraft((d) => (d ? `${asked.text} ${d}` : asked.text))
  }

  function finish(next: SessionState) {
    close()
    setState(next)
  }

  function send(attempt: Attempt, asked: Line, context?: string) {
    attempt.asked = asked
    attempt.sources = []
    if (attempt.kind === "text") {
      setState({ phase: "waiting", kind: "text" })
      wait(attempt, ANSWER_MS)
    }
    try {
      // Doesn't get a reply of its own, and nothing about it comes back to the page.
      if (context) sendContextualUpdate(context)
      sendUserMessage(asked.text)
    } catch {
      // The session is just closing. When it has, the question goes back in the field.
    }
  }

  /** Gives the agent this long to answer a typed question, or to say more. */
  function wait(attempt: Attempt, ms: number) {
    clearTimeout(attempt.timer)
    attempt.timer = setTimeout(() => {
      if (attempt.answer) answered(attempt)
      else finish({ phase: "error", kind: "text", problem: "unavailable" })
    }, ms)
  }

  /** A typed question has its whole answer, so the next one can be sent. */
  function answered(attempt: Attempt) {
    const { asked, answer, endsAt = 0 } = attempt
    if (!asked || !answer) return
    passedOn.current = background(asked.text, answer)
    attempt.asked = attempt.answer = attempt.note = undefined
    setState({ phase: "idle" })
    clearTimeout(attempt.timer)
    // Early enough that no question is still waiting when the agent's time is up. The next one starts another session.
    attempt.timer = setTimeout(() => finish({ phase: "idle" }), endsAt - GOODBYE_MS - ANSWER_MS - Date.now())
  }

  async function open(kind: Kind, asked?: Line) {
    close()
    const context = kind === "text" ? passedOn.current : undefined
    const memory = context ? "only remembers the last answer" : "doesn't remember anything"
    const note: Line = { who: "note", text: `New conversation. Camp Notes ${memory} above this line.` }
    const attempt: Attempt = { kind, note, asked, sources: [], abort: new AbortController() }
    current.current = attempt
    const isCurrent = () => current.current === attempt
    const fail = (error: unknown) => {
      if (isCurrent()) finish({ phase: "error", kind, problem: problemOf(error) })
    }

    setState({ phase: "waiting", kind })
    setLines((l) => [...l, ...(l.length ? [note] : []), ...(asked ? [asked] : [])])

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

    const greeted = () => {
      if (!isCurrent() || attempt.greeted || !asked) return
      attempt.greeted = true
      send(attempt, asked, context)
    }

    const options: HookOptions = {
      signedUrl,
      clientTools: voiceClientTools(data, fetchLibrary, (sources) => attempt.sources.push(...sources)),
      // For lendMic. The page takes its own once it's connected.
      useWakeLock: false,
      // The one override the agent allows. Without it a typed session would ask for the microphone too.
      ...(kind === "text" && { textOnly: true, overrides: { conversation: { textOnly: true } } }),
      onConnect: () => {
        if (!isCurrent()) return
        // The SDK has a stream of its own by now. This one was held until then so no browser asks twice.
        release(attempt)
        attempt.endsAt = Date.now() + LIMIT_MS
        if (kind === "text") return void (attempt.timer = setTimeout(greeted, GREETING_MS))
        attempt.timer = setTimeout(() => finish({ phase: "idle", ended: "time" }), LIMIT_MS + GOODBYE_MS)
        setState({ phase: "live", kind, speaking: false, endsAt: attempt.endsAt })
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
        // The greeting asks what they'd like to know. They've already said, so it's left out.
        if (kind === "text" && !attempt.greeted) return greeted()
        // Nothing is heard in a typed session, and what was typed is in the transcript already.
        if (!hasWords(message) || (kind === "text" && role === "user")) return
        if (kind === "voice") attempt.note = passedOn.current = undefined
        const { sources } = attempt
        attempt.sources = []
        // Something else was said before the answer came, so the pages read for it go too.
        if (role === "user") return setLines((l) => addHeardLine(l, message))
        setLines((l) => addAgentLine(l, { text: message, event: event_id, response: response_id, sources }))
        if (kind === "voice") {
          attempt.asked = undefined
        } else if (attempt.asked) {
          attempt.answer = message
          wait(attempt, FINISHED_MS)
        }
      },
      onIncomingEvent: ({ type }) => {
        if (!isCurrent() || kind === "voice" || !attempt.asked) return
        if (type === "agent_response_complete") answered(attempt)
        if (type === "client_tool_call") {
          // Whatever it said before this wasn't the answer yet.
          attempt.answer = undefined
          wait(attempt, ANSWER_MS)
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
      // An example leaves a half-typed question alone.
      if (text === draft) setDraft("")
      if (!current.current) return void open("text", asked)
      setLines((l) => addLine(l, asked))
      send(current.current, asked)
    },
    /** Back to an empty page. The next question starts from nothing. */
    clear() {
      close()
      passedOn.current = undefined
      setLines([])
      setDraft("")
      setState({ phase: "idle" })
    },
  }
}
