"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp } from "lucide-react"

import ClassTag from "@/components/class-tag"
import ItemIcon from "@/components/item-icon"
import Portrait from "@/components/portrait"
import Segmented from "@/components/segmented"
import { switchFit } from "@/components/tier-queue"
import { KINDS, type Archetype } from "@/lib/archetypes"
import { TIERS, type Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

export interface BoardChampion {
  id: string
  name: string
  slug: string
  archetype: Archetype
  tier: Tier
  /** Tier on the patch before: null if it wasn't listed then, missing if there's no patch to compare with. */
  lastTier?: Tier | null
  games: number
  winRate: number
  pickRate: number
  banRate: number
  presence: number
  hasGuide: boolean
  items?: { id: string; name: string }[]
}

export interface BoardSlice {
  key: string
  label: string
  caption: string
  /** The patch lastTier comes from. */
  lastPatch?: string
  champions: BoardChampion[]
}

const kindKey = (a: Archetype) => `${a.kind}${a.damage ?? ""}`

// Portraits shrink a little down the tiers, so the board reads at a glance. On phones they're all one size (PHONE).
const SIZES: Record<Tier, number> = { S: 92, A: 76, B: 72, C: 68, D: 64 }
const PHONE = 54

/** The tier list with its switches. `queue` is the solo queue or pro play switch, which leads them. */
export default function TierBoard({ slices, decimals, queue }: { slices: BoardSlice[]; decimals: number; queue: React.ReactNode }) {
  const [key, setKey] = useState(slices[0].key)
  const [view, setView] = useState<"tiers" | "table">("tiers")
  // The class key doubles as the filter: one badge per class and damage type on this list.
  const [only, setOnly] = useState<string | null>(null)
  const slice = slices.find((s) => s.key === key)!
  const champions = only ? slice.champions.filter((c) => kindKey(c.archetype) === only) : slice.champions
  const legend = [...new Map(slice.champions.map((c) => [kindKey(c.archetype), c.archetype])).values()].sort(
    (a, b) => KINDS.findIndex((k) => k.kind === a.kind) - KINDS.findIndex((k) => k.kind === b.kind) || (a.damage ?? "").localeCompare(b.damage ?? ""),
  )

  return (
    <div className="mt-5 sm:mt-7">
      {/* Phones keep the queue and the view on the first row; the games included come under them. */}
      <div className="flex flex-wrap gap-2 sm:gap-3">
        {queue}
        {slices.length > 1 && (
          <Segmented
            label="Games included"
            className={cn(switchFit, "max-md:order-last")}
            value={key}
            onChange={(k) => {
              setKey(k)
              setOnly(null)
            }}
            options={slices.map((s) => ({ value: s.key, label: s.label }))}
          />
        )}
        <Segmented
          label="View"
          className={cn(switchFit, "sm:ml-auto")}
          value={view}
          onChange={setView}
          options={[
            { value: "tiers", label: "Tiers" },
            { value: "table", label: "Table" },
          ]}
        />
      </div>
      <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-gray-500">
        {slice.caption}
        {view === "tiers" && slice.champions.some((c) => c.hasGuide) && (
          <span className="mt-1 block">
            <span className="whitespace-nowrap">
              A <GuideMark className="inline-flex h-4 w-4 rounded-[3px] align-text-bottom" label="leaf" /> marks
            </span>{" "}
            a champion with a guide.
          </span>
        )}
      </p>
      {/* Each badge can be tapped 40px tall: the space between the rows belongs to them. On phones they're one row to swipe through. */}
      <div className="mt-2 flex items-center [scrollbar-width:none] max-sm:-mx-5 max-sm:overflow-x-auto max-sm:px-3.5 sm:-mx-1.5 sm:flex-wrap">
        {/* "Clear" takes the place of "Filter", so nothing moves when a class is picked. */}
        <span className="grid shrink-0 items-center text-sm [&>*]:[grid-area:1/1]">
          <span className={cn("px-1.5 text-gray-500", only && "invisible")}>Filter</span>
          <button
            type="button"
            onClick={() => setOnly(null)}
            aria-label="Clear filter"
            className={cn("h-10 px-1.5 font-medium text-gray-900 underline underline-offset-4", !only && "invisible")}
          >
            Clear
          </button>
        </span>
        <ul className="contents" aria-label="Filter by class">
          {legend.map((a) => {
            const k = kindKey(a)
            const on = only === k
            return (
              <li key={k} className="flex shrink-0">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setOnly(on ? null : k)}
                  className={cn(
                    "press flex h-10 shrink-0 items-center rounded px-1.5 transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brush",
                    only && !on ? "opacity-30 hover:opacity-70" : "hover:opacity-80",
                  )}
                >
                  <ClassTag archetype={a} height={17} withDamage />
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {view === "tiers" ? (
        <Tiers key={`${key}${only}`} champions={champions} decimals={decimals} lastPatch={slice.lastPatch} />
      ) : (
        <Table champions={champions} lastPatch={slice.lastPatch} />
      )}
    </div>
  )
}

/** The leaf on champions with a guide. `label` is what screen readers hear. */
function GuideMark({ className, label }: { className?: string; label: string }) {
  return (
    <span className={cn("items-center justify-center bg-brushink text-paper", className)}>
      <svg viewBox="0 0 100 100" aria-hidden className="h-[66%] w-[66%]" fill="currentColor">
        <path d="M92 8C46 6 12 26 12 62c0 9 2 16 6 22 9-25 25-41 48-52-20 15-33 33-39 58 5 2 11 3 17 3 37 0 51-38 48-85Z" />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  )
}

/** How far a champion moved since the last patch: an up or down arrow, or "New" if it wasn't listed then. */
function Move({ c, lastPatch }: { c: BoardChampion; lastPatch?: string }) {
  if (c.lastTier === undefined || !lastPatch) return null
  if (c.lastTier === null) {
    return (
      <span title={`Not listed on patch ${lastPatch}`} className="font-tough text-[11px] uppercase leading-none tracking-[0.05em] text-brushink">
        New
      </span>
    )
  }
  const by = TIERS.indexOf(c.lastTier) - TIERS.indexOf(c.tier)
  if (!by) return null
  const words = `${by > 0 ? "Up" : "Down"} from ${c.lastTier} tier on patch ${lastPatch}`
  return (
    <span title={words} className={cn("inline-flex items-center gap-0.5 text-[11px] font-semibold leading-none", by > 0 ? "text-brushink" : "text-red-600 dark:text-red-400")}>
      <svg viewBox="0 0 10 8" className={cn("h-[7px] w-[9px] fill-current", by < 0 && "rotate-180")} aria-hidden>
        <path d="M5 0 10 8H0Z" />
      </svg>
      {Math.abs(by) > 1 && Math.abs(by)}
      <span className="sr-only">{words}</span>
    </span>
  )
}

function Tiers({ champions, decimals, lastPatch }: { champions: BoardChampion[]; decimals: number; lastPatch?: string }) {
  let index = 0
  return (
    <div className="mt-3 space-y-2.5 sm:mt-5 sm:space-y-3">
      {TIERS.map((tier) => {
        const row = champions.filter((c) => c.tier === tier)
        if (!row.length) return null
        const top = tier === "S"
        return (
          <section
            key={tier}
            className={cn(
              "grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-2.5 rounded-xl border px-3 py-4 backdrop-blur-[2px] sm:grid-cols-[60px_minmax(0,1fr)] sm:gap-x-6 sm:px-8 sm:py-7",
              top ? "border-brush/40 bg-brush/10" : "bg-paper/60",
            )}
          >
            <h2 className={cn("text-2xl leading-none sm:text-[2.5rem]", top && "text-brushink")}>
              {tier}
              <span className="sr-only"> tier</span>
            </h2>
            {/* Even columns, so every champion in a row lines up. A to D share one width and line up with each other too;
                long names like Nunu & Willump spill a little into the gap rather than widen their column. */}
            <ul
              className={cn(
                "grid grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-x-1 gap-y-4 sm:gap-x-3 sm:gap-y-6",
                top ? "sm:grid-cols-[repeat(auto-fill,minmax(108px,1fr))]" : "sm:grid-cols-[repeat(auto-fill,minmax(96px,1fr))]",
              )}
            >
              {row.map((c) => (
                <li key={c.id} className="min-w-0">
                  <Link href={`/champions/${c.slug}`} className="group flex flex-col items-center text-center sm:px-1.5">
                    <span className="relative" style={{ "--phone": PHONE / SIZES[tier] } as React.CSSProperties}>
                      <Portrait id={c.id} size={SIZES[tier]} ring={c.presence} index={index++} className="max-sm:[zoom:var(--phone)]" />
                      <ClassTag
                        archetype={c.archetype}
                        height={17}
                        onArt
                        className="absolute -bottom-1.5 -right-2.5 max-sm:-bottom-2 max-sm:-right-2.5 max-sm:[zoom:0.8]"
                      />
                      {c.hasGuide && (
                        <GuideMark label="Has a guide" className="absolute -left-1 -top-1 flex h-6 w-6 rounded border-2 border-paper max-sm:[zoom:0.8]" />
                      )}
                    </span>
                    <span className="mt-2 max-w-full text-xs font-medium leading-tight sm:mt-2.5 sm:text-sm sm:leading-tight text-gray-900 underline-offset-4 group-hover:underline sm:max-w-none sm:whitespace-nowrap">
                      {c.name}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1 text-xs tabular-nums text-gray-500 sm:gap-1.5">
                      <span>
                        {c.winRate.toFixed(decimals)}%<span className="max-sm:sr-only"> WR</span>
                      </span>
                      <Move c={c} lastPatch={lastPatch} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

type SortKey = "tier" | "games" | "winRate" | "pickRate" | "banRate"
/** Phones show the champion and the columns with a `phone` label, so the table fits without scrolling sideways. */
const columns: { key: SortKey; label: string; phone?: string }[] = [
  { key: "tier", label: "Tier", phone: "Tier" },
  { key: "winRate", label: "Win rate", phone: "WR" },
  { key: "games", label: "Games" },
  { key: "pickRate", label: "Picked", phone: "Picked" },
  { key: "banRate", label: "Banned" },
]
const cell = "px-1.5 md:px-3"

function Table({ champions, lastPatch }: { champions: BoardChampion[]; lastPatch?: string }) {
  // Champions arrive in rating order, which is also tier order.
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "tier", desc: true })
  const rows = useMemo(() => {
    const key = sort.key
    const sorted = key === "tier" ? [...champions] : [...champions].sort((a, b) => b[key] - a[key])
    return sort.desc ? sorted : sorted.reverse()
  }, [champions, sort])
  const hasItems = champions.some((c) => c.items)

  return (
    <div className="mt-4 overflow-x-auto rounded-xl border bg-paper/70 px-3 pb-2 backdrop-blur-[2px] sm:mt-5 sm:px-8">
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th scope="col" className="py-4 pr-1.5 font-normal md:pr-4">
              Champion
            </th>
            {columns.map((col) => {
              const active = sort.key === col.key
              const Arrow = sort.desc ? ArrowDown : ArrowUp
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}
                  className={cn(cell, "py-4 font-normal", !col.phone && "max-md:hidden")}
                >
                  <button
                    type="button"
                    onClick={() => setSort({ key: col.key, desc: active ? !sort.desc : true })}
                    className={cn(
                      "relative inline-flex items-center gap-0.5 text-left before:absolute before:-inset-x-1.5 before:-inset-y-2.5 hover:text-gray-900",
                      active && "font-medium text-gray-900",
                    )}
                  >
                    <span className="max-md:hidden">{col.label}</span>
                    <span className="md:hidden">{col.phone}</span>
                    <Arrow className={cn("h-3 w-3 shrink-0 md:h-3.5 md:w-3.5", !active && "invisible max-md:hidden")} />
                  </button>
                </th>
              )
            })}
            {hasItems && (
              <th scope="col" className="py-4 pl-3 font-normal max-lg:hidden">
                Most built
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((c) => (
            <tr key={c.id}>
              <td className="py-3 pr-1.5 md:pr-4">
                <Link
                  href={`/champions/${c.slug}`}
                  className="group flex items-center gap-2 font-medium text-gray-900 underline-offset-4 hover:underline md:gap-3"
                >
                  <Portrait id={c.id} size={40} className="max-md:[zoom:0.9]" />
                  <span className="flex items-center gap-3 max-md:flex-col max-md:items-start max-md:gap-1.5 max-md:leading-tight">
                    {c.name}
                    <ClassTag archetype={c.archetype} height={18} className="max-md:[zoom:0.8]" />
                  </span>
                </Link>
              </td>
              <td
                className={cn(
                  cell,
                  "font-display text-base font-semibold",
                  c.tier === "S" ? "text-brushink" : "text-gray-900",
                )}
              >
                <span className="flex items-center gap-1 md:gap-2">
                  {c.tier}
                  <span className="font-sans">
                    <Move c={c} lastPatch={lastPatch} />
                  </span>
                </span>
              </td>
              <td className={cell}>{c.winRate.toFixed(1)}%</td>
              <td className={cn(cell, "max-md:hidden")}>{c.games.toLocaleString("en-US")}</td>
              <td className={cell}>{c.pickRate.toFixed(1)}%</td>
              <td className={cn(cell, "max-md:hidden")}>{c.banRate.toFixed(1)}%</td>
              {hasItems && (
                <td className="pl-3 max-lg:hidden">
                  <span className="flex gap-1.5">
                    {c.items?.map((i) => (
                      <ItemIcon key={i.id} id={i.id} name={i.name} />
                    ))}
                  </span>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
