"use client"

import { useId, useLayoutEffect, useRef } from "react"

import data from "@/components/title/letters.json"
import css from "@/components/title/title.module.css"
import { useLight } from "@/components/title/use-light"
import Ward, { GEM } from "@/components/title/ward"
import { cn } from "@/lib/utils"

/*
 * "Camp Notes" exactly as the site's own font sets it, but as drawn letters, so light can move over them and a ward can be
 * the "t". letters.json is cut from Manrope (SIL Open Font License 1.1) at the title's weight and spacing, at 100 units to
 * the font size. The letters stand on y = 0. `box` is left, top, right and bottom.
 */
const { width, letters } = data as { width: number; letters: { c: string; d: string; box: number[] }[] }
const middle = ({ box }: { box: number[] }) => (box[0] + box[2]) / 2
const WARD = middle(letters.find((g) => g.c === "t")!)
const name = letters.filter((g) => g.c !== "t")
const NAME = name.map((g) => g.d).join("")
/** Where the drawing starts above the letters' feet, so that they stand where the browser would put real text. */
const TOP = -89.4

/** The first ring goes out as the ward lands, then one every 2.6 seconds. */
const LANDS = 1050
const EVERY = 2600

/**
 * The site's name, with a ward for the "t". It lands, and sends out a thin ring of light every few seconds, or on a click
 * anywhere in the section around it. The light on the letters follows the cursor. Sized by the font size around it, like
 * real text; screen readers get the name from the heading instead.
 */
export default function Title({ className }: { className?: string }) {
  const id = useId().replace(/\W/g, "")
  const spot = useRef<SVGRadialGradientElement>(null)
  const lit = useRef<SVGPathElement>(null)
  const rings = useRef<SVGGElement>(null)
  const ward = useRef<SVGGElement>(null)

  const svg = useLight([WARD, GEM], (at) => {
    // From further away it falls on the letters closest to the cursor.
    const [x, y] = [Math.max(0, Math.min(width, at.x)), Math.max(GEM, Math.min(10, at.y))]
    spot.current!.setAttribute("gradientTransform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(105)`)
    lit.current!.style.opacity = (0.55 + 0.45 * at.near).toFixed(2)
    ward.current!.style.transform = `rotate(${(5 * at.near * Math.max(-1, Math.min(1, (at.x - WARD) / 240))).toFixed(2)}deg)`
  })

  // Before paint, like use-light.ts, so that it's cleaned up the moment the title goes.
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const circles = rings.current!.children
    const area = svg.current!.closest("section")
    let sent = 0
    let timer = 0
    const send = () => {
      // Taking turns, so a ring that's still on its way isn't cut off by a click.
      circles[sent++ % circles.length].animate(
        [
          { transform: "scale(0.05)", opacity: 0.9 },
          { transform: "scale(1)", opacity: 0 },
        ],
        { duration: 1500, easing: "cubic-bezier(0.2, 0.5, 0.3, 1)" },
      )
      ward.current!.animate([{ "--pulse": 0 }, { "--pulse": 1, offset: 0.1 }, { "--pulse": 0 }], { duration: 1100, easing: "ease-out" })
      clearTimeout(timer)
      timer = window.setTimeout(send, EVERY)
    }
    const click = (e: MouseEvent) => {
      if (!(e.target as Element).closest("a, button")) send()
    }
    timer = window.setTimeout(send, LANDS)
    area?.addEventListener("click", click)
    return () => {
      clearTimeout(timer)
      area?.removeEventListener("click", click)
    }
  }, [svg])

  return (
    <svg
      ref={svg}
      viewBox={`0 ${TOP} ${width} 105`}
      aria-hidden
      className={cn(css.title, "pointer-events-none block overflow-visible", className)}
      style={{ width: `${width / 100}em`, height: "1.05em" }}
    >
      <defs>
        <radialGradient id={`${id}-spot`} ref={spot} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}>
          <stop offset="0.25" stopColor="currentColor" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className={css.letters}>
        {name.map((g, i) => (
          <path key={i} d={g.d} className={css.letter} style={{ "--far": Math.round(Math.abs(middle(g) - WARD)) } as React.CSSProperties} />
        ))}
      </g>
      <path ref={lit} d={NAME} fill={`url(#${id}-spot)`} className={css.lit} />
      <g transform={`translate(${WARD} ${GEM})`}>
        <g ref={rings}>
          {[0, 1, 2].map((i) => (
            <circle key={i} r={300} className={css.ring} />
          ))}
        </g>
      </g>
      <g transform={`translate(${WARD} 0)`}>
        <g ref={ward} style={{ "--at": "0.35s" } as React.CSSProperties}>
          <Ward />
        </g>
      </g>
    </svg>
  )
}
