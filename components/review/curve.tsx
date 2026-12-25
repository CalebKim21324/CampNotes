"use client"

import { useState } from "react"

import type { CurvePoint } from "@/components/review/types"
import { cn } from "@/lib/utils"

type Line = "cs" | "typical" | "foe"

/** Rounds the top of the chart up to a number that splits into even steps. */
function scale(max: number) {
  const step = [10, 20, 25, 50, 100].find((s) => max / s <= 5) ?? 100
  const top = Math.max(step, Math.ceil(max / step) * step)
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) }
}

/** A short piece of a line, as the key beside its name. */
function Swatch({ line }: { line: Line }) {
  return (
    <svg aria-hidden viewBox="0 0 24 8" className="h-2 w-6 shrink-0">
      <path d="M1 4H23" fill="none" className={STROKES[line].className} strokeWidth={STROKES[line].width} strokeDasharray={STROKES[line].dash} />
    </svg>
  )
}

// Green is yours alone. The others are told apart by weight and dashes, not by more colors.
const STROKES: Record<Line, { className: string; width: number; dash?: string }> = {
  typical: { className: "stroke-gray-500", width: 1.5, dash: "6 4" },
  foe: { className: "stroke-gray-900", width: 1.5 },
  cs: { className: "stroke-brush", width: 3 },
}
const ORDER: Line[] = ["typical", "foe", "cs"]

/** CS through the game for you, a typical Challenger and their jungler. The key above it reads out any minute. */
export default function Curve({ curve, you, foe }: { curve: CurvePoint[]; you: string; foe: string }) {
  const points = [...curve].sort((a, b) => a.m - b.m)
  const [at, setAt] = useState<number | null>(null)
  const last = points.length - 1
  const i = at ?? last
  const p = points[i]
  const from = points[0].m
  const span = points[last].m - from || 1
  const { top, ticks } = scale(Math.max(...points.flatMap((q) => [q.cs, q.typical ?? 0, q.foe ?? 0])))
  const x = (m: number) => ((m - from) / span) * 100
  const y = (cs: number) => 100 - (cs / top) * 100

  const path = (line: Line) => {
    let pen = "M"
    return points
      .map((q) => {
        const v = q[line]
        // A gap in the numbers is a gap in the line.
        if (v === null || v === undefined) {
          pen = "M"
          return ""
        }
        const d = `${pen}${x(q.m).toFixed(2)} ${y(v).toFixed(2)}`
        pen = "L"
        return d
      })
      .join("")
  }

  const rows = [
    { line: "cs" as const, name: `You (${you})`, cs: p.cs, level: p.level, gold: p.gold },
    { line: "typical" as const, name: "Typical Challenger", cs: p.typical, level: null, gold: p.typicalGold },
    { line: "foe" as const, name: `Their jungler (${foe})`, cs: p.foe, level: p.foeLevel, gold: p.foeGold },
  ].filter((r) => points.some((q) => q[r.line] !== null && q[r.line] !== undefined))

  const minutes = points.map((q) => q.m).filter((m) => m % 5 === 0)
  const nearest = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const m = from + ((e.clientX - box.left) / box.width) * span
    setAt(points.reduce((best, q, k) => (Math.abs(q.m - m) < Math.abs(points[best].m - m) ? k : best), 0))
  }
  const num = (v: number | null | undefined) => (v === null || v === undefined ? "–" : Math.round(v).toLocaleString("en-US"))

  return (
    <figure>
      <div aria-live="polite" className="flex flex-wrap items-start gap-x-8 gap-y-4">
        <p className="w-20 leading-tight">
          <span className="block text-sm text-gray-500">Minute</span>
          <span className="block font-display text-xl font-semibold tracking-tight text-gray-900">{p.m}</span>
        </p>
        {rows.map((r) => (
          <p key={r.line} className="leading-tight">
            <span className="flex items-center gap-2 text-sm text-gray-600">
              <Swatch line={r.line} />
              {r.name}
            </span>
            <span className="mt-0.5 block">
              <span className="font-display text-xl font-semibold tracking-tight text-gray-900">{num(r.cs)}</span>
              <span className="text-sm text-gray-500">
                {" "}
                CS
                {r.level !== null && r.level !== undefined && `, level ${r.level}`}
                {r.gold !== null && r.gold !== undefined && `, ${num(r.gold)} gold`}
              </span>
            </span>
          </p>
        ))}
      </div>

      <div className="mt-6 pb-6 pl-9 pr-2">
        <div
          tabIndex={0}
          role="group"
          aria-label={`CS by minute. You ended on ${num(points[last].cs)}, a typical Challenger on ${num(points[last].typical)}, their jungler on ${num(points[last].foe)}. Left and right arrows read out each minute.`}
          className="relative h-56 touch-pan-y sm:h-72"
          onPointerMove={nearest}
          onPointerDown={nearest}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
            if (!step) return
            e.preventDefault()
            setAt(Math.min(last, Math.max(0, i + step)))
          }}
        >
          {ticks.map((t) => (
            <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-gray-200" style={{ top: `${y(t)}%` }}>
              <span className="absolute right-full top-0 -translate-y-1/2 pr-2.5 text-xs tabular-nums text-gray-500">{t}</span>
            </span>
          ))}
          {minutes.map((m) => (
            <span key={m} aria-hidden className="absolute top-full mt-2 -translate-x-1/2 text-xs tabular-nums text-gray-500" style={{ left: `${x(m)}%` }}>
              {m}
            </span>
          ))}
          {/* Stretched to the box, with strokes kept at their own width, so the text around it never scales. */}
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            {ORDER.map((line) => (
              <path
                key={line}
                d={path(line)}
                fill="none"
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeLinecap={STROKES[line].dash ? "butt" : "round"}
                className={STROKES[line].className}
                strokeWidth={STROKES[line].width}
                strokeDasharray={STROKES[line].dash}
              />
            ))}
          </svg>
          <span aria-hidden className={cn("pointer-events-none absolute inset-y-0 w-px bg-gray-400", at === null && "opacity-0")} style={{ left: `${x(p.m)}%` }} />
          <span
            aria-hidden
            className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] bg-brush outline outline-2 outline-paper"
            style={{ left: `${x(p.m)}%`, top: `${y(p.cs)}%` }}
          />
        </div>
      </div>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-gray-600 hover:text-gray-900">Every minute as a table</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-right tabular-nums text-gray-700 [&_td]:py-1.5 [&_th]:py-1.5 [&_th]:font-medium">
            <thead className="border-b text-gray-900">
              <tr>
                <th className="text-left">Minute</th>
                <th>Your CS</th>
                <th>Typical CS</th>
                <th>Their CS</th>
                <th>Levels</th>
                <th>Your gold</th>
                <th>Typical gold</th>
                <th>Their gold</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {points.map((q) => (
                <tr key={q.m}>
                  <th scope="row" className="text-left">
                    {q.m}
                  </th>
                  <td>{num(q.cs)}</td>
                  <td>{num(q.typical)}</td>
                  <td>{num(q.foe)}</td>
                  <td>
                    {num(q.level)} to {num(q.foeLevel)}
                  </td>
                  <td>{num(q.gold)}</td>
                  <td>{num(q.typicalGold)}</td>
                  <td>{num(q.foeGold)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}
