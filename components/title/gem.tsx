"use client"

import { useRef } from "react"

import css from "@/components/title/gem.module.css"
import { center, Drawing, letters, vars } from "@/components/title/letters"
import { useLight } from "@/components/title/use-light"

const O = letters.findIndex((g) => g.c === "o")
const [X, Y] = center(letters[O])
const SIDES = 10
const OUT = 29.5
const IN = 15

const corner = (i: number, r: number) => {
  const a = ((i - 0.5) / SIDES) * 2 * Math.PI
  return [(X + Math.cos(a) * r).toFixed(2), (Y + Math.sin(a) * r).toFixed(2)].join(",")
}
/** The cut edges around the gem's flat top, each facing its own way. */
const EDGES = Array.from({ length: SIDES }, (_, i) => ({
  angle: (i / SIDES) * 2 * Math.PI,
  points: [corner(i, OUT), corner(i + 1, OUT), corner(i + 1, IN), corner(i, IN)].join(" "),
}))
const TOP = Array.from({ length: SIDES }, (_, i) => corner(i, IN)).join(" ")

/** The gem of a ward is the "o". Its cut edges catch the light from where the cursor is. */
export default function GemTitle({ className }: { className?: string }) {
  const shine = useRef<(SVGPolygonElement | null)[]>([])
  const glint = useRef<SVGGElement>(null)
  const svg = useLight([X - 60, Y - 90], (at) => {
    const to = Math.atan2(at.y - Y, at.x - X)
    EDGES.forEach((e, i) => {
      const facing = Math.cos(e.angle - to)
      const el = shine.current[i]!
      el.setAttribute("fill", facing > 0 ? "#E4FFB8" : "#0F3D10")
      el.style.opacity = (Math.abs(facing) ** 1.4 * (facing > 0 ? 0.55 + 0.3 * at.near : 0.45)).toFixed(3)
    })
    glint.current!.style.transform = `translate(${(Math.cos(to) * 6.5).toFixed(2)}px, ${(Math.sin(to) * 6.5).toFixed(2)}px)`
  })

  return (
    <Drawing ref={svg} className={className}>
      <defs>
        <clipPath id="gem-top">
          <polygon points={TOP} />
        </clipPath>
        <radialGradient id="gem-glint">
          <stop offset="0" stopColor="#F2FFD9" />
          <stop offset="1" stopColor="#F2FFD9" stopOpacity="0" />
        </radialGradient>
      </defs>
      {letters.map((g, i) => (i === O ? null : <path key={i} d={g.d} className={css.letter} style={vars({ "--i": i })} />))}
      <circle cx={X} cy={Y} r={42} className={css.glow} style={{ transformOrigin: `${X}px ${Y}px` }} />
      <circle cx={X} cy={Y} r={120} className={css.ring} style={{ transformOrigin: `${X}px ${Y}px` }} />
      <g className={css.gem} style={{ transformOrigin: `${X}px ${Y}px` }}>
        {EDGES.map((e, i) => (
          <g key={i}>
            <polygon points={e.points} className={css.edge} />
            <polygon
              ref={(el) => {
                shine.current[i] = el
              }}
              points={e.points}
              opacity={0}
            />
          </g>
        ))}
        <polygon points={TOP} className={css.top} />
        <g clipPath="url(#gem-top)">
          <g ref={glint}>
            <circle cx={X} cy={Y} r={13} fill="url(#gem-glint)" />
          </g>
        </g>
      </g>
    </Drawing>
  )
}
