import routes from "@/data/rift-routes.json"
import { cn } from "@/lib/utils"

/*
 * Page background: one quiet jungle scene in four layers, all on the same map and in the same lime.
 *   1. The map: both junglers' full clears as dashed routes; camps light up in clear order, the enemy half a beat behind.
 *   2. Vision: wards on the river spots of that map, each with its reach and a slow ping.
 *   3. Fireflies drifting over it.
 *   4. Brush: tall grass swaying in the bottom corners, in front; large screens only, where the corners are empty.
 * Cheap on purpose: static shapes plus CSS animations of transform and opacity only (keyframes in globals.css under
 * "Page background"), which the GPU runs with no JavaScript per frame. Reduced motion stops them.
 */

type Point = [number, number]
const camps = routes.camps as unknown as Record<string, Point>
/** Red side is blue side turned half a circle on the 1024 map. */
const flip = ([x, y]: Point): Point => [1024 - x, 1024 - y]
/** Spreads the jungle (about x 100-924, y 150-880 on the 1024 map) across the viewport, as percentages. */
const place = ([x, y]: Point): Point => [6 + ((x - 100) / 824) * 88, 10 + ((y - 150) / 730) * 82]

/** The usual blue-side full clear, top side to bottom, then the bottom scuttle; red side mirrors it. */
const BLUE_ROUTE = (["blue", "gromp", "wolves", "raptors", "red", "krugs", "bot"] as const).map((c) => camps[c])
const ROUTES = [BLUE_ROUTE, BLUE_ROUTE.map(flip)]
const CLEAR_SECONDS = 14

/** River ward spots, both sides: the top and bottom river bushes and the two pixel brushes. */
const WARDS: Point[] = [
  [318, 352],
  [700, 690],
  [445, 455],
  [588, 575],
]

/** A small seeded random, so the server and the browser draw the same fireflies and grass. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

const FLIES = (() => {
  const r = seeded(7)
  return Array.from({ length: 16 }, () => ({
    left: 4 + r() * 92,
    top: 8 + r() * 84,
    path: Array.from({ length: 3 }, () => [Math.round((r() - 0.5) * 220), Math.round((r() - 0.5) * 160)]),
    drift: 26 + r() * 22,
    blink: 3 + r() * 4,
    delay: -r() * 30,
  }))
})()

/** One clump of tall grass: tapered blades leaning a little either way, 260 wide and up to `tall` high. */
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

export default function Backdrop() {
  const step = CLEAR_SECONDS / BLUE_ROUTE.length
  return (
    <div aria-hidden="true" className="backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* 1. The map */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="bd-line absolute inset-0 h-full w-full">
        {ROUTES.map((route, i) => (
          <polyline
            key={i}
            points={route.map((p) => place(p).join(",")).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.25}
            strokeDasharray="3 7"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            opacity={0.3}
          />
        ))}
      </svg>
      {ROUTES.map((route, side) =>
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

      {/* 2. Vision */}
      {WARDS.map((p, i) => {
        const [left, top] = place(p)
        return (
          <span key={i} className="absolute" style={{ left: `${left}%`, top: `${top}%` }}>
            <span className="bd-reach" />
            <span className="bd-ring" style={{ animationDelay: `${2 + i * 2.6}s` }} />
            <span className="bd-ward" />
          </span>
        )
      })}

      {/* 3. Fireflies */}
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

      {/* 4. Brush */}
      {(["left", "right"] as const).map((side) => (
        <div key={side} className={cn("bd-line absolute bottom-0 hidden w-[200px] lg:block xl:w-[240px]", side === "left" ? "left-0" : "right-0 -scale-x-100")}>
          <svg viewBox="0 0 260 160" className="bd-sway block w-full" style={{ animationDuration: "9s" }}>
            <path d={CLUMPS.back} fill="currentColor" opacity={0.12} />
          </svg>
          <svg viewBox="0 0 260 160" className="bd-sway absolute inset-0 block w-full" style={{ animationDuration: "7s", animationDelay: "-2s" }}>
            <path d={CLUMPS.front} fill="currentColor" opacity={0.2} />
          </svg>
        </div>
      ))}
    </div>
  )
}
