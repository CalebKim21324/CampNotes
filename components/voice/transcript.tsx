import { useEffect, useLayoutEffect, useRef } from "react"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"
import type { Source } from "@/lib/voice/types"

export interface Line {
  who: "you" | "agent" | "note"
  text: string
  typed?: boolean
  /** The agent's own IDs for what it said, to find the line again when it corrects it. */
  event?: number
  response?: string
  /** The pages it came from. */
  sources?: Source[]
}

/** Speech recognition writes "..." when nobody spoke. */
export const hasWords = (text: string) => /[\p{L}\p{N}]/u.test(text)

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
  if (!again) return addLine(lines, { who: "agent", ...line })
  return addLine(lines.slice(0, -1), { who: "agent", ...line, sources: [...(last.sources ?? []), ...(line.sources ?? [])] })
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

const MAX_SOURCES = 4

/**
 * What an answer came from, without repeats: a page for each champion or list, then more pages up to MAX_SOURCES. What has
 * no page comes last, and isn't counted.
 */
function sourcesOf(turn: Line[]) {
  const all = [...new Map(turn.flatMap((line) => line.sources ?? []).map((source) => [source.href ?? source.label, source])).values()]
  const pages = all.filter((source) => source.href)
  // "/champions/viego" and "/guides/viego#builds" are both about viego.
  const about = ({ href }: Source) => href?.split("#")[0].split("/")[2]
  const first = pages.filter((page, i) => pages.findIndex((other) => about(other) === about(page)) === i)
  const more = pages.filter((page) => !first.includes(page)).slice(0, Math.max(0, MAX_SOURCES - first.length))
  return [...pages.filter((page) => first.includes(page) || more.includes(page)), ...all.filter((source) => !source.href)]
}

/** Where an answer came from. Pages open in a new tab, since leaving this one would end the conversation. */
function Sources({ turn }: { turn: Line[] }) {
  const sources = sourcesOf(turn)
  if (!sources.length) return null
  return (
    <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-gray-500">
      From
      {sources.map(({ href, label }) =>
        href ? (
          <Link key={href} href={href} target="_blank" prefetch={false} className="underline underline-offset-2 hover:text-gray-900">
            {label}
            <ArrowUpRight aria-hidden className="mb-0.5 ml-0.5 inline h-3.5 w-3.5" />
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>
        ) : (
          <span key={label}>{label}</span>
        ),
      )}
    </p>
  )
}

/** Where the top of something lands when the page scrolls it into view (scroll-padding-top in globals.css). */
const TOP = 96

/** On a short screen the card can be taller than the room there is, and then it's the end of it that counts. */
const fits = (card: HTMLElement) => card.offsetHeight <= window.innerHeight - TOP

/** Whether all of the card is on screen, give or take a line. */
function inView(card: HTMLElement) {
  const { top, bottom } = card.getBoundingClientRect()
  return bottom < window.innerHeight + 40 && (fits(card) ? top > TOP - 40 : bottom > TOP)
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
  /** Whether new lines scroll the transcript, and whether they also scroll the page. */
  const follows = useRef({ box: true, page: true })
  let note = ""

  // Scrolling away from the newest line stops following it, and scrolling back starts again. The page and the transcript
  // are told apart, so a transcript that's off screen still keeps up.
  useEffect(() => {
    const onScroll = () => {
      const card = box.current?.parentElement
      if (card) follows.current.page = inView(card)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Keeps the newest line on screen, and the text field under it. Typing a question or starting a new conversation always
  // brings them back.
  useLayoutEffect(() => {
    const el = box.current
    const last = lines.at(-1)
    if (!el) return
    if (last?.typed || last?.who === "note") follows.current = { box: true, page: true }
    if (!follows.current.box) return
    el.scrollTop = el.scrollHeight
    // Instant, so there's no motion to reduce, and an answer that comes mid-scroll can't be taken for scrolling away.
    const card = el.parentElement
    if (!card || !follows.current.page) return
    card.scrollIntoView({ block: fits(card) ? "nearest" : "end", behavior: "instant" })
  }, [lines, waiting])

  return (
    <div
      ref={box}
      role="log"
      aria-label="Transcript"
      aria-live={announce ? "polite" : "off"}
      tabIndex={0}
      onScroll={({ currentTarget: el }) => {
        follows.current.box = el.scrollHeight - el.scrollTop - el.clientHeight < 40
      }}
      className="space-y-5 overflow-y-auto overscroll-contain rounded-t-xl border-b px-5 py-6 [scrollbar-width:thin] sm:px-8"
    >
      {turns(lines).map((turn, i) => {
        if (turn[0].who === "note") {
          // Said once, unless it's different this time. A line on its own is enough to show where a conversation starts.
          const same = turn[0].text === note
          note = turn[0].text
          return same ? (
            <hr key={i} />
          ) : (
            <p key={i} className="border-t pt-5 text-sm text-gray-500">
              {note}
            </p>
          )
        }
        return (
          <div key={i}>
            <p className={cn("text-sm font-medium", turn[0].who === "agent" ? "text-brushink" : "text-gray-500")}>
              {turn[0].who === "agent" ? "Camp Notes" : "You"}
            </p>
            {turn.map((line, j) => (
              <p key={j} className="mt-1 break-words leading-relaxed text-gray-900">
                {line.text}
              </p>
            ))}
            <Sources turn={turn} />
          </div>
        )
      })}
      {waiting && (
        <p aria-hidden className="text-sm text-gray-500 motion-safe:animate-pulse">
          Looking it up
        </p>
      )}
    </div>
  )
}
