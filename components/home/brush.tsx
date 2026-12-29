import css from "@/components/home/brush.module.css"
import { cn } from "@/lib/utils"

/*
 * The brush at the bottom of the homepage's scene, as if you're looking out of it. Two rows of blades, each leaning its own
 * way; a row sways as one piece, which is cheap to draw.
 */

const WIDTH = 2400

/** The same "random" numbers every time, so the server and the browser draw the same brush. */
function numbers(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return s / 2147483647
  }
}

function blades(seed: number, count: number, low: number, high: number) {
  const next = numbers(seed)
  const n = (v: number) => v.toFixed(1)
  let d = ""
  for (let i = 0; i < count; i++) {
    const x = (i + next()) * (WIDTH / count)
    // Blades grow in clumps, with gaps between them.
    const clump = 0.5 + 0.5 * Math.sin(x / 74 + seed) * Math.sin(x / 191 + seed * 2)
    const h = low + (high - low) * clump * (0.55 + 0.45 * next())
    const w = 7 + h * 0.1 + next() * 5
    const lean = (next() - 0.5) * h * 0.95
    const top = 140 - h
    d += `M${n(x - w / 2)} 141Q${n(x - w * 0.45 + lean * 0.12)} ${n(140 - h * 0.55)} ${n(x + lean)} ${n(top)}Q${n(x + w * 0.75 + lean * 0.3)} ${n(140 - h * 0.5)} ${n(x + w / 2)} 141Z`
  }
  return d
}

const BACK = blades(7, 150, 26, 128)
const FRONT = blades(23, 170, 14, 84)

function Row({ d, className }: { d: string; className: string }) {
  return (
    <svg viewBox={`0 0 ${WIDTH} 140`} preserveAspectRatio="xMidYMax slice" aria-hidden className={cn("absolute inset-x-[-2%] bottom-0 h-full w-[104%]", className)}>
      <path d={d} />
    </svg>
  )
}

/** The front row has the color of what comes after it, so a dark part of the page ends in grass instead of a straight line. */
export default function Brush({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 -bottom-px h-[92px] overflow-x-clip sm:h-[140px]", className)}>
      <Row d={BACK} className={cn(css.back, "fill-[#0b1710]")} />
      <Row d={FRONT} className={cn(css.front, "fill-paper")} />
      {/* The blades' feet: covers the hairline a swaying row can leave at the edge. */}
      <span className="absolute inset-x-0 bottom-0 h-[3px] bg-paper" />
    </div>
  )
}
