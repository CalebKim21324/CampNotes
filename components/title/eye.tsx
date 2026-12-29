"use client"

import { useEffect, useRef } from "react"

import css from "@/components/title/eye.module.css"
import { center, Frame, glyphs, vars } from "@/components/title/wordmark"

const { box, letters } = glyphs.eye
const O = letters.findIndex((g) => g.c === "o")
const [X, Y] = center(letters[O])
// The outer edge of the "o", without the hole.
const rim = letters[O].d.split("Z")[0] + "Z"

/**
 * Something in the brush: an eye opens in the dark, looks around, and the letters come out around it. The eye is the
 * "o", and it watches the cursor afterwards.
 */
export default function EyeTitle({ className }: { className?: string }) {
  const svg = useRef<SVGSVGElement>(null)
  const look = useRef<SVGGElement>(null)

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
    let frame = 0
    const follow = (e: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const r = svg.current!.getBoundingClientRect()
        const scale = r.width / box[2]
        const dx = e.clientX - (r.left + (X - box[0]) * scale)
        const dy = e.clientY - (r.top + (Y - box[1]) * scale)
        const far = Math.hypot(dx, dy)
        // Close to the eye it barely turns; a screen away it turns all the way. The pupil opens as the cursor gets close.
        const turn = Math.min(1, far / 320)
        look.current!.style.setProperty("--x", `${((dx / (far || 1)) * 8.5 * turn).toFixed(2)}px`)
        look.current!.style.setProperty("--y", `${((dy / (far || 1)) * 6.5 * turn).toFixed(2)}px`)
        look.current!.style.setProperty("--slit", (1.7 - Math.min(0.7, far / 420)).toFixed(2))
      })
    }
    addEventListener("pointermove", follow, { passive: true })
    return () => {
      removeEventListener("pointermove", follow)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <Frame ref={svg} box={box} className={className}>
      <defs>
        <clipPath id="eye-lids">
          <ellipse className={css.lids} cx={X} cy={Y} rx={27.6} ry={27.9} style={vars({ transformOrigin: `${X}px ${Y}px` })} />
        </clipPath>
        <clipPath id="eye-rim">
          <path d={rim} />
        </clipPath>
      </defs>
      {letters.map((g, i) => {
        const [x, y] = center(g)
        // Closest to the eye first.
        const delay = 640 + Math.round(Math.hypot(x - X, y - Y) * 4.2)
        return i === O ? (
          <path key={i} d={rim} className={css.lid} style={vars({ "--d": `${delay}ms` })} />
        ) : (
          <path key={i} d={g.d} className={css.letter} style={vars({ "--d": `${delay}ms` })} />
        )
      })}
      <g clipPath="url(#eye-lids)">
        <g clipPath="url(#eye-rim)">
          <path d={rim} className={css.white} />
          <g ref={look} className={css.look}>
            <g className={css.glance}>
              <circle cx={X} cy={Y} r={19.5} className={css.iris} />
              <ellipse cx={X} cy={Y} rx={11} ry={17.5} className={css.inner} />
              <ellipse cx={X} cy={Y} rx={4.6} ry={15} className={css.pupil} style={vars({ transformOrigin: `${X}px ${Y}px` })} />
              <circle cx={X - 6.5} cy={Y - 8} r={3} className={css.glint} />
            </g>
          </g>
        </g>
      </g>
    </Frame>
  )
}
