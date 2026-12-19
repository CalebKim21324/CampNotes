"use client"

import { useEffect, useState } from "react"

import routes from "@/data/rift-routes.json"
import { cn } from "@/lib/utils"

/*
 * Page background ideas, all cheap: static shapes plus CSS animations of transform and opacity only, which the GPU
 * runs without any JavaScript per frame (keyframes in globals.css, under "Page background"). Reduced motion stops them.
 * While Caleb picks one, a switcher shows on localhost only; the choice is kept in localStorage.
 */

const IDEAS = [
  { id: "clear", label: "Full clear" },
  { id: "vision", label: "Vision" },
  { id: "fireflies", label: "Fireflies" },
  { id: "brush", label: "Brush" },
  { id: "none", label: "None" },
] as const
type Idea = (typeof IDEAS)[number]["id"]
const KEY = "camp-notes-backdrop"

type Point = [number, number]
const camps = routes.camps as unknown as Record<string, Point>
/** Red side is blue side turned half a circle on the 1024 map. */
const flip = ([x, y]: Point): Point => [1024 - x, 1024 - y]
/** Spreads the jungle (about x 100-924, y 150-880 on the 1024 map) across the viewport, as percentages. */
const place = ([x, y]: Point): Point => [6 + ((x - 100) / 824) * 88, 10 + ((y - 150) / 730) * 82]

/** The usual blue-side full clear, top side to bottom, then the bottom scuttle; red side mirrors it. */
const BLUE_ROUTE = (["blue", "gromp", "wolves", "raptors", "red", "krugs", "bot"] as const).map((c) => camps[c])
const RED_ROUTE = BLUE_ROUTE.map(flip)
const CLEAR_SECONDS = 14

/** Each camp on a route lights up in turn; the enemy jungler's route runs half a beat behind. */
function FullClear() {
  const step = CLEAR_SECONDS / BLUE_ROUTE.length
  const line = (route: Point[]) => route.map((p) => place(p).join(",")).join(" ")
  return (
    <>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-brush">
        {[BLUE_ROUTE, RED_ROUTE].map((route, i) => (
          <polyline
            key={i}
            points={line(route)}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.25}
            strokeDasharray="3 7"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="opacity-25 dark:opacity-30"
          />
        ))}
      </svg>
      {[BLUE_ROUTE, RED_ROUTE].map((route, side) =>
        route.map((p, i) => {
          const [left, top] = place(p)
          return (
            <span
              key={`${side}-${i}`}
              className="bd-camp"
              style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${i * step + side * (step / 2)}s` }}
            />
          )
        }),
      )}
    </>
  )
}

/** Ward spots, both sides: river bushes, pixel brushes and the pits. */
const WARDS: Point[] = [
  [318, 352],
  [445, 455],
  [700, 690],
  [588, 575],
  [262, 300],
  [770, 735],
]

function Vision() {
  return (
    <>
      {WARDS.map((p, i) => {
        const [left, top] = place(p)
        return (
          <span key={i} className="absolute" style={{ left: `${left}%`, top: `${top}%` }}>
            <span className="bd-reach" />
            <span className="bd-ring" style={{ animationDelay: `${i * 1.4}s` }} />
            <span className="bd-ward" />
          </span>
        )
      })}
    </>
  )
}

/** A small seeded random, so the server and the browser draw the same fireflies and grass. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

const FLIES = (() => {
  const r = seeded(7)
  return Array.from({ length: 28 }, () => ({
    left: 4 + r() * 92,
    top: 8 + r() * 84,
    path: Array.from({ length: 3 }, () => [Math.round((r() - 0.5) * 220), Math.round((r() - 0.5) * 160)]),
    drift: 26 + r() * 22,
    blink: 3 + r() * 4,
    delay: -r() * 30,
  }))
})()

function Fireflies() {
  return (
    <>
      {FLIES.map((f, i) => (
        <span
          key={i}
          className="bd-fly"
          style={
            {
              left: `${f.left}%`,
              top: `${f.top}%`,
              animationDuration: `${f.drift}s`,
              animationDelay: `${f.delay}s`,
              "--x1": `${f.path[0][0]}px`,
              "--y1": `${f.path[0][1]}px`,
              "--x2": `${f.path[1][0]}px`,
              "--y2": `${f.path[1][1]}px`,
              "--x3": `${f.path[2][0]}px`,
              "--y3": `${f.path[2][1]}px`,
            } as React.CSSProperties
          }
        >
          <span style={{ animationDuration: `${f.blink}s`, animationDelay: `${f.delay / 3}s` }} />
        </span>
      ))}
    </>
  )
}

/** One clump of tall grass: tapered blades leaning a little either way, 260 wide and up to 150 tall. */
function grass(seed: number, count: number, tall: number) {
  const r = seeded(seed)
  return Array.from({ length: count }, () => {
    const x = 10 + r() * 240
    const h = tall * (0.45 + r() * 0.55)
    const lean = (r() - 0.5) * 0.9 * h
    const half = 3 + r() * 3.5
    return `M${x - half},160 Q${x + lean * 0.35 - half * 0.3},${160 - h * 0.6} ${x + lean},${160 - h} Q${x + lean * 0.35 + half * 0.3},${160 - h * 0.6} ${x + half},160Z`
  }).join("")
}
const CLUMPS = { back: grass(3, 26, 150), front: grass(11, 22, 105) }

function Brush() {
  return (
    <>
      {(["left", "right"] as const).map((side) => (
        <div key={side} className={cn("absolute bottom-0 w-[260px] sm:w-[340px]", side === "left" ? "left-0" : "right-0 -scale-x-100")}>
          <svg viewBox="0 0 260 160" className="bd-sway block w-full text-brush" style={{ animationDuration: "9s" }}>
            <path d={CLUMPS.back} fill="currentColor" className="opacity-[0.10] dark:opacity-[0.14]" />
          </svg>
          <svg viewBox="0 0 260 160" className="bd-sway absolute inset-0 block w-full text-brush" style={{ animationDuration: "7s", animationDelay: "-2s" }}>
            <path d={CLUMPS.front} fill="currentColor" className="opacity-[0.16] dark:opacity-[0.22]" />
          </svg>
        </div>
      ))}
    </>
  )
}

export default function Backdrop() {
  const [idea, setIdea] = useState<Idea>("clear")
  const [local, setLocal] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem(KEY) as Idea | null
    if (saved && IDEAS.some((i) => i.id === saved)) setIdea(saved)
    setLocal(["localhost", "127.0.0.1"].includes(location.hostname))
  }, [])

  const choose = (id: Idea) => {
    setIdea(id)
    localStorage.setItem(KEY, id)
  }

  return (
    <>
      <div aria-hidden="true" className="backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        {idea === "clear" && <FullClear />}
        {idea === "vision" && <Vision />}
        {idea === "fireflies" && <Fireflies />}
        {idea === "brush" && <Brush />}
      </div>
      {local && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-1 rounded-lg border bg-paper/90 p-1 text-xs backdrop-blur">
          <span className="px-2 text-gray-500">Background</span>
          {IDEAS.map((i) => (
            <button
              key={i.id}
              type="button"
              onClick={() => choose(i.id)}
              className={cn("rounded-[5px] px-2.5 py-1.5 font-medium", idea === i.id ? "bg-gray-900 text-paper" : "text-gray-700 hover:bg-gray-100")}
            >
              {i.label}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
