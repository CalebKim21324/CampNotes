"use client"

import { useRef, useState } from "react"
import Image from "next/image"

import css from "@/components/home/players-stage.module.css"
import Portrait from "@/components/portrait"
import RankEmblem from "@/components/rank-emblem"
import type { Honour, Picture, Server } from "@/lib/players"
import { cn } from "@/lib/utils"

interface Player {
  name: string
  group: "pro" | "stream"
  team: string
  about: string
  honours: Honour[]
  picture: Picture
  art: string
  champions: { id: string; name: string }[]
  channel: string
  site: string
}

const GROUPS = [
  { id: "pro", title: "Pros" },
  { id: "stream", title: "Streamers" },
]

/** What they won it at: the event's name on a gold plaque, or for a rank 1 the Challenger emblem with the server's flag. */
function Won({ honour }: { honour: Honour }) {
  const box = "flex h-8 w-[3.5rem] shrink-0 items-center justify-center"
  if ("server" in honour)
    return (
      <span className={box}>
        <span className="relative">
          <RankEmblem tier="challenger" alt="" className="w-[46px] max-w-none" />
          <Flag of={honour.server} />
        </span>
      </span>
    )
  return (
    <span
      className={cn(
        box,
        "rounded-md bg-gradient-to-b from-[#f2c14e]/40 to-[#f2c14e]/20 font-display text-xs font-bold tracking-wide text-[#6b4700] shadow-[inset_0_0_0_1px_rgb(201_138_20/0.55)] dark:from-[#f2c14e]/[0.16] dark:to-[#f2c14e]/[0.05] dark:text-[#ffdf8f] dark:shadow-[inset_0_0_0_1px_rgb(242_193_78/0.4)]",
      )}
    >
      {honour.event}
    </span>
  )
}

function Flag({ of }: { of: Server }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="absolute -bottom-0.5 -right-1 h-[15px] w-[15px] rounded-full ring-2 ring-paper dark:ring-[#0b0e0c]">
      {of === "KR" && (
        <>
          <path fill="#fff" d="M0 0h20v20H0z" />
          <g transform="rotate(-34 10 10)">
            <path fill="#cd2e3a" d="M5 10a5 5 0 0 1 10 0z" />
            <path fill="#0047a0" d="M5 10a5 5 0 0 0 10 0z" />
            <circle cx="7.5" cy="10" r="2.5" fill="#cd2e3a" />
            <circle cx="12.5" cy="10" r="2.5" fill="#0047a0" />
          </g>
        </>
      )}
      {of === "NA" && (
        <>
          <path fill="#fff" d="M0 0h20v20H0z" />
          <path stroke="#b22234" strokeWidth="2.86" d="M0 1.43h20M0 7.14h20M0 12.86h20M0 18.57h20" />
          <path fill="#3c3b6e" d="M0 0h11v10H0z" />
          <path fill="#fff" d="M4.5 3.4h1.2v1.2H4.5zM7.6 3.4h1.2v1.2H7.6zM3 6.2h1.2v1.2H3zM6 6.2h1.2v1.2H6zM8.8 6.2H10v1.2H8.8z" />
        </>
      )}
      {of === "EUW" && (
        <>
          <path fill="#039" d="M0 0h20v20H0z" />
          <circle cx="10" cy="10" r="5.6" fill="none" stroke="#fc0" strokeWidth="2" strokeDasharray="1.5 2.9" />
        </>
      )}
    </svg>
  )
}

/**
 * The players as a lineup: their names down the side, and whoever is pointed at comes up in a frame in front of their champion, with
 * everything they've won stacked beside them. The arrow keys move through the names. On phones, their faces pick instead.
 */
