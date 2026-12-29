"use client"

import { useId, useRef } from "react"

import { center, Drawing, letters, vars, width } from "@/components/title/letters"
import css from "@/components/title/rise.module.css"
import { useLight } from "@/components/title/use-light"

/** The letters come up from behind an edge, one after the other. Afterwards they lift under the cursor like a wave. */
export default function RiseTitle({ className }: { className?: string }) {
  const id = useId().replace(/\W/g, "")
  const all = useRef<(SVGGElement | null)[]>([])
  const svg = useLight([width / 2, 0], (at) => {
    letters.forEach((g, i) => {
      const close = at.near ** 5 * Math.exp(-(((at.x - center(g)[0]) / 62) ** 2))
      const el = all.current[i]!
      el.style.transform = `translateY(${(-11 * close).toFixed(2)}px)`
      el.style.setProperty("--green", `${Math.round(100 * Math.min(1, close * 1.15))}%`)
    })
  })
  return (
    <Drawing ref={svg} className={className}>
      <defs>
        <clipPath id={`${id}-edge`}>
          <rect x={-10} y={-100} width={width + 20} height={127} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-edge)`}>
        {letters.map((g, i) => (
          <g
            key={i}
            ref={(el) => {
              all.current[i] = el
            }}
          >
            <path d={g.d} className={css.letter} style={vars({ "--i": i, transformOrigin: `${g.box[0]}px 24px` })} />
          </g>
        ))}
      </g>
    </Drawing>
  )
}
