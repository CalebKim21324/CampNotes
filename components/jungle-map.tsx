"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Pause, Play } from "lucide-react"

import Segmented, { tall } from "@/components/segmented"
import routes from "@/data/rift-routes.json"
import { championSlug, portraitUrl } from "@/lib/champions"
import { framePath } from "@/lib/frame"
import { cn } from "@/lib/utils"

type Point = [number, number]
type Start = "red" | "blue" | "raptors"
type Camp = "red" | "krugs" | "raptors" | "wolves" | "blue" | "gromp"

// Coordinates are pixels on the 1024 x 1024 map in public/rift.webp (see scripts/make-rift-map.py).
const MAP = 1024
const CORNER = 16
// The frame around the map, which fills up as the clear goes on.
const FRAME = framePath(-9, -9, MAP + 18, CORNER + 9)

const spots = routes.camps as unknown as Record<Camp | "top" | "bot", Point>
const legs = routes.legs as unknown as Record<"red" | "blue", Point[][]>
// The map is point-symmetric, so a spot on red side is the same spot on blue side turned around the center.
const flip = ([x, y]: Point): Point => [MAP - x, MAP - y]

interface Route {
  order: Camp[]
  /** The walk from each camp to the next, the last one to the scuttle crab. */
  legs: Point[][]
  /** Where each camp is: blue side's, or red side's for a route drawn there. */
  camps: Record<Camp, Point>
  scuttle: Point
  /** Label placements that differ from LABELS, where camps sit closer together. */
  labels?: Partial<Record<Camp, Omit<Label, "name">>>
}

const ROUTES: Record<Start, Route> = {
  // Gromp before blue when finishing on that side, so Gromp respawns sooner.
  red: { order: ["red", "krugs", "raptors", "wolves", "gromp", "blue"], legs: legs.red, camps: spots, scuttle: spots.top },
  blue: { order: ["blue", "gromp", "wolves", "raptors", "red", "krugs"], legs: legs.blue, camps: spots, scuttle: spots.bot },
  // Raptors first, then Krugs and Red, and across to Wolves, Gromp and Blue (Caleb's full clear from raptors). Drawn on
  // red side: there raptors are top side, and the clear ends at the bot scuttle. It reuses blue side's walks, some
  // reversed, all turned around to red side; Red to Wolves walks back past raptors.
  raptors: {
    order: ["raptors", "krugs", "red", "wolves", "gromp", "blue"],
    legs: [
      [...legs.red[1]].reverse(),
      [...legs.red[0]].reverse(),
      [...[...legs.blue[3]].reverse(), ...legs.red[2].slice(1)],
      legs.red[3],
      legs.red[4],
      legs.red[5],
    ].map((leg) => leg.map(flip)),
    camps: Object.fromEntries(Object.entries(spots).map(([camp, p]) => [camp, flip(p)])) as Record<Camp, Point>,
    scuttle: flip(spots.top),
    labels: {
      raptors: { dx: -34, dy: 10, anchor: "end" },
      red: { dx: -34, dy: 10, anchor: "end" },
      krugs: { dx: 0, dy: -46, anchor: "middle" },
      blue: { dx: -34, dy: 10, anchor: "end" },
      gromp: { dx: 0, dy: 62, anchor: "middle" },
    },
  },
}

interface Label {
  name: string
  dx: number
  dy: number
  anchor: "start" | "middle" | "end"
}

const LABELS: Record<Camp, Label> = {
  red: { name: "Red", dx: 34, dy: 10, anchor: "start" },
  krugs: { name: "Krugs", dx: 0, dy: 62, anchor: "middle" },
  raptors: { name: "Raptors", dx: 0, dy: -46, anchor: "middle" },
  wolves: { name: "Wolves", dx: 0, dy: 54, anchor: "middle" },
  blue: { name: "Blue", dx: 34, dy: 10, anchor: "start" },
  gromp: { name: "Gromp", dx: 0, dy: -46, anchor: "middle" },
}

// Turret positions in game units, the same ones Riot's match data uses.
const TURRETS = {
  blue: [
    [981, 10441], [1512, 6699], [1169, 4287], [5846, 6396], [5048, 4812], [3651, 3696],
    [10504, 1029], [6919, 1483], [4281, 1253], [1748, 2270], [2177, 1807],
  ],
  red: [
    [4318, 13875], [7943, 13411], [10481, 13650], [8955, 8510], [9767, 10113], [11134, 11207],
    [13866, 4505], [13327, 8226], [13624, 10572], [12611, 13084], [13052, 12612],
  ],
}
const toMap = ([x, y]: number[]) => [(x / 14870) * MAP, (1 - y / 14980) * MAP]

