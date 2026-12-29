"use client"

import { useId, useImperativeHandle, useRef } from "react"

import data from "@/components/title/letters.json"
import css from "@/components/title/title.module.css"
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

export interface TitleHandle {
  /** The gem's middle on the screen, and how many pixels one unit is. */
  gem: () => { x: number; y: number; scale: number }
  /** Moves the light over the letters: the cursor's, a ring's, and the ward's own flare. Places are in the title's units, from the gem. */
  light: (to: { x: number; y: number; near: number; ring: number; ringPower: number; flare: number }) => void
}

/** Sized by the font size around it, like real text. Screen readers get the name from the heading instead. */
export default function Title({ ref, className }: { ref?: React.Ref<TitleHandle>; className?: string }) {
  const id = useId().replace(/\W/g, "")
  const svg = useRef<SVGSVGElement>(null)
  const spot = useRef<SVGRadialGradientElement>(null)
  const pool = useRef<SVGCircleElement>(null)
  const wave = useRef<SVGRadialGradientElement>(null)
  const waved = useRef<SVGPathElement>(null)
  const ward = useRef<SVGGElement>(null)

  useImperativeHandle(ref, () => ({
    gem() {
      const box = svg.current!.getBoundingClientRect()
      const scale = box.width / width
      return { x: box.left + WARD * scale, y: box.top + (GEM - TOP) * scale, scale }
    },
    light({ x, y, near, ring, ringPower, flare }) {
      const place = `translate(${(WARD + x).toFixed(1)} ${(GEM + y).toFixed(1)})`
      spot.current!.setAttribute("gradientTransform", `${place} scale(${(70 + 70 * near).toFixed(1)})`)
      pool.current!.setAttribute("transform", place)
      pool.current!.style.opacity = near.toFixed(3)
      wave.current!.setAttribute("gradientTransform", `translate(${WARD.toFixed(1)} ${GEM}) scale(${Math.max(1, ring).toFixed(1)})`)
      waved.current!.style.opacity = ringPower.toFixed(3)
      ward.current!.style.setProperty("--pulse", flare.toFixed(3))
      // The ward leans a little towards the light.
      ward.current!.style.transform = `rotate(${(5 * near * Math.max(-1, Math.min(1, x / 240))).toFixed(2)}deg)`
    },
  }))

  return (
    <svg
      ref={svg}
      viewBox={`0 ${TOP} ${width} 105`}
      aria-hidden
      className={cn("pointer-events-none block overflow-visible", className)}
      style={{ width: `${width / 100}em`, height: "1.05em" }}
    >
      <defs>
        <radialGradient id={`${id}-spot`} ref={spot} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}>
          <stop offset="0" stopColor="#FFE9A3" />
          <stop offset="0.45" stopColor="#FFEFBF" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFF7DE" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-pool`}>
          <stop offset="0" stopColor="#FFF2C2" stopOpacity="0.34" />
          <stop offset="0.45" stopColor="#FFF2C2" stopOpacity="0.12" />
          <stop offset="1" stopColor="#FFF2C2" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-wave`} ref={wave} gradientUnits="userSpaceOnUse" cx={0} cy={0} r={1}>
          <stop offset="0.5" stopColor="#FFE9A3" stopOpacity="0" />
          <stop offset="0.86" stopColor="#FFE9A3" />
          <stop offset="1" stopColor="#FFF7DE" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle ref={pool} r={130} fill={`url(#${id}-pool)`} opacity={0} />
      <g className={css.letters}>
        {name.map((g, i) => (
          <path key={i} d={g.d} className={css.letter} style={{ "--far": Math.round(Math.abs(middle(g) - WARD)) } as React.CSSProperties} />
        ))}
      </g>
      <path d={NAME} fill={`url(#${id}-spot)`} />
      <path ref={waved} d={NAME} fill={`url(#${id}-wave)`} opacity={0} />
      <g transform={`translate(${WARD} 0)`}>
        <g ref={ward} style={{ "--at": "0.35s" } as React.CSSProperties}>
          <Ward />
        </g>
      </g>
    </svg>
  )
}
