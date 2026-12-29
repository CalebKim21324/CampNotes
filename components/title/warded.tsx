"use client"

import { useId, useRef } from "react"

import { center, Drawing, letters, vars, width } from "@/components/title/letters"
import { useLight } from "@/components/title/use-light"
import Ward, { GEM } from "@/components/title/ward"
import css from "@/components/title/warded.module.css"

const T = letters.findIndex((g) => g.c === "t")

/**
 * The name lies in the fog until a ward lands and its light goes over the letters. Then that light follows the cursor. The
 * ward is the "t", or it stands behind the last letter.
 */
export default function WardedTitle({ place = "t", className }: { place?: "t" | "end"; className?: string }) {
  const id = useId().replace(/\W/g, "")
  const x = place === "t" ? center(letters[T])[0] : width + 60
  const light = useRef<SVGCircleElement>(null)
  const lit = useRef<SVGGElement>(null)
  const ward = useRef<SVGGElement>(null)
  const svg = useLight([x, GEM], (at) => {
    // From further away it falls on the letters closest to the cursor.
    const [lx, ly] = [Math.max(0, Math.min(width, at.x)), Math.max(GEM, Math.min(10, at.y))]
    light.current!.setAttribute("transform", `translate(${lx.toFixed(1)} ${ly.toFixed(1)})`)
    lit.current!.style.opacity = (0.75 + 0.25 * at.near).toFixed(2)
    ward.current!.style.transform = `rotate(${(9 * at.near * Math.max(-1, Math.min(1, (at.x - x) / 220))).toFixed(2)}deg)`
  })

  const name = letters.map((g, i) =>
    place === "t" && i === T ? null : <path key={i} d={g.d} className={css.letter} style={vars({ "--far": Math.round(Math.abs(center(g)[0] - x)) })} />,
  )

  return (
    <Drawing ref={svg} right={place === "t" ? 0 : 112} className={className}>
      <defs>
        <radialGradient id={`${id}-wide`}>
          <stop offset="0.72" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-soft`}>
          <stop offset="0.25" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-seen`} maskUnits="userSpaceOnUse" x={-20} y={-110} width={width + 160} height={150}>
          <circle cx={x} cy={GEM} r={820} fill={`url(#${id}-wide)`} className={css.seen} style={{ transformOrigin: `${x}px ${GEM}px` }} />
        </mask>
        <mask id={`${id}-light`} maskUnits="userSpaceOnUse" x={-20} y={-110} width={width + 160} height={150}>
          <circle ref={light} r={105} fill={`url(#${id}-soft)`} />
        </mask>
      </defs>
      <g className={css.fog}>{name}</g>
      <g mask={`url(#${id}-seen)`}>
        <g className={css.ink}>{name}</g>
        <g ref={lit}>
          <g className={css.lit} mask={`url(#${id}-light)`}>
            {name}
          </g>
        </g>
      </g>
      <circle cx={x} cy={GEM} r={300} className={css.ring} style={{ transformOrigin: `${x}px ${GEM}px` }} />
      <g transform={`translate(${x} 0)`}>
        <g ref={ward} style={vars({ "--at": "0.35s" })}>
          <Ward letter={place === "t"} />
        </g>
      </g>
    </Drawing>
  )
}
