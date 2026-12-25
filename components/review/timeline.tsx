"use client"

import { useRef } from "react"

import { clock, plain } from "@/components/review/format"
import { TONES } from "@/components/review/tone"
import type { Moment } from "@/components/review/types"
import { cn } from "@/lib/utils"

/** Share of the game apart under which two pins on the same side would touch, so the second stands taller. */
const CROWDED = 0.024
/** Pin heights in pixels, for up to three in a crowd. */
const HEIGHTS = [16, 32, 48]

export interface Pin extends Moment {
  /** Its place in the review, which is also its key everywhere. */
  index: number
}

/** Good plays and notes stand above the line, everything to work on hangs below it. */
const above = (m: Moment) => m.tone === "good" || m.tone === "note"

/** How tall each pin is, so ones close together don't cover each other. */
function heights(pins: Pin[], duration: number) {
  const taken: Record<"up" | "down", number[]> = { up: [], down: [] }
  return pins.map((p) => {
    const row = taken[above(p) ? "up" : "down"]
    const free = HEIGHTS.findIndex((_, level) => row[level] === undefined || (p.t - row[level]) / duration > CROWDED)
    const level = free === -1 ? HEIGHTS.length - 1 : free
    row[level] = p.t
    return HEIGHTS[level]
  })
}

/**
 * The whole game on one line, with every moment pinned where it happened. With a recording it's also the player's
 * scrubber, in game time rather than video time.
 */
export default function Timeline({
  pins,
  shown,
  current,
  duration,
  at,
  onPick,
  onPeek,
  onSeek,
}: {
  pins: Pin[]
  /** Whether the filter lets this one through. The others stay, faded, so the shape of the game doesn't jump. */
  shown: (pin: Pin) => boolean
  current: number | null
  duration: number
  /** Where the recording is, in game time. Null without one. */
  at: number | null
  onPick: (pin: Pin) => void
  /** The pin under the pointer or focus, to name it. */
  onPeek: (pin: Pin | null) => void
  onSeek: (t: number) => void
}) {
  const list = useRef<HTMLOListElement>(null)
  const left = (t: number) => `${(Math.min(Math.max(t, 0), duration) / duration) * 100}%`
  const tall = heights(pins, duration)
  const room = (up: boolean) => Math.max(HEIGHTS[0], ...tall.filter((_, i) => above(pins[i]) === up)) + 6
  // One tab stop for all the pins; arrow keys move between them.
  const active = pins.filter(shown)
  const stop = active.some((p) => p.index === current) ? current : active[0]?.index
  const minutes = Array.from({ length: Math.floor(duration / 300) }, (_, i) => (i + 1) * 300).filter((t) => duration - t > 60)

  const move = (e: React.KeyboardEvent, from: Pin) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    // The player's own arrow keys skip through the video.
    e.preventDefault()
    e.stopPropagation()
    const next = active[active.indexOf(from) + step]
    if (next) list.current?.querySelector<HTMLButtonElement>(`[data-pin="${next.index}"]`)?.focus()
  }

  return (
    <div className="px-2">
      <div className="relative" style={{ paddingTop: room(true), paddingBottom: room(false) }}>
        <div className="relative h-4">
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-sm bg-gray-200" />
          {minutes.map((t) => (
            <span key={t} aria-hidden className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-gray-300" style={{ left: left(t) }} />
          ))}
          {at !== null && (
            <>
              <span aria-hidden className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-sm bg-gray-500" style={{ width: left(at) }} />
              <input
                type="range"
                min={0}
                max={Math.round(duration)}
                value={Math.round(Math.min(Math.max(at, 0), duration))}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Game clock"
                aria-valuetext={clock(at)}
                // The thumb is 6px wide and stops at the ends by its edge, so 3px more on each side lines its middle up with the pins.
                className={cn(
                  "absolute -inset-x-[3px] inset-y-0 z-10 h-full w-[calc(100%+6px)] cursor-pointer appearance-none bg-transparent",
                  "[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-1.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-[2px] [&::-webkit-slider-thumb]:bg-gray-900",
                  "[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-1.5 [&::-moz-range-thumb]:rounded-[2px] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-gray-900",
                )}
              />
            </>
          )}
        </div>
        <ol ref={list} aria-label="Moments on the game clock" onPointerLeave={() => onPeek(null)}>
          {pins.map((p, i) => {
            const tone = TONES[p.tone]
            const up = above(p)
            const on = shown(p)
            return (
              <li key={p.index}>
                <button
                  type="button"
                  data-pin={p.index}
                  disabled={!on}
                  tabIndex={p.index === stop ? 0 : -1}
                  aria-label={`${clock(p.t)}, ${tone.label}: ${plain(p.title)}`}
                  aria-current={p.index === current ? "true" : undefined}
                  onClick={() => onPick(p)}
                  onKeyDown={(e) => move(e, p)}
                  onPointerEnter={() => onPeek(p)}
                  onFocus={() => onPeek(p)}
                  onBlur={() => onPeek(null)}
                  className={cn(
                    "group absolute flex w-4 -translate-x-1/2 justify-center transition-opacity focus-visible:outline-offset-1 disabled:opacity-15",
                    up ? "items-start" : "items-end",
                  )}
                  style={{
                    left: left(p.t),
                    height: tall[i],
                    // Measured from the line itself, half way down its 16px row.
                    ...(up ? { bottom: room(false) + 11 } : { top: room(true) + 11 }),
                  }}
                >
                  <span aria-hidden className={cn("absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 opacity-50", tone.fill)} />
                  <span
                    aria-hidden
                    className={cn(
                      "relative h-3 w-3 rounded-[3px] transition-transform group-hover:scale-125 motion-reduce:transition-none",
                      tone.fill,
                      p.index === current && "scale-125 outline outline-2 outline-offset-2 outline-gray-900",
                    )}
                  />
                </button>
              </li>
            )
          })}
        </ol>
      </div>
      <div aria-hidden className="relative mt-1 h-4 text-xs tabular-nums text-gray-500">
        <span className="absolute left-0">0:00</span>
        {/* Phones have room for every ten minutes, and neither has room right beside the end. */}
        {minutes.map((t) => (
          <span
            key={t}
            className={cn(
              "absolute -translate-x-1/2",
              (duration - t) / duration < 0.07 && "hidden",
              (t % 600 !== 0 || (duration - t) / duration < 0.16) && "max-sm:hidden",
            )}
            style={{ left: left(t) }}
          >
            {clock(t)}
          </span>
        ))}
        <span className="absolute right-0">{clock(duration)}</span>
      </div>
    </div>
  )
}
