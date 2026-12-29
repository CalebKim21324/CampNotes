import css from "@/components/title/field.module.css"
import { Frame, glyphs, vars } from "@/components/title/wordmark"

const { box, letters } = glyphs.field

/** Written with a marker, letter by letter, then "Notes" gets the highlighter the guides use. */
export default function FieldTitle({ className }: { className?: string }) {
  return (
    <Frame box={box} className={className}>
      <path d="M-8 62C40 56 90 60 140 57S240 54 290 58L293 84C240 82 190 88 130 86S40 90 -5 87Z" className={css.highlight} />
      {letters.map((g, i) => {
        const [x0, y0, x1, y1] = g.box
        const step = (x1 - x0) / 4
        // A thick zigzag across the letter, drawn as the pen would move.
        const zigzag = `M${x0 - 3} ${y1 + 4}L${x0 + step} ${y0 - 4}L${x0 + step * 2} ${y1 + 4}L${x0 + step * 3} ${y0 - 4}L${x1 + 4} ${y1 + 4}`
        return (
          <g key={i}>
            <mask id={`field-${i}`} maskUnits="userSpaceOnUse" x={x0 - 12} y={y0 - 12} width={x1 - x0 + 24} height={y1 - y0 + 24}>
              <path d={zigzag} pathLength={1} className={css.pen} strokeWidth={step * 1.9 + 8} style={vars({ "--i": i })} />
            </mask>
            <path d={g.d} mask={`url(#field-${i})`} className={css.letter} />
          </g>
        )
      })}
    </Frame>
  )
}
