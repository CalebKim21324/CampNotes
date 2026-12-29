import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import Logo from "@/components/logo"
import Portrait from "@/components/portrait"
import { championBySlug } from "@/lib/champions"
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

const chip = "inline-flex h-9 max-w-full items-center gap-2 rounded-lg border pr-2.5 text-sm text-gray-600"

/** Where an answer came from. Pages open in a new tab, since leaving this one would end the conversation. */
function Sources({ turn }: { turn: Line[] }) {
  const sources = sourcesOf(turn)
  if (!sources.length) return null
  return (
    <ul aria-label="Where this came from" className="mt-4 flex flex-wrap gap-2">
      {sources.map(({ href, label }) => {
        const champion = championBySlug(href?.match(/^\/(?:champions|guides)\/([^#/]+)/)?.[1] ?? "")
        return (
          <li key={href ?? label} className="min-w-0">
            {href ? (
              <Link href={href} target="_blank" prefetch={false} className={`press group ${chip} pl-1.5 hover:bg-gray-100 hover:text-gray-900`}>
                {champion ? (
                  <Portrait id={champion.id} size={24} />
                ) : (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-brush/15">
                    <Logo className="h-4 w-4 text-gray-900" />
                  </span>
                )}
                <span className="truncate">{label}</span>
                <ArrowUpRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                <span className="sr-only">(opens in a new tab)</span>
              </Link>
            ) : (
              <span className={`${chip} pl-2.5`}>{label}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** The site's mark, in the margin beside what it says where there is one. */
const Mark = ({ className }: { className?: string }) => (
  <Logo className={`h-5 w-5 shrink-0 text-gray-900 lg:absolute lg:-left-9 lg:top-1 ${className ?? ""}`} />
)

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
  let note = ""
  return (
    <div role="log" aria-label="Conversation" aria-live={announce ? "polite" : "off"} className="space-y-8">
      {turns(lines).map((turn, i) => {
        if (turn[0].who === "note") {
          // Said once, unless it's different this time. A line on its own is enough to show where a conversation starts.
          const same = turn[0].text === note
          note = turn[0].text
          return same ? (
            <hr key={i} />
          ) : (
            <p key={i} className="border-t pt-3 text-[13px] text-gray-500">
              {note}
            </p>
          )
        }
        if (turn[0].who === "you") {
          return (
            <div key={i} className="turn-in ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-gray-100 px-4 py-2.5 text-gray-900">
              <span className="sr-only">You: </span>
              {turn.map((line, j) => (
                <p key={j} className="whitespace-pre-line break-words leading-relaxed [&+p]:mt-2">
                  {line.text}
                </p>
              ))}
            </div>
          )
        }
        return (
          <div key={i} className="turn-in relative">
            <Mark className="max-lg:hidden" />
            <span className="sr-only">Camp Notes: </span>
            {turn.map((line, j) => (
              <p key={j} className="break-words leading-[1.7] text-gray-900 [&+p]:mt-3">
                {line.text}
              </p>
            ))}
            <Sources turn={turn} />
          </div>
        )
      })}
      {waiting && (
        <p aria-hidden className="turn-in relative flex items-center gap-2.5 leading-[1.7] text-gray-500">
          <Mark className="motion-safe:animate-pulse" />
          Looking it up
        </p>
      )}
    </div>
  )
}
