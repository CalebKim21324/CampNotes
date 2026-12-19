"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp } from "lucide-react"

import ClassTag from "@/components/class-tag"
import ItemIcon from "@/components/item-icon"
import Logo from "@/components/logo"
import Portrait from "@/components/portrait"
import Segmented from "@/components/segmented"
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

// Portraits shrink down the tiers, so the board reads at a glance.
const SIZES: Record<Tier, number> = { S: 104, A: 84, B: 76, C: 68, D: 62 }

export default function TierBoard({ slices, decimals }: { slices: BoardSlice[]; decimals: number }) {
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
    <div className="mt-8">
      <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {slices.length > 1 && (
          <Segmented
            label="Games included"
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
          value={view}
          onChange={setView}
          options={[
            { value: "tiers", label: "Tiers" },
            { value: "table", label: "Table" },
          ]}
        />
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-500">
        {slice.caption}
        {view === "tiers" && " The green border shows how often a champion is picked or banned."}
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-3">
        <ul className="contents" aria-label="Filter by class">
          {legend.map((a) => {
            const k = kindKey(a)
            const on = only === k
            return (
              <li key={k} className="flex">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setOnly(on ? null : k)}
                  className={cn(
                    "press flex rounded-[3px] transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brush",
                    only && !on ? "opacity-30 hover:opacity-70" : "hover:opacity-80",
                  )}
                >
                  <ClassTag archetype={a} height={17} withDamage />
                </button>
              </li>
            )
          })}
        </ul>
        {only ? (
          <button type="button" onClick={() => setOnly(null)} className="text-xs font-medium text-gray-900 underline underline-offset-4">
            Show all
          </button>
        ) : (
          <span className="text-xs text-gray-400 max-sm:hidden">Pick a class to filter</span>
        )}
      </div>

      {view === "tiers" ? (
        <Tiers key={`${key}${only}`} champions={champions} decimals={decimals} lastPatch={slice.lastPatch} />
      ) : (
        <Table champions={champions} lastPatch={slice.lastPatch} />
      )}
    </div>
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
    <div className="mt-8 space-y-3">
      {TIERS.map((tier) => {
        const row = champions.filter((c) => c.tier === tier)
        if (!row.length) return null
        const top = tier === "S"
        return (
          <section
            key={tier}
            className={cn(
              "grid grid-cols-[34px_minmax(0,1fr)] items-start gap-x-3 rounded-xl border px-4 py-6 backdrop-blur-[2px] sm:grid-cols-[76px_minmax(0,1fr)] sm:gap-x-6 sm:px-9 sm:py-8",
              top ? "border-brush/40 bg-brush/10" : "bg-paper/60",
            )}
          >
            <h2 className={cn("text-4xl leading-none sm:text-[3.5rem]", top && "text-brushink")}>
              {tier}
              <span className="sr-only"> tier</span>
            </h2>
            {/* Even columns, so every champion in a row lines up. A to D share one width and line up with each other too;
                long names like Nunu & Willump spill a little into the gap rather than widen their column. */}
            <ul
              className={cn(
                "grid grid-cols-3 gap-x-1 gap-y-6 sm:gap-x-3",
                top ? "sm:grid-cols-[repeat(auto-fill,minmax(116px,1fr))]" : "sm:grid-cols-[repeat(auto-fill,minmax(96px,1fr))]",
              )}
            >
              {row.map((c) => (
                <li key={c.id} className="min-w-0">
                  <Link href={`/champions/${c.slug}`} className="group flex flex-col items-center text-center sm:px-1.5">
                    <span className="relative">
                      <Portrait id={c.id} size={SIZES[tier]} ring={c.presence} index={index++} className="max-sm:[zoom:0.74]" />
                      <ClassTag
                        archetype={c.archetype}
                        height={top ? 19 : 17}
                        onArt
                        className="absolute -bottom-1.5 -right-2.5 max-sm:[zoom:0.8]"
                      />
                      {c.hasGuide && (
                        <span className="absolute -left-1 -top-1 flex h-6 w-6 items-center justify-center rounded border-2 border-paper bg-brushink text-paper max-sm:[zoom:0.8]">
                          <Logo className="h-3 w-3" />
                          <span className="sr-only">Has a guide</span>
                        </span>
                      )}
                    </span>
                    <span className="mt-2.5 max-w-[104px] text-sm font-medium leading-tight text-gray-900 underline-offset-4 group-hover:underline sm:max-w-none sm:whitespace-nowrap">
                      {c.name}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs tabular-nums text-gray-500">
                      {c.winRate.toFixed(decimals)}% WR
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
const columns: { key: SortKey; label: string }[] = [
  { key: "tier", label: "Tier" },
  { key: "winRate", label: "Win rate" },
  { key: "games", label: "Games" },
  { key: "pickRate", label: "Picked" },
  { key: "banRate", label: "Banned" },
]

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
    <div className="mt-8 overflow-x-auto rounded-xl border bg-paper/70 px-4 pb-2 backdrop-blur-[2px] sm:px-8">
      <table className={cn("w-full text-sm tabular-nums", hasItems ? "min-w-[680px]" : "min-w-[560px]")}>
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th scope="col" className="py-4 pr-4 font-normal">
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
                  className="px-3 py-4 font-normal"
                >
                  <button
                    type="button"
                    onClick={() => setSort({ key: col.key, desc: active ? !sort.desc : true })}
                    className={cn(
                      "inline-flex items-center gap-1 hover:text-gray-900",
                      active && "font-medium text-gray-900",
                    )}
                  >
                    {col.label}
                    <Arrow className={cn("h-3.5 w-3.5", !active && "invisible")} />
                  </button>
                </th>
              )
            })}
            {hasItems && (
              <th scope="col" className="py-4 pl-3 font-normal">
                Most built
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((c) => (
            <tr key={c.id}>
              <td className="py-3 pr-4">
                <Link
                  href={`/champions/${c.slug}`}
                  className="group flex items-center gap-3 font-medium text-gray-900 underline-offset-4 hover:underline"
                >
                  <Portrait id={c.id} size={40} />
                  {c.name}
                  <ClassTag archetype={c.archetype} height={18} />
                </Link>
              </td>
              <td
                className={cn(
                  "px-3 font-display text-base font-semibold",
                  c.tier === "S" ? "text-brushink" : "text-gray-900",
                )}
              >
                <span className="flex items-center gap-2">
                  {c.tier}
                  <span className="font-sans">
                    <Move c={c} lastPatch={lastPatch} />
                  </span>
                </span>
              </td>
              <td className="px-3">{c.winRate.toFixed(1)}%</td>
              <td className="px-3">{c.games.toLocaleString("en-US")}</td>
              <td className="px-3">{c.pickRate.toFixed(1)}%</td>
              <td className="px-3">{c.banRate.toFixed(1)}%</td>
              {hasItems && (
                <td className="pl-3">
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
