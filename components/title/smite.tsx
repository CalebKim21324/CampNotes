import css from "@/components/title/smite.module.css"
import { center, Frame, glyphs, vars } from "@/components/title/wordmark"

const { box, letters } = glyphs.smite
const N = letters.findIndex((g) => g.c === "N")
const [X, Y] = center(letters[N])
/** The N's diagonal, as a bolt. */
const BOLT = "M8 5L27 5L31 43L41 43L47 100L22 57L14 57Z"
/** The strike that puts it there. */
const STRIKE = "M44 -190L10 -108L30 -112L4 -48L22 -52L12 12L34 12L42 -70L26 -66L52 -132L34 -128L62 -190Z"

/** Smite hits, and leaves its bolt in the N. The letters jump, the closest ones first. */
export default function SmiteTitle({ className }: { className?: string }) {
  return (
    <Frame box={box} className={className}>
      {letters.map((g, i) => {
        const [x, y] = center(g)
        const style = vars({ "--d": `${Math.round(Math.hypot(x - X, y - Y) * 1.7)}ms`, "--i": i })
        return i === N ? (
          <g key={i}>
            {/* A plain N until the strike. */}
            <path d={g.d} className={css.before} />
            <path d="M-7 16H11V88H-7ZM43 16H60V88H43Z" className={css.after} style={style} />
          </g>
        ) : (
          <path key={i} d={g.d} className={css.letter} style={style} />
        )
      })}
      <path d={STRIKE} className={css.strike} />
      <path d={BOLT} className={css.bolt} />
      <circle cx={X} cy={Y} r={20} className={css.wave} style={vars({ transformOrigin: `${X}px ${Y}px` })} />
    </Frame>
  )
}
