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

const pct = (n: number) => `${n.toFixed(1)}%`

/**
 * The S tier as a champion select: one champion's splash art fills the stage, and the row under it picks who's on. Hovering
 * or tabbing to one shows it, and clicking opens its page. Phones get the same champions as cards to swipe through, and `more`,
 * the way to the full list, after them.
 */
export default function STier({ champions, more, children }: { champions: Pick[]; more: React.ReactNode; children: React.ReactNode }) {
  const [on, setOn] = useState(0)
  const c = champions[on]
  return (
    <>
      <div className="wide md:hidden">{children}</div>
      <ul className="mt-6 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:hidden">
        {champions.map((p) => (
          <li key={p.id} className="w-[62vw] max-w-[250px] shrink-0 snap-start">
            <Link href={`/champions/${p.slug}`} className="group relative block h-[270px] overflow-hidden rounded-xl bg-rift-deep text-white">
              <Image src={splashUrl(p.id)} alt="" fill sizes="700px" className="object-cover object-[50%_20%]" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 flex flex-col p-4">
                <ClassTag archetype={p.archetype} height={17} className="dark mb-2 self-start" />
                <span className="font-display text-2xl font-semibold leading-tight tracking-tight">{p.name}</span>
                <span className="mt-1 text-[13px] leading-snug tabular-nums text-white/85">
                  <span className="font-semibold text-white">{pct(p.winRate)}</span> win rate
                  <span className="block">
                    {pct(p.pickRate)} picked, {pct(p.banRate)} banned
                  </span>
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="wide mt-5 md:hidden">{more}</div>

      {/*
       * The champion fills it from edge to edge, in light and dark. Their art covers the right, and its colors alone carry on
       * behind the text, so there's no empty black there.
       */}
      <div className="dark relative isolate hidden w-full overflow-hidden text-ink [--w:86%] md:block xl:[--w:78%]">
        <div aria-hidden className={cn(css.art, "absolute inset-0 -z-10 overflow-hidden bg-[#0b0e0c]")}>
          {champions.map((p, i) => (
            <div key={p.id} className={cn(css.splash, i === on && css.on, "absolute inset-0")}>
              {["right-[calc(var(--w)-24%)] -scale-x-100 blur-[56px]", "right-0 [mask-image:linear-gradient(to_right,transparent,#000_26%)]"].map((side) => (
                <span key={side} className={cn("absolute inset-y-0 w-[var(--w)]", side)}>
                  <Image src={splashUrl(p.id)} alt="" fill sizes="1280px" className="object-cover object-[50%_18%]" />
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className="wide flex min-h-[500px] flex-col justify-between gap-10 py-9">
          <div className="max-w-[17rem] lg:max-w-sm">
            {children}
            <div className="mt-5">{more}</div>
          </div>
          <div>
            {/* A new key on every change, so the name comes in again. */}
            <div key={c.id} className={css.name}>
              <ClassTag archetype={c.archetype} height={19} />
              <p className="mt-3 font-display text-4xl font-semibold leading-none tracking-tighter text-gray-900 lg:text-[2.75rem]">{c.name}</p>
              <p className="mt-3 flex flex-wrap gap-x-6 gap-y-1 tabular-nums text-gray-600">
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
            <ul className="mt-7 grid grid-cols-6 gap-3">
              {champions.map((p, i) => (
                <li key={p.id}>
                  <Link
                    href={`/champions/${p.slug}`}
                    onPointerEnter={() => setOn(i)}
                    onFocus={() => setOn(i)}
                    className={cn(css.pick, i === on && css.picked, "group relative block h-20 overflow-hidden rounded-lg bg-rift-deep text-white")}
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
