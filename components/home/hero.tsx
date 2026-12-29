"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"

import Brush from "@/components/home/brush"
import { createFog, type Light, type Ring } from "@/components/home/fog"
import css from "@/components/home/hero.module.css"
import Title, { type TitleHandle } from "@/components/title/title"
import Ward from "@/components/title/ward"
import { cn } from "@/lib/utils"
import night from "@/public/rift-night.webp"

/** How often the ward sends out a ring, and how long one lives. */
const EVERY = 2600
const LIFE = 2500
/** The ward lands on the title this long after the page shows. */
const LANDS = 1000
/** The same limit as in the game: a fourth ward takes the first one away. */
const MOST = 3
const STAYS = 11_000

interface Planted {
  id: number
  x: number
  y: number
  size: number
  born: number
}

/** A ring on its way: `reach` is how far it gets. */
interface Pulse {
  x: number
  y: number
  born: number
  reach: number
  power: number
  /** The title's own ring, which also lights the letters. */
  home?: boolean
}

/** Fast at first, then slower, like a ring on water. */
const travel = (t: number) => 1 - (1 - t) ** 2.4

/**
 * The top of the homepage: the Rift at night under the fog of war, with the site's name in front of it. The name's "t" is a
 * ward: it lands, clears the fog around it and sends out a ring of light every few seconds. The cursor clears fog too, and
 * a click plants another ward there. Without WebGL, or with reduced motion, the scene stands still.
 */
