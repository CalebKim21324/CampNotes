import css from "@/components/title/claw.module.css"
import { Frame, glyphs, vars } from "@/components/title/wordmark"

const { box, letters } = glyphs.claw

/** One claw mark: thin at both ends, widest a little past the middle, bent like a swipe. */
const mark = (x: number, y: number, long: number, wide: number) => {
  const [x2, y2] = [x - long * 0.5, y + long * 0.87]
  const [mx, my] = [x - long * 0.19, y + long * 0.47]
  return `M${x} ${y}Q${mx - wide} ${my - wide * 0.5} ${x2} ${y2}Q${mx + wide} ${my + wide * 0.6} ${x} ${y}Z`
}
const MARKS = [
  { x: 150, y: -92, long: 168, wide: 11 },
  { x: 187, y: -99, long: 206, wide: 13 },
  { x: 222, y: -84, long: 172, wide: 11 },
]

/** The letters land, and three claws rip through them. */
export default function ClawTitle({ className }: { className?: string }) {
  return (
    <Frame box={box} className={className}>
      <mask id="claw-cut" maskUnits="userSpaceOnUse" x={-60} y={-140} width={360} height={300}>
        <rect x={-60} y={-140} width={360} height={300} fill="#fff" />
        {MARKS.map((m, i) => (
          <path key={i} d={mark(m.x, m.y, m.long, m.wide)} fill="#000" className={css.mark} style={vars({ "--i": i, transformOrigin: `${m.x}px ${m.y}px` })} />
        ))}
      </mask>
      <g className={css.shake}>
        {MARKS.map((m, i) => (
          <path key={i} d={mark(m.x - 1, m.y + 3, m.long - 7, m.wide - 5)} className={`${css.mark} ${css.green}`} style={vars({ "--i": i, transformOrigin: `${m.x}px ${m.y}px` })} />
        ))}
        <g mask="url(#claw-cut)">
          {letters.map((g, i) => (
            <path key={i} d={g.d} className={css.letter} style={vars({ "--i": i })} />
          ))}
        </g>
      </g>
    </Frame>
  )
}
