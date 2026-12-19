import { BANKS, BASES, CAMPS, LANES, NEXUS, PITS, RIVER, SCUTTLES, TRAILS } from "@/lib/rift-lines"

/*
 * Page background: Summoner's Rift in thin lines, square and centered, with fireflies drifting over it.
 *   - The map (lib/rift-lines.ts): lanes, river and pits, bases, and both junglers' full clears along their real
 *     paths. Each side's camps light up in clear order, the enemy half a beat behind.
 *   - Fireflies.
 * Cheap on purpose: static lines plus CSS animations of transform and opacity only (keyframes in globals.css under
 * "Page background"), which the GPU runs with no JavaScript per frame. Reduced motion stops them.
 */

const CLEAR_SECONDS = 14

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

/** A point on the 1024 map as a position inside the map's square. */
const at = ([x, y]: [number, number]) => ({ left: `${(x / 1024) * 100}%`, top: `${(y / 1024) * 100}%` })

export default function Backdrop() {
  const step = CLEAR_SECONDS / CAMPS[0].length
  const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.25, vectorEffect: "non-scaling-stroke" } as const
  return (
    <div aria-hidden="true" className="backdrop pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="bd-rift bd-line">
        <svg viewBox="0 0 1024 1024" className="absolute inset-0 h-full w-full" strokeLinecap="round" strokeLinejoin="round">
          <g opacity={0.24}>
            {LANES.map((d) => (
              <path key={d} d={d} {...line} />
            ))}
          </g>
          <g opacity={0.2}>
            {RIVER.flatMap((d) => BANKS.map((bank) => <path key={d + bank} d={d} transform={bank} {...line} />))}
            {PITS.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r={34} {...line} />
            ))}
          </g>
          <g opacity={0.16}>
            {BASES.map((d) => (
              <path key={d} d={d} {...line} />
            ))}
            {NEXUS.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r={30} {...line} />
            ))}
          </g>
          <g opacity={0.34}>
            {TRAILS.map((d) => (
              <path key={d} d={d} {...line} strokeDasharray="2 6" />
            ))}
          </g>
        </svg>
        {CAMPS.map((camps, side) =>
          camps.map((p, i) => (
            <span key={`${side}-${i}`} className="bd-camp" style={{ ...at(p), animationDelay: `${i * step + side * (step / 2)}s` }} />
          )),
        )}
        {SCUTTLES.map((p) => (
          <span key={p.join()} className="bd-scuttle" style={at(p)} />
        ))}
      </div>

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
