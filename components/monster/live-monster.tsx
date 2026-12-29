"use client"

import { useEffect, useRef } from "react"

import type { MonsterName, Scene } from "./scene"

/** The most dots worth drawing: a sharp hero on a laptop's screen, without warming it up */
const MOST_DOTS = 2_600_000

/**
 * A monster breathing in 3D over its still picture, turning its head to the cursor. It lies right over the still in
 * SplashArt and is cropped the same way. The model is only fetched when it's about to be seen, and nothing runs while it's off the screen.
 * With reduced motion, data saving, no WebGL2 or a slow computer, the still simply stays.
 */
export default function LiveMonster({ name }: { name: MonsterName }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (connection?.saveData || matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const still = canvas.previousElementSibling as HTMLElement
    let at: [number, number] = [0.5, 0.5]
    const gone = new AbortController()
    let scene: Scene | undefined
    let frame = 0
    let last = 0
    let time = 0
    /** Milliseconds of the last frames, to notice a computer that can't keep up, and how often in a row it didn't */
    let slow = 0
    let counted = 0
    let late = 0
    // Where the cursor is, a head start behind it, and the head behind that: it sets off and arrives softly
    const [aim, chase, turn] = [[0, 0], [0, 0], [0, 0]]

    const end = () => {
      gone.abort()
      cancelAnimationFrame(frame)
      scene?.dispose()
      scene = undefined
    }
    const stay = () => {
      canvas.style.opacity = "0"
      still.style.opacity = "1"
      end()
    }

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      const passed = last ? now - last : 0
      // 60 to 80 pictures a second are plenty, also on a faster screen
      if (last && passed < 11) return
      last = now
      if (passed && passed < 250) {
        slow += passed
        if (++counted === 45) {
          // Never fewer dots, which would blur it: the still is sharp, so that takes over.
          late = slow / counted > 28 ? late + 1 : 0
          if (late === 3) return stay()
          slow = counted = 0
        }
      }
      const step = Math.min(passed, 50) / 1000
      time += step * Math.min(1, 0.1 + time)
      const follow = 1 - Math.exp(-step * 5)
      for (const k of [0, 1]) {
        chase[k] += (aim[k] - chase[k]) * follow
        turn[k] += (chase[k] - turn[k]) * follow
      }
      const { clientWidth: w, clientHeight: h } = canvas
      // At least half as many dots again as the screen has, so edges stay fine on any screen
      const scale = Math.min(Math.max(devicePixelRatio, 1.5), 2, Math.sqrt(MOST_DOTS / (w * h || 1)))
      const [width, height] = [Math.round(w * scale), Math.round(h * scale)]
      if (canvas.width !== width || canvas.height !== height) {
        Object.assign(canvas, { width, height })
        at = getComputedStyle(still).objectPosition.split(" ").map((v) => parseFloat(v) / 100) as [number, number]
      }
      scene!.draw(time, turn as [number, number], at)
    }

    const onScreen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      last = slow = counted = 0
      if (entry.isIntersecting && scene && !gone.signal.aborted) frame = requestAnimationFrame(draw)
    })

    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        try {
          const { LOOKS, loadMonster, monsterScene } = await import("./scene")
          const model = await loadMonster(LOOKS[name].model ?? name, "/monsters/3d", gone.signal)
          if (gone.signal.aborted) return
          const made = await monsterScene(canvas, model, LOOKS[name])
          if (gone.signal.aborted) return made?.dispose()
          if (!made) return
          scene = made
          onScreen.observe(canvas)
          canvas.style.opacity = "1"
          // A cut-out moves out from in front of its still, which has to go then.
          if (LOOKS[name].bare) still.style.opacity = "0"
        } catch {
          // Whatever went wrong, the still is there.
          stay()
        }
      },
      { rootMargin: "300px" },
    )
    near.observe(canvas)

    const look = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const box = canvas.getBoundingClientRect()
      const [x, y] = [e.clientX - box.x - box.width * at[0], e.clientY - box.y - box.height / 2]
      aim[0] = Math.max(-1, Math.min(1, (x / innerWidth) * 1.6))
      aim[1] = Math.max(-1, Math.min(1, (y / innerHeight) * 1.6))
    }
    const away = () => aim.fill(0)
    addEventListener("pointermove", look, { passive: true, signal: gone.signal })
    document.documentElement.addEventListener("pointerleave", away, { signal: gone.signal })
    canvas.addEventListener("webglcontextlost", stay, { signal: gone.signal })

    return () => {
      near.disconnect()
      onScreen.disconnect()
      end()
    }
  }, [name])

  return <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-500" />
}