export default function PlayersStage({ players, children }: { players: Player[]; children: React.ReactNode }) {
  const [on, setOn] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  function move(e: React.KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const next = (on + step + players.length) % players.length
    setOn(next)
    tabs.current[next]?.focus()
  }

  return (
    // Like the S tier: the champion melts into a dark page, and is a picture of its own on a light one.
    <div className="relative isolate mx-auto w-full text-ink">
      <div className="relative mx-auto grid w-full max-w-[76rem] px-5 py-7 sm:px-8 md:min-h-[430px] md:grid-cols-[11.5rem_minmax(0,1fr)_16rem] md:gap-x-5 md:py-0 lg:grid-cols-[15rem_minmax(0,1fr)_18rem] lg:gap-x-8">
        <div className="z-10 flex flex-col md:justify-between md:gap-6 md:py-6">
          <div>{children}</div>
          <div role="tablist" aria-label="Junglers" onKeyDown={move} className="mt-5 grid grid-cols-3 gap-1.5 md:mt-0 md:block md:max-w-[12.5rem]">
            {players.map((p, i) => (
              <div key={p.name} role="presentation" className="contents md:block">
                {players[i - 1]?.group !== p.group && (
                  <p className={cn("hidden text-xs text-gray-500 md:block", i > 0 && "mt-3.5")}>{GROUPS.find((g) => g.id === p.group)!.title}</p>
                )}
                <button
                  ref={(el) => {
                    tabs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`player-${i}`}
                  aria-selected={i === on}
                  aria-controls={`player-panel-${i}`}
                  tabIndex={i === on ? 0 : -1}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)}
                  onFocus={() => setOn(i)}
                  onClick={() => setOn(i)}
                  className={cn(css.pick, i === on && css.lit, "group flex h-10 min-w-0 items-center gap-1.5 rounded-lg p-1 text-left max-[389px]:gap-1 max-[389px]:pr-0 md:mt-1.5 md:h-auto md:w-full md:gap-2.5 md:p-1 md:pr-2.5")}
                >
                  <span className={cn(css.face, "relative block h-7 w-7 shrink-0 overflow-hidden rounded-md bg-gray-100 dark:bg-white/10 max-[389px]:h-6 max-[389px]:w-6 max-[350px]:hidden md:h-8 md:w-8")}>
                    <Image
                      src={p.picture.src}
                      alt=""
                      fill
                      sizes="140px"
                      className={cn("object-cover object-top", p.picture.cutout && (p.picture.width > p.picture.height ? "origin-[50%_12%] scale-[1.45]" : "origin-[62%_0%] scale-[1.7]"))}
                    />
                  </span>
                  <span className="min-w-0 flex-1 truncate font-display text-xs font-semibold leading-tight tracking-tight max-[389px]:tracking-tighter max-[350px]:text-center sm:text-[13px] md:text-base">{p.name}</span>
                  <svg aria-hidden viewBox="0 0 16 16" className={cn(css.arrow, "hidden h-3.5 w-3.5 shrink-0 md:block")} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m6 3 5 5-5 5" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="dark relative mt-3 h-52 overflow-hidden rounded-xl text-ink md:my-6 md:h-auto md:rounded-2xl dark:md:static dark:md:my-0 dark:md:overflow-visible dark:md:rounded-none" aria-hidden>
          <div className={cn(css.art, "absolute inset-0 -z-10 overflow-hidden md:inset-y-0 md:left-[20%] md:right-[14%] lg:left-[16%] lg:right-[4%]")}>
            {players.map((p, i) => (
              <Image key={p.name} src={p.art} alt="" fill sizes="1280px" className={cn(css.splash, i === on && css.shown, "object-cover object-[50%_20%]")} />
            ))}
          </div>
          <div className="absolute inset-0 md:relative md:h-full">
            {players.map((p, i) => (
              <div key={p.name} className={cn(css.player, i === on && css.here, "absolute inset-x-4 bottom-4 flex items-end gap-3.5 md:inset-x-0 md:bottom-9 md:gap-4 lg:bottom-11 lg:left-4 lg:gap-5")}>
                <span className={cn(css.frame, "relative h-28 w-28 shrink-0 overflow-hidden rounded-xl max-[350px]:h-24 max-[350px]:w-24 md:h-32 md:w-32 lg:h-44 lg:w-44")}>
                  {/* With some room above their hair, when they're cut out. */}
                  <span className={cn("absolute inset-0", p.picture.cutout && "top-[8%]")}>
                    <Image src={p.picture.src} alt="" fill sizes="600px" className="object-cover object-top" />
                  </span>
                </span>
                <span className="min-w-0 pb-1 lg:pb-2">
                  <span className="block font-display text-xl font-semibold leading-tight tracking-tight text-gray-900 lg:text-2xl">{p.name}</span>
                  <span className="mt-0.5 block text-sm text-gray-700">{p.team}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="z-10 grid grid-cols-[minmax(0,1fr)] md:py-6">
          {players.map((p, i) => (
            <div
              key={p.name}
              role="tabpanel"
              id={`player-panel-${i}`}
              aria-labelledby={`player-${i}`}
              inert={i !== on}
              className={cn(css.panel, i === on && css.open, "col-start-1 row-start-1 flex flex-col md:justify-center")}
            >
              {/* Seen next to their picture instead. */}
              <h3 className="sr-only">
                {p.name}, {p.team}
              </h3>
              <ul className="mt-3 divide-y divide-gray-200 border-y border-gray-200 dark:divide-white/10 dark:border-white/10" aria-label={`What ${p.name} has won`}>
                {p.honours.map((h, n) => (
                  <li key={n} className={cn(css.row, "flex items-center gap-3 py-2")} style={{ "--i": n } as React.CSSProperties}>
                    <Won honour={h} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold leading-snug text-gray-900">{h.title}</span>
                      <span className="block text-xs text-gray-500">{h.note}</span>
                    </span>
                    {h.times && <span className="font-display text-base font-semibold tabular-nums text-[#8a5a05] dark:text-[#f0c764]">{h.times}x</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] leading-relaxed text-gray-600">{p.about}</p>
              <div className="mt-4 flex items-center justify-between gap-2.5">
                <ul className="flex gap-1.5 md:max-lg:[&>:nth-child(4)]:hidden" aria-label={`${p.name}'s favorite champions`}>
                  {p.champions.map((c) => (
                    <li key={c.id} title={c.name}>
                      <span className="sr-only">{c.name}</span>
                      <Portrait id={c.id} size={30} />
                    </li>
                  ))}
                </ul>
                <a href={p.channel} className="press inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-lg border bg-paper/60 px-3.5 text-[13px] font-medium text-gray-900 transition-colors hover:bg-gray-100">
                  Watch on {p.site}
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
