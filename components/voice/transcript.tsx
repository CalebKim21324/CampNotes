import { useEffect, useLayoutEffect, useRef } from "react"

import { cn } from "@/lib/utils"

export interface Line {
  who: "you" | "agent" | "note"
  text: string
  typed?: boolean
  /** The agent's own IDs for what it said, to find the line again when it corrects it. */
  event?: number
  response?: string
}

/** Speech recognition writes "..." when nobody spoke. */
const hasWords = (text: string) => /[\p{L}\p{N}]/u.test(text)

export const addLine = (lines: Line[], line: Line) => (hasWords(line.text) ? [...lines, line] : lines)

/** Adds what was heard, unless it's a typed question, still waiting for its answer, that the server repeats back. */
export function addHeardLine(lines: Line[], text: string): Line[] {
  const unanswered = lines.slice(lines.findLastIndex((l) => l.who === "agent") + 1)
  return unanswered.some((l) => l.typed && l.text === text.trim()) ? lines : addLine(lines, { who: "you", text })
}

/** Adds what the agent said. The same response can be sent again as it grows, and then it replaces what's there. */
export function addAgentLine(lines: Line[], line: Omit<Line, "who">): Line[] {
  const last = lines.at(-1)
  const again =
    last?.who === "agent" &&
    ((line.response !== undefined && line.response === last.response) || (line.event === last.event && line.text.startsWith(last.text)))
  return addLine(again ? lines.slice(0, -1) : lines, { who: "agent", ...line })
}

/** Cuts a line down to what was heard, after the visitor talked over it. */
export function correctLine(lines: Line[], original: string, corrected: string, event: number): Line[] {
  const exact = lines.findLastIndex((l) => l.who === "agent" && l.text === original)
  const at = exact < 0 ? lines.findLastIndex((l) => l.who === "agent" && l.event === event) : exact
  // Cut off before a word of it was heard, the line goes.
  if (!hasWords(corrected)) return lines.filter((_, i) => i !== at)
  return lines.map((l, i) => (i === at ? { ...l, text: `${corrected.trim().replace(/[.…]+$/, "")}…` } : l))
}

/** Lines one after another from the same speaker read as one turn. */
function turns(lines: Line[]) {
  const out: Line[][] = []
  for (const line of lines) {
    const turn = out.at(-1)
    if (turn?.[0].who === line.who) turn.push(line)
    else out.push([line])
  }
  return out
}

/** Whether the end of the newest line is on screen, give or take a line, and clear of the navbar. */
function newestInView(box: HTMLElement) {
  const end = box.lastElementChild?.getBoundingClientRect().bottom ?? 0
  return end > 96 && end < Math.min(window.innerHeight, box.getBoundingClientRect().bottom) + 40
}

/** Both sides of the conversation, newest at the bottom. */
export default function Transcript({
  lines,
  waiting,
  announce,
}: {
  lines: Line[]
  /** The agent has a question it hasn't answered yet. */
  waiting: boolean
  /** Read new lines to screen readers. Off while the agent speaks its answers, or they'd be heard twice. */
  announce: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const follows = useRef(true)

  // Scrolling away from the newest line, in here or on the page, stops following it. Scrolling back starts again.
  useEffect(() => {
    const onScroll = () => {
      if (box.current) follows.current = newestInView(box.current)
    }
    window.addEventListener("scroll", onScroll, { capture: true, passive: true })
    return () => window.removeEventListener("scroll", onScroll, { capture: true })
  }, [])

  // Keeps the newest line on screen. Typing a question always brings it back, and nothing else moves the page up.
  useLayoutEffect(() => {
    const el = box.current
    const newest = el?.lastElementChild
    const typed = lines.at(-1)?.typed
    if (!newest || !(follows.current || typed)) return
    el.scrollTop = el.scrollHeight
    if (typed || newest.getBoundingClientRect().bottom > window.innerHeight) {
      // Instant, so there's no motion to reduce, and an answer that comes mid-scroll can't be taken for scrolling away.
      newest.scrollIntoView({ block: "nearest", behavior: "instant" })
    }
  }, [lines, waiting])

  return (
    <div
      ref={box}
      role="log"
      aria-label="Transcript"
      aria-live={announce ? "polite" : "off"}
      tabIndex={0}
      className="max-h-96 space-y-5 overflow-y-auto overscroll-contain border-t px-5 py-6 [scrollbar-width:thin] sm:px-8 [&>*]:scroll-my-6"
    >
      {turns(lines).map((turn, i) =>
        turn[0].who === "note" ? (
          <p key={i} className="border-t pt-5 text-sm text-gray-500">
            {turn[0].text}
          </p>
        ) : (
          <div key={i}>
            <p className={cn("text-sm font-medium", turn[0].who === "agent" ? "text-brushink" : "text-gray-500")}>
              {turn[0].who === "agent" ? "Camp Notes" : "You"}
            </p>
            {turn.map((line, j) => (
              <p key={j} className="mt-1 break-words leading-relaxed text-gray-900">
                {line.text}
              </p>
            ))}
          </div>
        ),
      )}
      {waiting && (
        <p aria-hidden className="text-sm text-gray-500 motion-safe:animate-pulse">
          Looking it up
        </p>
      )}
    </div>
  )
}
