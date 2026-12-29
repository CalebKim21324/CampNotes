"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"

import ClassTag from "@/components/class-tag"
import css from "@/components/home/s-tier.module.css"
import type { Archetype } from "@/lib/archetypes"
import { splashUrl } from "@/lib/champions"
import { cn } from "@/lib/utils"

export interface Pick {
  id: string
  name: string
  slug: string
  winRate: number
  pickRate: number
  banRate: number
  archetype: Archetype
}

/** The word that matters most in a heading: in gold, with a stroke of the same gold drawn under it. */
export function Gold({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative mr-[0.08em] inline-block whitespace-nowrap">
      <span className={css.gold}>{children}</span>
      <svg aria-hidden viewBox="0 0 100 10" preserveAspectRatio="none" className={cn(css.stroke, "absolute -left-[2%] top-[90%] h-[0.3em] w-[106%]")}>
        <path d="M0 7 C24 2.6 62 .8 100 2.6 C72 3.6 36 5.4 13 9 C8 9.8 1 9.2 0 7Z" />
      </svg>
    </span>
  )
}

const pct = (n: number) => `${n.toFixed(1)}%`

/**
 * The S tier as a champion select: one champion's splash art fills the stage, and the row under it picks who's on. Hovering
 * or tabbing to one shows it, and clicking opens its page. Phones get the same champions as cards to swipe through.
 */
export default function STier({ champions, children }: { champions: Pick[]; children: React.ReactNode }) {
  const [on, setOn] = useState(0)
  const c = champions[on]
  return (
    <>
      <div className="wide md:hidden">{children}</div>
      <ul className="mt-7 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:hidden">
        {champions.map((p) => (
          <li key={p.id} className="w-[76vw] max-w-[310px] shrink-0 snap-start">
            <Link href={`/champions/${p.slug}`} className="group relative block h-[380px] overflow-hidden rounded-xl bg-rift-deep text-white">
              <Image src={splashUrl(p.id)} alt="" fill sizes="700px" className="object-cover object-[50%_20%]" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 flex flex-col p-5">
                <ClassTag archetype={p.archetype} height={19} className="dark mb-2.5 self-start" />
                <span className="font-display text-3xl font-semibold tracking-tight">{p.name}</span>
                <span className="mt-1.5 text-balance text-sm tabular-nums text-white/85">
                  Wins {pct(p.winRate)}, picked {pct(p.pickRate)}, banned {pct(p.banRate)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* The art needs the dark: it melts into a dark page, and on a light one it's a dark panel. */}
      <div className="dark relative isolate mx-auto hidden w-[calc(100%-4rem)] max-w-[72rem] overflow-hidden rounded-2xl bg-[#0b0e0c] py-3 text-ink dark:w-full dark:max-w-none dark:overflow-visible dark:rounded-none dark:bg-transparent dark:py-0 md:block">
        <div aria-hidden className={cn(css.art, "absolute inset-y-0 right-0 -z-10 w-[86%] overflow-hidden xl:w-[78%]")}>
          {champions.map((p, i) => (
            <Image key={p.id} src={splashUrl(p.id)} alt="" fill sizes="1280px" className={cn(css.splash, i === on && css.on, "object-cover object-[50%_18%]")} />
          ))}
        </div>
        <div className="wide flex min-h-[480px] flex-col justify-between gap-12 pb-4 pt-6">
          <div className="max-w-sm">{children}</div>
          <div>
            {/* A new key on every change, so the name comes in again. */}
            <div key={c.id} className={css.name}>
              <ClassTag archetype={c.archetype} height={21} />
              <p className="mt-3 font-display text-4xl font-semibold leading-none tracking-tighter text-gray-900 lg:text-[3.25rem]">{c.name}</p>
              <p className="mt-3.5 flex flex-wrap gap-x-6 gap-y-1 tabular-nums text-gray-600">
                {[
                  [pct(c.winRate), "win rate"],
                  [pct(c.pickRate), "picked"],
                  [pct(c.banRate), "banned"],
                ].map(([n, what]) => (
                  <span key={what}>
                    <span className="font-semibold text-gray-900">{n}</span> {what}
                  </span>
                ))}
              </p>
            </div>
            <ul className="mt-8 grid grid-cols-6 gap-3">
              {champions.map((p, i) => (
                <li key={p.id}>
                  <Link
                    href={`/champions/${p.slug}`}
                    onPointerEnter={() => setOn(i)}
                    onFocus={() => setOn(i)}
                    className={cn(css.pick, i === on && css.picked, "group relative block h-24 overflow-hidden rounded-lg bg-rift-deep text-white")}
                  >
                    <Image src={splashUrl(p.id)} alt="" fill sizes="190px" className="object-cover object-[50%_18%]" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                    <span className="absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-2 px-3 pb-2.5">
                      <span className="truncate text-sm font-semibold">{p.name}</span>
                      <span className="text-sm tabular-nums text-white/80 max-lg:sr-only">{pct(p.winRate)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  )
}
