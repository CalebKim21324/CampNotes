"use client"

import { useEffect, useLayoutEffect, useRef } from "react"

/** How far from the title the cursor is still felt: 7 times the font size, most of the homepage's first screen. */
const REACH = 700

/**
 * Follows the cursor over the whole page, smoothly and a little behind it, and hands `draw` the place in the drawing's own
 * units. `near` goes from 0 to 1 as the cursor gets to the title. Without a cursor it stays at `home`. It only runs while
 * something moves, and never for people who asked for less motion.
 */
export function useLight(home: [number, number], draw: (at: { x: number; y: number; near: number }, svg: SVGSVGElement) => void) {
  const svg = useRef<SVGSVGElement>(null)
  const latest = useRef(draw)
  useEffect(() => {
    latest.current = draw
  })

  const [homeX, homeY] = home
  // A plain effect is cleaned up a while after its page has gone, and a frame in between would find nothing to draw on.
  useLayoutEffect(() => {
    const el = svg.current!
    const at = { x: homeX, y: homeY, near: 0 }
    latest.current(at, el)
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return

    let goal = { ...at }
    let frame = 0
    let last = 0
    const step = (now: number) => {
      const pull = 1 - Math.exp(-Math.min(50, now - last) / 130)
      last = now
      at.x += (goal.x - at.x) * pull
      at.y += (goal.y - at.y) * pull
      at.near += (goal.near - at.near) * pull
      const still = Math.abs(goal.x - at.x) + Math.abs(goal.y - at.y) < 0.1 && Math.abs(goal.near - at.near) < 0.004
      if (still) Object.assign(at, goal)
      latest.current(at, el)
      frame = still ? 0 : requestAnimationFrame(step)
    }
    const go = (to: typeof goal) => {
      goal = to
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      const view = el.viewBox.baseVal
      const scale = view.width / box.width
      const x = view.x + (e.clientX - box.left) * scale
      const y = view.y + (e.clientY - box.top) * scale
      const away = Math.hypot(Math.max(view.x - x, 0, x - view.x - view.width), Math.max(view.y - y, 0, y - view.y - view.height))
      go({ x, y, near: Math.max(0, 1 - away / REACH) })
    }
    const leave = () => go({ x: homeX, y: homeY, near: 0 })
    addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", leave)
      cancelAnimationFrame(frame)
    }
  }, [homeX, homeY])

  return svg
}
