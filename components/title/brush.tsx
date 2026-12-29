"use client"

import { useEffect, useRef } from "react"

import css from "@/components/title/brush.module.css"
import { Frame, glyphs, vars } from "@/components/title/wordmark"

const { box, letters } = glyphs.brush
const GROUND = 110

// The same scatter every time, so the server and the browser draw the same grass.
const scatter = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return v - Math.floor(v)
}
const COUNT = 62
const BLADES = Array.from({ length: COUNT }, (_, i) => {
  const x = -6 + (i / (COUNT - 1)) * 300 + (scatter(i) - 0.5) * 7
  // Lower where the middle of the word needs to be read, taller towards the sides.
  const side = Math.abs(x - 144) / 150
  const tall = 16 + scatter(i + 40) * 19 + side ** 2 * 30
  const lean = (scatter(i + 80) - 0.5) * 20
  const wide = 2.6 + scatter(i + 120) * 2.4
  const n = (v: number) => v.toFixed(1)
  return {
    x,
    layer: i % 3,
    d: `M${n(x - wide)} ${GROUND}Q${n(x - wide * 0.6)} ${n(GROUND - tall * 0.55)} ${n(x + lean)} ${n(GROUND - tall)}Q${n(x + wide * 1.1)} ${n(GROUND - tall * 0.5)} ${n(x + wide)} ${GROUND}Z`,
  }
})

/** Tall grass grows in, and the letters stand up out of it. It rustles when the cursor walks through. */
export default function BrushTitle({ className }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null)

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
    const el = svg.current!
    const blades = [...el.querySelectorAll<SVGPathElement>("[data-blade]")]
    let last = 0
    const rustle = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const x = box[0] + ((e.clientX - r.left) / r.width) * box[2]
      const near = e.clientY > r.top + r.height * 0.45 && e.clientY < r.bottom + 30
      const push = Math.sign(x - last) || 1
      last = x
      blades.forEach((b) => {
        const away = Math.abs(BLADES[Number(b.dataset.blade)].x - x)
        b.style.rotate = near && away < 34 ? `${push * (1 - away / 34) * 34}deg` : ""
      })
    }
    const still = () => blades.forEach((b) => (b.style.rotate = ""))
    el.addEventListener("pointermove", rustle)
    el.addEventListener("pointerleave", still)
    return () => {
      el.removeEventListener("pointermove", rustle)
      el.removeEventListener("pointerleave", still)
    }
  }, [])

  return (
    <Frame ref={svg} box={[box[0], box[1], box[2], GROUND - box[1]]} className={className} style={{ pointerEvents: "all" }}>
      <clipPath id="brush-ground">
        <rect x={-40} y={-110} width={380} height={GROUND + 110} />
      </clipPath>
      <rect x={box[0]} y={box[1]} width={box[2]} height={GROUND - box[1]} fill="none" />
      <g clipPath="url(#brush-ground)">
        {letters.map((g, i) => (
          <path key={i} d={g.d} className={css.letter} style={vars({ "--i": i })} />
        ))}
      </g>
      {[0, 1, 2].map((layer) => (
        <g key={layer} className={css.wind} data-layer={layer} style={vars({ transformOrigin: `144px ${GROUND}px` })}>
          {BLADES.map(
            (b, i) =>
              b.layer === layer && (
                <path key={i} data-blade={i} d={b.d} className={css.blade} style={vars({ "--i": i, transformOrigin: `${b.x.toFixed(1)}px ${GROUND}px` })} />
              ),
          )}
        </g>
      ))}
    </Frame>
  )
}
