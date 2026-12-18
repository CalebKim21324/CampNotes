"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { ArrowDown, ArrowUp } from "lucide-react"

import ItemIcon from "@/components/item-icon"
import Logo from "@/components/logo"
import Portrait from "@/components/portrait"
import Segmented from "@/components/segmented"
import { TIERS, type Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

export interface BoardChampion {
  id: string
  name: string
  slug: string
  role: string
  tier: Tier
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
  champions: BoardChampion[]
}

const CLASSES = [
  { tag: "Fighter", label: "Fighters" },
  { tag: "Assassin", label: "Assassins" },
  { tag: "Tank", label: "Tanks" },
  { tag: "Mage", label: "Mages" },
  { tag: "Marksman", label: "Marksmen" },
]

// Portraits shrink down the tiers, so the board reads at a glance.
const SIZES: Record<Tier, number> = { S: 104, A: 84, B: 76, C: 68, D: 62 }

export default function TierBoard({ slices, decimals }: { slices: BoardSlice[]; decimals: number }) {
  const [key, setKey] = useState(slices[0].key)
  const [view, setView] = useState<"tiers" | "table">("tiers")
  const [role, setRole] = useState("All")
  const slice = slices.find((s) => s.key === key)!
  const champions = role === "All" ? slice.champions : slice.champions.filter((c) => c.role === role)

  return (
    <div className="mt-8">
      <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {slices.length > 1 && (
          <Segmented
            label="Games included"
            value={key}
            onChange={(k) => {
              setKey(k)
              setRole("All")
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
        <Segmented
          label="Class"
          value={role}
          onChange={setRole}
          options={[
            { value: "All", label: "All classes" },
            ...CLASSES.filter(({ tag }) => slice.champions.some((c) => c.role === tag)).map(({ tag, label }) => ({ value: tag, label })),
          ]}
        />
      </div>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-gray-500">
        {slice.caption}
        {view === "tiers" && " The green border shows how often a champion is picked or banned."}
      </p>

      {view === "tiers" ? (
        <Tiers key={`${key}${role}`} champions={champions} decimals={decimals} />
      ) : (
        <Table champions={champions} />
      )}
    </div>
  )
}

function Tiers({ champions, decimals }: { champions: BoardChampion[]; decimals: number }) {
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
            <h2 className={cn("text-4xl leading-none sm:text-7xl", top && "text-brushink")}>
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
                      {c.hasGuide && (
                        <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded border-2 border-paper bg-brushink text-paper">
                          <Logo className="h-3 w-3" />
                          <span className="sr-only">Has a guide</span>
                        </span>
                      )}
                    </span>
                    <span className="mt-2.5 max-w-[104px] text-sm font-medium leading-tight text-gray-900 underline-offset-4 group-hover:underline sm:max-w-none sm:whitespace-nowrap">
                      {c.name}
                    </span>
                    <span className="mt-0.5 text-xs tabular-nums text-gray-500">{c.winRate.toFixed(decimals)}% won</span>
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

function Table({ champions }: { champions: BoardChampion[] }) {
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
                </Link>
              </td>
              <td
                className={cn(
                  "px-3 font-display text-base font-bold",
                  c.tier === "S" ? "text-brushink" : "text-gray-900",
                )}
              >
                {c.tier}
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
