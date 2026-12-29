"use client"

import { useEffect, useRef } from "react"

import { center, letters, vars, width } from "@/components/title/letters"
import css from "@/components/title/weight.module.css"
import { cn } from "@/lib/utils"

/**
 * The font itself moves: each letter goes from its thinnest to its boldest and settles. Under the cursor they swell again.
 * Every letter keeps its place, so nothing next to it shifts. Real letters, since drawn ones can't change weight.
 */
export default function WeightTitle({ className }: { className?: string }) {
  const el = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return
    const box = el.current!
    const all = [...box.children] as HTMLElement[]
    const now = letters.map(() => 600)
    let goal = [...now]
    let frame = 0
    let last = 0
    const step = (t: number) => {
      const pull = 1 - Math.exp(-Math.min(50, t - last) / 110)
      last = t
      let still = true
      now.forEach((w, i) => {
        now[i] = Math.abs(goal[i] - w) < 1 ? goal[i] : w + (goal[i] - w) * pull
        if (now[i] !== goal[i]) still = false
        all[i].style.setProperty("--w", now[i].toFixed(0))
      })
      frame = still ? 0 : requestAnimationFrame(step)
    }
    const move = (e: PointerEvent) => {
      const r = box.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width) * width
      const away = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom))
      const near = Math.max(0, 1 - away / 140)
      goal = letters.map((g) => 600 + near * (-280 + 480 * Math.exp(-(((x - center(g)[0]) / 85) ** 2))))
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
    addEventListener("pointermove", move, { passive: true })
    return () => {
      removeEventListener("pointermove", move)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <span ref={el} aria-hidden className={cn("relative block h-[1.05em]", className)} style={{ width: `${width / 100}em` }}>
      {letters.map((g, i) => (
        <span key={i} className={css.cell} style={vars({ "--i": i, left: `${g.x / 100}em`, width: `${g.room / 100}em` })}>
          <span className={css.letter}>{g.c}</span>
        </span>
      ))}
    </span>
  )
}
