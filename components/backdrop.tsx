import routes from "@/data/rift-routes.json"

/*
 * Page background: one quiet jungle scene in four layers, all on the same map, in the same green and the same thin lines.
 *   1. The map: both junglers' full clears as dashed routes; camps light up in clear order, the enemy half a beat behind.
 *   2. Vision: wards on the river spots of that map, each with its reach and a slow ping, in front of a bush (wards sit
 *      in bushes in game). The bush is drawn like the jungle role mark in the logo: solid blades that arch to sharp tips.
 *   3. Fireflies drifting over it.
 * Cheap on purpose: static shapes plus CSS animations of transform and opacity only (keyframes in globals.css under
 * "Page background"), which the GPU runs with no JavaScript per frame. Reduced motion stops them.
 */

export type Point = [number, number]
const camps = routes.camps as unknown as Record<string, Point>
/** Red side is blue side turned half a circle on the 1024 map. */
export const flip = ([x, y]: Point): Point => [1024 - x, 1024 - y]
/** Spreads the jungle (about x 100-924, y 150-880 on the 1024 map) across the viewport, as percentages. */
const place = ([x, y]: Point): Point => [6 + ((x - 100) / 824) * 88, 10 + ((y - 150) / 730) * 82]

/** The usual blue-side full clear, top side to bottom, then the bottom scuttle; red side mirrors it. */
export const BLUE_ROUTE = (["blue", "gromp", "wolves", "raptors", "red", "krugs", "bot"] as const).map((c) => camps[c])
const ROUTES = [BLUE_ROUTE, BLUE_ROUTE.map(flip)]
const CLEAR_SECONDS = 14

/** River ward spots, both sides: the top and bottom river bushes and the two pixel brushes. */
export const WARDS: Point[] = [
  [318, 352],
  [700, 690],
  [445, 455],
  [588, 575],
]

/** A small seeded random, so the server and the browser draw the same fireflies. */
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

/**
 * One blade, on a 72 x 40 bush: from a base `w` wide either side of `bx`, along an arch that rises and then bends to a
 * sharp tip at (tx, ty). Both edges follow the arch, so the blade tapers like a crescent.
 */
function blade(bx: number, w: number, tx: number, ty: number) {
  const cx = bx + (tx - bx) * 0.12
  const cy = 40 - (40 - ty) * 0.72
  const f = (n: number) => n.toFixed(1)
  return `M${f(bx - w)},40 Q${f(cx - w * 0.7)},${f(cy)} ${f(tx)},${f(ty)} Q${f(cx + w * 0.7)},${f(cy)} ${f(bx + w)},40Z`
}
/** A back row, lighter, and a front row fanning out from the middle. */
export const BUSH = {
  back: [blade(18, 2.6, 3, 20), blade(27, 2.8, 20, 6), blade(45, 2.8, 53, 7), blade(54, 2.6, 70, 21)].join(""),
  front: [blade(23, 3, 9, 13), blade(31, 3.2, 29, 1), blade(36, 3, 41, 4), blade(42, 3.2, 50, 2), blade(49, 3, 64, 15)].join(""),
}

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
            <svg viewBox="0 0 72 40" className="bd-line bd-bush" style={{ animationDelay: `${-i * 1.7}s` }}>
              {/* Every other bush is mirrored, so they don't look stamped. */}
              <g transform={i % 2 ? "translate(72 0) scale(-1 1)" : undefined} fill="currentColor">
                <path d={BUSH.back} opacity={0.5} />
                <path d={BUSH.front} />
              </g>
            </svg>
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

    </div>
  )
}