const JUNGLERS = [
  { id: "MonkeyKing", name: "Wukong" },
  { id: "XinZhao", name: "Xin Zhao" },
  { id: "Naafiri", name: "Naafiri" },
]

const SPEED = 0.15 // map pixels per millisecond
const CAMP_MS = 620
const REST_MS = 2600

interface Segment {
  from: number
  to: number
  /** Camp being cleared, or the leg being walked. */
  camp?: number
  points?: Point[]
  lengths?: number[]
  startLength: number
  endLength: number
}

function buildTimeline(start: Start) {
  const segments: Segment[] = []
  let time = 0
  let walked = 0
  ROUTES[start].legs.forEach((points, i) => {
    segments.push({ from: time, to: (time += CAMP_MS), camp: i, startLength: walked, endLength: walked })
    const lengths = [0]
    for (let k = 1; k < points.length; k++)
      lengths.push(lengths[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]))
    const length = lengths.at(-1)!
    segments.push({ from: time, to: (time += length / SPEED), points, lengths, startLength: walked, endLength: (walked += length) })
  })
  return { segments, duration: time, length: walked }
}
const timelines = { red: buildTimeline("red"), blue: buildTimeline("blue"), raptors: buildTimeline("raptors") }

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
const trail = (start: Start) =>
  "M" + ROUTES[start].legs.flatMap((leg, i) => (i ? leg.slice(1) : leg)).map((p) => p.join(" ")).join("L")

/**
 * With `champion` and `route`, the map shows that one clear and hides the pickers (guides use this). As a "board" it lies
 * flat, like a game board seen from a chair; "open" drops the frame and lets the forest fade into the page.
 */
