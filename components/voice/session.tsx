import { useEffect, useRef, useState } from "react"

import { hasWords, type Line } from "@/components/voice/transcript"
import type { Exchange, Problem, Source } from "@/lib/voice/types"

export type AskState =
  | { phase: "idle" }
  /** From sending a question until it's answered. Nothing else can be sent. */
  | { phase: "waiting" }
  /** "dropped" is when the site itself didn't answer. */
  | { phase: "error"; problem: Problem | "dropped" }

/** The questions and their answers so far, for the next one to build on. */
const exchanges = (lines: Line[]) =>
  lines.flatMap(({ who, text }, i): Exchange[] => (who === "agent" && lines[i - 1]?.who === "you" ? [{ ask: lines[i - 1].text, answer: text }] : []))

async function send(question: string, history: Exchange[], signal: AbortSignal): Promise<{ answer: string; sources: Source[] } | { error: Problem }> {
  const res = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, history }),
    signal,
  })
  // The host turns away too many questions with a page of its own.
  return res.json().catch(() => ({ error: res.status === 429 ? "limit" : "unavailable" }))
}

/** The conversation: what's been said, what's being typed, and whether an answer is on its way. */
export function useAsk() {
  const [state, setState] = useState<AskState>({ phase: "idle" })
  const [lines, setLines] = useState<Line[]>([])
  // Lives here and not in the text field, so a question that got no answer goes back in it.
  const [draft, setDraft] = useState("")
  /** The question that's waiting for its answer. */
  const current = useRef<AbortController | null>(null)

  // After leaving the page nobody reads the answer, so it doesn't have to be finished either.
  useEffect(() => () => current.current?.abort(), [])

  async function ask(text: string) {
    if (current.current || !hasWords(text)) return
    const attempt = (current.current = new AbortController())
    const asked: Line = { who: "you", text: text.trim() }
    // An example leaves a half-typed question alone.
    if (text === draft) setDraft("")
    setLines((l) => [...l, asked])
    setState({ phase: "waiting" })

    const got = await send(asked.text, exchanges(lines), attempt.signal).catch(() => ({ error: "dropped" as const }))
    // Cleared, or left the page, while it was on its way.
    if (attempt.signal.aborted) return
    current.current = null
    if ("answer" in got) {
      setLines((l) => [...l, { who: "agent", text: got.answer, sources: got.sources }])
      setState({ phase: "idle" })
    } else {
      setLines((l) => l.filter((line) => line !== asked))
      // In front of anything typed since, so neither is lost.
      setDraft((d) => (d ? `${asked.text} ${d}` : asked.text))
      setState({ phase: "error", problem: got.error })
    }
  }

  return {
    state,
    lines,
    draft,
    setDraft,
    ask,
    /** Back to an empty page. The next question starts from nothing. */
    clear() {
      current.current?.abort()
      current.current = null
      setLines([])
      setDraft("")
      setState({ phase: "idle" })
    },
  }
}
