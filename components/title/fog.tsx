"use client"

import { useId, useRef } from "react"

import css from "@/components/title/fog.module.css"
import { Drawing, letters, vars, width } from "@/components/title/letters"
import { useLight } from "@/components/title/use-light"

/** The fog clears letter by letter. Afterwards a soft green light goes where the cursor goes. */
export default function FogTitle({ className }: { className?: string }) {
  const id = useId().replace(/\W/g, "")
  const light = useRef<SVGCircleElement>(null)
  const lit = useRef<SVGGElement>(null)
  const svg = useLight([width / 2, -30], (at) => {
    // From further away it falls on the letters closest to the cursor.
    const [x, y] = [Math.max(0, Math.min(width, at.x)), Math.max(-72, Math.min(10, at.y))]
    light.current!.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`)
    lit.current!.style.opacity = at.near.toFixed(3)
  })
  return (
    <Drawing ref={svg} className={className}>
      <defs>
        <radialGradient id={`${id}-soft`}>
          <stop offset="0.2" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-light`} maskUnits="userSpaceOnUse" x={-20} y={-90} width={width + 40} height={130}>
          <circle ref={light} r={125} fill={`url(#${id}-soft)`} />
        </mask>
      </defs>
      {letters.map((g, i) => (
        <path key={i} d={g.d} className={css.letter} style={vars({ "--i": i })} />
      ))}
      <g ref={lit} opacity={0}>
        <g mask={`url(#${id}-light)`} className={css.lit}>
          {letters.map((g, i) => (
            <path key={i} d={g.d} />
          ))}
        </g>
      </g>
    </Drawing>
  )
}