export default function JungleMap({ champion, route, look }: { champion?: { id: string; name: string }; route?: Start; look?: "board" | "open" } = {}) {
  // Top side to bottom unless a guide says otherwise: most junglers end their clear at the bot river.
  const [start, setStart] = useState<Start>(route ?? "blue")
  const [jungler, setJungler] = useState(champion ?? JUNGLERS[0])
  const [playing, setPlaying] = useState(true)
  const root = useRef<HTMLDivElement>(null)
  const clock = useRef(0)

  // Draws one moment of the clear by writing to the SVG directly, so React doesn't re-render every frame.
  useEffect(() => {
    const el = root.current!
    const { segments, duration, length } = timelines[start]
    const token = el.querySelector<SVGGElement>("[data-token]")!
    const light = el.querySelector<SVGCircleElement>("[data-light]")!
    const line = el.querySelector<SVGPathElement>("[data-trail]")!
    const rim = el.querySelector<SVGPathElement>("[data-rim]")!
    const camps = [...el.querySelectorAll<SVGGElement>("[data-camp]")]
    const lights = [...el.querySelectorAll<SVGCircleElement>("[data-camp-light]")]
    const scuttle = el.querySelector<SVGGElement>("[data-scuttle]")!

    const draw = (ms: number) => {
      const t = Math.min(ms, duration)
      const seg = segments.find((s) => t < s.to) ?? segments.at(-1)!
      const part = Math.min(1, (t - seg.from) / (seg.to - seg.from))
      let pos: Point
      let walked = seg.startLength
      if (seg.points) {
        const target = ease(part) * seg.lengths!.at(-1)!
        let k = seg.lengths!.findIndex((l) => l >= target)
        if (k < 1) k = 1
        const [a, b] = [seg.points[k - 1], seg.points[k]]
        const f = (target - seg.lengths![k - 1]) / (seg.lengths![k] - seg.lengths![k - 1] || 1)
        pos = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]
        walked += target
      } else {
        pos = ROUTES[start].camps[ROUTES[start].order[seg.camp!]]
      }
      token.setAttribute("transform", `translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)})`)
      light.setAttribute("cx", pos[0].toFixed(1))
      light.setAttribute("cy", pos[1].toFixed(1))
      line.style.strokeDashoffset = String(1 - walked / length)
      rim.style.strokeDashoffset = String(1 - t / duration)
      const current = segments.indexOf(seg)
      camps.forEach((camp, i) => {
        const state = current > i * 2 ? "done" : current === i * 2 ? "now" : "next"
        if (camp.dataset.state !== state) camp.dataset.state = state
        lights[i].style.opacity = state === "next" ? "0" : "1"
      })
      scuttle.dataset.state = t >= duration ? "done" : "next"
    }

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      draw(duration)
      return
    }
    draw(clock.current)
    if (!playing) return

    let frame = 0
    let last = 0
    const tick = (now: number) => {
      // A long gap means the tab or the map was out of view; carry on from where it stopped.
      clock.current += last ? Math.min(now - last, 64) : 0
      last = now
      if (clock.current > duration + REST_MS) clock.current = 0
      draw(clock.current)
      frame = requestAnimationFrame(tick)
    }
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      last = 0
      if (entry.isIntersecting) frame = requestAnimationFrame(tick)
    })
    visible.observe(el)
    return () => {
      visible.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [start, playing])

  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty("--ry", `${(((e.clientX - box.left) / box.width - 0.5) * 9).toFixed(2)}deg`)
    e.currentTarget.style.setProperty("--rx", `${((0.5 - (e.clientY - box.top) / box.height) * 9).toFixed(2)}deg`)
  }
  const level = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg")
    e.currentTarget.style.setProperty("--ry", "0deg")
  }

  const { order, camps: at, scuttle: end } = ROUTES[start]
  const first = at[order[0]]

  return (
    <figure className={cn("flex flex-col items-center gap-6", look && `rift-${look}`)}>
      <div className="rift-stage relative w-full [perspective:1100px]" onPointerMove={tilt} onPointerLeave={level}>
        {!look && <div className="absolute inset-[6%] translate-y-[7%] rounded-xl bg-brush/40 blur-3xl dark:bg-brush/25" aria-hidden="true" />}
        <div ref={root} className="rift-tilt relative">
          <svg
            viewBox="-14 -14 1052 1052"
            className="block aspect-square w-full select-none"
            role="img"
            aria-label={`Full clear on Summoner's Rift${start === "raptors" ? ", on red side" : ""}: ${order.map((c) => LABELS[c].name).join(", ")}, then scuttle crab.`}
          >
            <defs>
              <clipPath id="rift-square">
                <rect width={MAP} height={MAP} rx={CORNER} />
              </clipPath>
              <clipPath id="rift-token">
                <rect x="-29" y="-29" width="58" height="58" rx="7" />
              </clipPath>
              <radialGradient id="rift-light">
                <stop offset="0" stopColor="#000" />
                <stop offset="0.5" stopColor="#000" stopOpacity="0.9" />
                <stop offset="1" stopColor="#000" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="rift-edge" r="0.74">
                <stop offset="0.62" stopColor="#040a05" stopOpacity="0" />
                <stop offset="1" stopColor="#040a05" stopOpacity="0.7" />
              </radialGradient>
              {look === "open" && (
                <mask id="rift-melt" maskUnits="userSpaceOnUse" x="-14" y="-14" width="1052" height="1052">
                  <filter id="rift-soft" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="42" />
                  </filter>
                  <rect x="96" y="96" width="832" height="832" rx="230" fill="#fff" filter="url(#rift-soft)" />
                </mask>
              )}
              <mask id="rift-fog" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
                <rect width="1024" height="1024" fill="#fff" />
                {order.map((camp) => (
                  <circle
                    key={camp}
                    data-camp-light
                    cx={at[camp][0]}
                    cy={at[camp][1]}
                    r="112"
                    fill="url(#rift-light)"
                    style={{ opacity: 0, transition: "opacity 0.6s" }}
                  />
                ))}
                <circle data-light cx={first[0]} cy={first[1]} r="190" fill="url(#rift-light)" />
              </mask>
            </defs>

            <g clipPath="url(#rift-square)" mask={look === "open" ? "url(#rift-melt)" : undefined}>
              <image href="/rift.webp" width="1024" height="1024" />
              {(["blue", "red"] as const).map((side) =>
                TURRETS[side].map((turret) => {
                  const [x, y] = toMap(turret)
                  return (
                    <rect
                      key={turret.join()}
                      x={(x - 8).toFixed(1)}
                      y={(y - 8).toFixed(1)}
                      width="16"
                      height="16"
                      rx="3"
                      strokeWidth="3"
                      className={side === "blue" ? "fill-[#6cb4f0] stroke-[#0d2b47]" : "fill-[#ee7a70] stroke-[#471310]"}
                    />
                  )
                }),
              )}
              <rect width="1024" height="1024" fill="#040c06" opacity="0.56" mask="url(#rift-fog)" />
              {look !== "open" && <rect width="1024" height="1024" fill="url(#rift-edge)" />}
            </g>

            <path d={FRAME} fill="none" strokeWidth="7" className="rift-frame stroke-gray-200" />
            <path
              data-rim
              d={FRAME}
              fill="none"
              strokeWidth="7"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset="1"
              className="rift-frame stroke-brush"
            />

            <path d={trail(start)} fill="none" stroke="#040c06" strokeOpacity="0.35" strokeWidth="13" strokeLinejoin="round" strokeLinecap="round" />
            <path d={trail(start)} fill="none" stroke="#e4f5c4" strokeOpacity="0.28" strokeWidth="4" strokeLinejoin="round" strokeDasharray="2 12" strokeLinecap="round" />
            <path
              data-trail
              d={trail(start)}
              pathLength={1}
              fill="none"
              strokeWidth="7"
              strokeDasharray="1"
              strokeDashoffset="1"
              strokeLinejoin="round"
              className="stroke-rift-path"
            />

            <g data-scuttle data-state="next" className="rift-stop rift-stand" style={{ transformOrigin: `${end[0]}px ${end[1]}px` }}>
              <rect x={end[0] - 14} y={end[1] - 14} width="28" height="28" rx="5" />
              <text x={end[0]} y={end[1] - 46} textAnchor="middle" className="rift-label">
                Scuttle
              </text>
            </g>
            {order.map((camp, i) => {
              const [x, y] = at[camp]
              const label = { ...LABELS[camp], ...ROUTES[start].labels?.[camp] }
              // Standing up on the board stretches the gap to a label under its camp.
              const dy = look === "board" && label.dy > 20 ? label.dy * 0.82 : label.dy
              return (
                <g key={camp} data-camp data-state="next" className="rift-stop rift-stand" style={{ transformOrigin: `${x}px ${y}px` }}>
                  <rect x={x - 20} y={y - 20} width="40" height="40" rx="7" />
                  <text x={x} y={y + 8} textAnchor="middle" className="rift-number">
                    {i + 1}
                  </text>
                  <text x={x + label.dx} y={y + dy} textAnchor={label.anchor} className="rift-label">
                    {label.name}
                  </text>
                </g>
              )
            })}

            <g data-token transform={`translate(${first.join(" ")})`}>
              <g className="rift-stand" style={{ transformOrigin: "0px 34px" }}>
                <rect x="-44" y="-44" width="88" height="88" rx="14" className="rift-pulse fill-rift-path" />
                <rect x="-34" y="-34" width="68" height="68" rx="11" className="fill-rift-path" />
                <image
                  href={portraitUrl(jungler.id)}
                  x="-33"
                  y="-33"
                  width="66"
                  height="66"
                  clipPath="url(#rift-token)"
                  preserveAspectRatio="xMidYMid slice"
                />
              </g>
            </g>
          </svg>
        </div>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause the clear" : "Play the clear"}
          className="absolute bottom-[4%] right-[4%] flex h-10 w-10 items-center justify-center rounded-lg border bg-paper/70 text-gray-700 backdrop-blur transition-colors hover:text-gray-900 motion-reduce:hidden"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      </div>

      {!(champion && route) && (
        <figcaption className="flex flex-wrap items-center justify-center gap-3">
          {!champion && (
            <p className="w-full text-center text-sm text-gray-500">
              A full first clear.{" "}
              <Link
                href={`/guides/${championSlug(jungler.id)}`}
                className="text-gray-900 underline decoration-gray-300 underline-offset-4 transition-colors hover:text-brushink hover:decoration-brush"
              >
                Read the {jungler.name} guide
              </Link>
            </p>
          )}
          {!champion && (
            <div role="group" aria-label="Jungler on the map" className="flex gap-1 rounded-lg border bg-paper/70 p-1 backdrop-blur">
              {JUNGLERS.map((j) => (
                <button
                  key={j.id}
                  type="button"
                  aria-label={j.name}
                  aria-pressed={j.id === jungler.id}
                  onClick={() => setJungler(j)}
                  className={cn(
                    tall,
                    "h-8 w-8 rounded transition",
                    j.id === jungler.id ? "ring-2 ring-brush" : "opacity-50 grayscale hover:opacity-100 hover:grayscale-0",
                  )}
                >
                  <span className="block overflow-hidden rounded">
                    <Image src={portraitUrl(j.id)} alt="" width={32} height={32} className="scale-[1.14]" />
                  </span>
                </button>
              ))}
            </div>
          )}
          {!route && (
            <Segmented
              label="Where the clear starts"
              value={start}
              onChange={(v) => {
                clock.current = 0
                setStart(v)
              }}
              options={[
                { value: "blue", label: "Blue start" },
                { value: "red", label: "Red start" },
              ]}
            />
          )}
        </figcaption>
      )}
    </figure>
  )
}
