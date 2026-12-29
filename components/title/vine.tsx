import css from "@/components/title/vine.module.css"
import { Frame, glyphs, vars } from "@/components/title/wordmark"

const { box, letters } = glyphs.vine

/** The vine: up the N, back between the two lines, and around the P. The first piece runs behind the letters. */
const BACK = "M-14 112C2 104 30 96 24 66C20 44 -10 40 -8 18C-6 2 22 4 44 12"
const FRONT = "M44 12C84 26 120 6 160 14C204 22 232 14 246 -6C258 -26 246 -48 262 -66C274 -80 296 -74 294 -60C292 -50 280 -50 280 -58"

/** Leaves: where, which way they point, how big. */
const LEAVES: [number, number, number, number][] = [
  [10, 101, 40, 0.9], [27, 78, -30, 1], [14, 49, -160, 0.95], [-8, 24, 170, 1.05], [20, 5, -70, 0.9], [62, 17, 60, 1], [96, 17, -55, 1.05], [130, 11, 70, 0.95],
  [170, 16, -60, 1], [208, 19, 65, 1.1], [240, 4, -10, 1], [253, -30, 175, 0.95], [257, -56, -40, 0.9],
]

/** Carved letters that the jungle grows back over. */
export default function VineTitle({ className }: { className?: string }) {
  return (
    <Frame box={box} className={className}>
      <path d={BACK} pathLength={1} className={css.vine} style={vars({ "--d": "0.7s", "--t": "0.6s" })} />
      {letters.map((g, i) => (
        <path key={i} d={g.d} className={css.letter} style={vars({ "--i": i })} />
      ))}
      <path d={FRONT} pathLength={1} className={css.vine} style={vars({ "--d": "1.25s", "--t": "1s" })} />
      {LEAVES.map(([x, y, turn, big], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${big})`}>
          <path d="M0 0C3 -8 12 -11 21 -6C17 3 8 6 0 0Z" className={css.leaf} style={vars({ "--i": i })} />
        </g>
      ))}
    </Frame>
  )
}
