"use client"

import { useEffect, useState } from "react"

import { cn } from "@/lib/utils"

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
]
/** Scheduled data older than this (the solo queue's longest normal gap is about 4 hours) stops looking live. */
const STALE_MS = 5 * 3_600_000

/** "3 hours ago" from milliseconds elapsed. */
function ago(ms: number) {
  for (const [unit, size] of STEPS) if (ms >= size) return rtf.format(-Math.floor(ms / size), unit)
  return "just now"
}

/** "Dec 18, 1:12 AM ET". */
const exactTime = (d: Date) =>
  `${d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })} ET`

/**
 * When a data set was last refreshed. `at` is a full ISO time, or a bare date for data stamped by day.
 * The page is built ahead of time, so the "3 hours ago" part is worked out in the browser. It's always one line:
 * a live dot and how often the data refreshes follow the time where there's room, and not once the data is late.
 * The dot comes after the time so the text lines up with what's above and below it.
 */
export default function Updated({
  at,
  label = "Updated",
  every,
  className,
}: {
  at: string
  label?: string
  /** How often the data refreshes, like "few hours", for data updated on a schedule. */
  every?: string
  className?: string
}) {
  const exact = at.length > 10
  const time = new Date(exact ? at : `${at}T12:00:00Z`)
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    if (!exact) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [exact])

  const day = time.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: exact ? "America/New_York" : "UTC" })
  const live = Boolean(every) && exact && (now === null || now - time.getTime() < STALE_MS)

  return (
    <p className={cn("flex h-5 flex-wrap items-center gap-x-2 overflow-y-clip text-sm", className)}>
      <span className="font-medium text-gray-900">
        {label}{" "}
        <time dateTime={at} title={exact ? exactTime(time) : undefined}>
          {exact ? (now === null ? exactTime(time) : ago(now - time.getTime())) : day}
        </time>
      </span>
      {live && (
        <>
          <span className="relative flex size-2 shrink-0" aria-hidden>
            <span className="absolute inset-0 rounded-full bg-brush opacity-60 motion-safe:animate-ping" />
            <span className="relative size-2 rounded-full bg-brush" />
          </span>
          <span className="text-gray-500">Refreshed every {every}</span>
        </>
      )}
    </p>
  )
}