export default function Hero({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const fire = useRef<HTMLSpanElement>(null)
  const title = useRef<TitleHandle>(null)
  const [planted, setPlanted] = useState<Planted[]>([])
  const wards = useRef(planted)
  const click = useRef<(x: number, y: number) => void>(undefined)
  useEffect(() => {
    wards.current = planted
  }, [planted])

  useEffect(() => {
    const el = root.current!
    const fog = createFog(canvas.current!)
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    let size = { width: 0, height: 0 }
    let gem = { x: 0, y: 0, scale: 1 }
    let camp = { x: 0, y: 0, r: 0 }
    const cursor = { x: 0, y: 0, near: 0 }
    let goal = { ...cursor }
    let pulses: Pulse[] = []
    const start = performance.now()
    let next = start + LANDS
    let flared = -Infinity
    let frame = 0
    let last = 0

    const measure = () => {
      const box = el.getBoundingClientRect()
      const g = title.current!.gem()
      size = { width: box.width, height: box.height }
      gem = { x: g.x - box.left, y: g.y - box.top, scale: g.scale }
      const f = fire.current!.getBoundingClientRect()
      camp = { x: f.left + f.width / 2 - box.left, y: f.top + f.height / 2 - box.top, r: f.width * 0.95 }
      if (!goal.near) goal = { x: gem.x, y: gem.y, near: 0 }
      fog?.resize(size.width, size.height)
    }
    const ring = (now: number, power = 1) => {
      flared = now
      pulses.push({ x: gem.x, y: gem.y, born: now, reach: Math.max(420, Math.min(900, size.width * 0.52)), power, home: true })
    }

    const draw = (now: number) => {
      const past = Math.min(50, now - last)
      last = now
      const pull = 1 - Math.exp(-past / 120)
      cursor.x += (goal.x - cursor.x) * pull
      cursor.y += (goal.y - cursor.y) * pull
      cursor.near += (goal.near - cursor.near) * (1 - Math.exp(-past / 220))

      if (now >= next) {
        ring(now)
        for (const w of wards.current) if (now - w.born > 900) pulses.push({ x: w.x, y: w.y - w.size * 0.62, born: now + 90, reach: 230, power: 0.6 })
        next = now + EVERY
      }
      pulses = pulses.filter((p) => now - p.born < LIFE)
      const rings = pulses.flatMap((p): (Ring & { home?: boolean })[] => {
        const t = (now - p.born) / LIFE
        return t <= 0 ? [] : [{ x: p.x, y: p.y, r: 12 + travel(t) * p.reach, power: p.power * (1 - t) ** 1.7, home: p.home }]
      })

      const since = now - flared
      const flare = since < 0 ? 0 : Math.min(1, since / 110) * Math.exp(-Math.max(0, since - 110) / 420)
      const awake = still ? 1 : Math.max(0, Math.min(1, (now - start - LANDS + 80) / 900))
      const reach = Math.max(230, 250 * gem.scale)
      const lights: Light[] = [
        { x: gem.x, y: gem.y, r: (reach + 40 * flare) * (0.4 + 0.6 * awake), power: 0.92 * awake },
        { x: cursor.x, y: cursor.y, r: 210, power: 0.8 * cursor.near },
        // The campfire lights its own corner.
        { ...camp, power: 0.75 },
        ...wards.current.map((w) => {
          const age = now - w.born
          return { x: w.x, y: w.y - w.size * 0.5, r: 190, power: 0.95 * Math.max(0, Math.min(1, (age - 480) / 500, (STAYS - age) / 900)) }
        }),
      ]
      fog?.draw((now - start) / 1000 + 20, lights, rings)

      const home = rings.findLast((r) => r.home)
      title.current!.light({
        x: (cursor.x - gem.x) / gem.scale,
        y: (cursor.y - gem.y) / gem.scale,
        near: cursor.near,
        ring: home ? home.r / gem.scale : 0,
        ringPower: home ? Math.min(1, home.power * 1.25) : 0,
        flare,
      })
      el.style.setProperty("--flare", flare.toFixed(3))
      el.style.setProperty("--dx", ((cursor.near * (cursor.x - size.width / 2)) / size.width).toFixed(4))
      el.style.setProperty("--dy", ((cursor.near * (cursor.y - size.height / 2)) / size.height).toFixed(4))
    }

    measure()
    last = performance.now()
    draw(last)
    if (fog) el.dataset.fog = "on"
    const resized = new ResizeObserver(() => {
      measure()
      if (still) draw(performance.now())
    })
    resized.observe(el)
    if (still) return () => resized.disconnect()

    const step = (now: number) => {
      draw(now)
      frame = requestAnimationFrame(step)
    }
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (!entry.isIntersecting) return
      last = performance.now()
      // Coming back, it doesn't catch up on the rings it missed.
      next = Math.max(next, last)
      frame = requestAnimationFrame(step)
    })
    visible.observe(el)

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const box = el.getBoundingClientRect()
      const to = { x: e.clientX - box.left, y: e.clientY - box.top, near: 1 }
      // It starts where the cursor comes in, instead of flying over from the ward.
      if (cursor.near < 0.02) Object.assign(cursor, { x: to.x, y: to.y })
      goal = to
    }
    const leave = () => (goal = { ...goal, near: 0 })
    el.addEventListener("pointermove", move, { passive: true })
    el.addEventListener("pointerleave", leave)
    click.current = (x, y) => {
      const now = performance.now()
      ring(now)
      next = now + EVERY
      pulses.push({ x, y, born: now, reach: 260, power: 0.8 })
    }
    return () => {
      resized.disconnect()
      visible.disconnect()
      cancelAnimationFrame(frame)
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerleave", leave)
      click.current = undefined
    }
  }, [])

  // The oldest ward goes when its time is up.
  useEffect(() => {
    if (!planted.length) return
    const timer = setTimeout(() => setPlanted((all) => all.slice(1)), Math.max(0, planted[0].born + STAYS - performance.now()))
    return () => clearTimeout(timer)
  }, [planted])

  const plant = (e: React.MouseEvent) => {
    if (!click.current || (e.target as Element).closest("a, button")) return
    const box = root.current!.getBoundingClientRect()
    const [x, y] = [e.clientX - box.left, e.clientY - box.top]
    click.current(x, y)
    // The name and the text under it stay clear: a click there only sends out the ring.
    if ((e.target as Element).closest("[data-text]")) return
    // Further down the picture is closer by, so a ward there is bigger.
    const size = 46 + 44 * (y / box.height)
    setPlanted((all) => [...all, { id: e.timeStamp, x, y, size, born: performance.now() }].slice(-MOST))
  }

  return (
    <section ref={root} onClick={plant} className={cn(css.hero, "relative isolate overflow-hidden")}>
      <div className="absolute inset-0 bg-[#070c0d]">
        <div className={css.scene}>
          <Image src={night} alt="" priority sizes="max(100vw, 900px)" className="h-full w-full" />
        </div>
        <div className={css.veil} />
        <canvas ref={canvas} aria-hidden className={css.fog} />
        <div className={css.scene}>
          <span ref={fire} className={css.fire} />
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={css.ember} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </div>
      </div>
      {planted.map((w) => (
        <svg
          key={w.id}
          viewBox="-80 -140 160 145"
          aria-hidden
          className={css.planted}
          style={{ left: w.x, top: w.y, width: w.size * 1.25, "--at": "0s", "--stays": `${STAYS}ms` } as React.CSSProperties}
        >
          <Ward />
        </svg>
      ))}
      <Brush className={css.near} />
      <div className="relative mx-auto flex h-full max-w-5xl flex-col items-center justify-center px-5 pb-16 pt-32 text-center sm:px-8 sm:pb-24 sm:pt-36">
        <h1 data-text className="text-[clamp(3rem,15.4vw,4.5rem)] leading-[1.05] tracking-tighter sm:text-[5.75rem] lg:text-[7.5rem]">
          <span className="sr-only">Camp Notes</span>
          <Title ref={title} />
        </h1>
        {children}
      </div>
    </section>
  )
}
