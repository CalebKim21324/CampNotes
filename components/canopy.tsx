"use client"

import { useEffect, useRef } from "react"

const VISION = 620
const FIREFLIES = 26

/**
 * Page background: the outlines of Summoner's Rift's jungle walls, barely visible,
 * with a circle of vision that follows the cursor and lights them up. On touch
 * screens the vision wanders by itself. Fireflies drift on top.
 */
export default function Canopy() {
  const vision = useRef<HTMLDivElement>(null)
  const lines = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)")
    const cv = canvas.current!
    const ctx = cv.getContext("2d")!
    let w = 0
    let h = 0
    const resize = () => {
      w = innerWidth
      h = innerHeight
      const ratio = Math.min(devicePixelRatio, 2)
      cv.width = w * ratio
      cv.height = h * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    resize()

    const flies = Array.from({ length: FIREFLIES }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 0.8 + Math.random() * 1.5,
      heading: Math.random() * Math.PI * 2,
      speed: 5 + Math.random() * 9,
      phase: Math.random() * Math.PI * 2,
      blink: 0.5 + Math.random() * 0.9,
    }))

    // The bright copy of the lines moves opposite to its window, so both copies stay aligned.
    const look = (x: number, y: number) => {
      const [left, top] = [x - VISION / 2, y - VISION / 2]
      vision.current!.style.transform = `translate3d(${left}px, ${top}px, 0)`
      lines.current!.style.transform = `translate3d(${-left}px, ${-top}px, 0)`
    }

    let pointer: { x: number; y: number } | null = null
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") pointer = { x: e.clientX, y: e.clientY }
    }
    let x = w * 0.28
    let y = h * 0.34
    look(x, y)

    let frame = 0
    let last = 0
    let frames = 0
    let color = ""
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) / 1000 : 0
      last = now
      const t = now / 1000
      const goal = pointer ?? { x: w * (0.5 + 0.34 * Math.sin(t * 0.17)), y: h * (0.46 + 0.3 * Math.sin(t * 0.23 + 1)) }
      const pull = 1 - Math.exp(-dt * (pointer ? 7 : 1.2))
      x += (goal.x - x) * pull
      y += (goal.y - y) * pull
      look(x, y)

      ctx.clearRect(0, 0, w, h)
      if (frames++ % 40 === 0) color = getComputedStyle(cv).color // picks up theme changes
      ctx.fillStyle = color
      for (const f of flies) {
        f.heading += Math.sin(t * 0.6 + f.phase) * dt * 1.1
        f.x = (f.x + Math.cos(f.heading) * f.speed * dt + w) % w
        f.y = (f.y + Math.sin(f.heading) * f.speed * dt + h) % h
        const glow = Math.max(0, Math.sin(t * f.blink + f.phase))
        for (const [scale, alpha] of [[5, 0.07], [2.4, 0.16], [1, 0.8]]) {
          ctx.globalAlpha = glow * alpha
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.size * scale, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
      frame = requestAnimationFrame(tick)
    }

    const play = () => {
      cancelAnimationFrame(frame)
      last = 0
      if (still.matches) ctx.clearRect(0, 0, w, h)
      else frame = requestAnimationFrame(tick)
    }
    play()
    still.addEventListener("change", play)
    addEventListener("resize", resize)
    addEventListener("pointermove", onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      still.removeEventListener("change", play)
      removeEventListener("resize", resize)
      removeEventListener("pointermove", onMove)
    }
  }, [])

  return (
    <div aria-hidden="true" className="canopy pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="rift-lines absolute inset-0 opacity-[0.09] dark:opacity-[0.11]" />
      <div ref={vision} className="vision absolute left-0 top-0 overflow-hidden" style={{ width: VISION, height: VISION }}>
        <div ref={lines} className="absolute left-0 top-0 h-screen w-screen">
          <div className="rift-lines absolute inset-0 opacity-45 dark:opacity-50" />
        </div>
      </div>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full text-brush dark:text-rift-path" />
    </div>
  )
}
