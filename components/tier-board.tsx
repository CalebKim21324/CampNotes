"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowDown, ArrowUp, Search, X } from "lucide-react"

import ClassTag, { ClassMark } from "@/components/class-tag"
import ItemIcon from "@/components/item-icon"
import Portrait from "@/components/portrait"
import TierLetter, { TIER_COLORS } from "@/components/tier-letter"
import Segmented from "@/components/segmented"
import { KINDS, type Archetype } from "@/lib/archetypes"
import { portraitUrl } from "@/lib/champions"
import { framePath } from "@/lib/frame"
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
  /** The caption on phones: just the games and the patch. */
  short: string
  /** Fewer games than this says too little for "highest win rate". */
  enough: number
  /** The patch lastTier comes from. */
  lastPatch?: string
  champions: BoardChampion[]
}

const kindKey = (a: Archetype) => `${a.kind}${a.damage ?? ""}`

/** "khazix" finds Kha'Zix. */
const letters = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "")

/** The tier list with its switches. `queue` is the solo queue or pro play switch, which leads them, `children` the page's title, and `news` what changed since the last patch. */
export default function TierBoard({ slices, decimals, queue, news, children }: { slices: BoardSlice[]; decimals: number; queue: React.ReactNode; news?: React.ReactNode; children: React.ReactNode }) {
  const [key, setKey] = useState(slices[0].key)
  const [view, setView] = useState<"tiers" | "table">("tiers")
  // The class key doubles as the filter: one badge per class and damage type on this list.
  const [only, setOnly] = useState<string | null>(null)
  const [find, setFind] = useState("")
  const slice = slices.find((s) => s.key === key)!
  const ranked = useMemo(() => slice.champions.map((c, i) => ({ ...c, place: i + 1 })), [slice])
  const champions = ranked.filter((c) => (!only || kindKey(c.archetype) === only) && letters(c.name).includes(letters(find)))
  const legend = [...new Map(slice.champions.map((c) => [kindKey(c.archetype), c.archetype])).values()].sort(
    (a, b) => KINDS.findIndex((k) => k.kind === a.kind) - KINDS.findIndex((k) => k.kind === b.kind) || (a.damage ?? "").localeCompare(b.damage ?? ""),
  )

  return (
    // On phones the list comes first, and what changed since the last patch after it.
    <div className="max-sm:flex max-sm:flex-col max-sm:[&>*]:min-w-0">
      <div className="grid items-end gap-x-14 gap-y-3.5 sm:gap-y-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div>
          {children}
          <p className="mt-2.5 max-w-md text-gray-600 max-sm:hidden">{slice.caption}</p>
          <p className="mt-1 text-[13px] leading-5 text-gray-500 sm:hidden">{slice.short}</p>
        </div>
        <Leaders slice={slice} decimals={decimals} />
      </div>

      <div className="max-sm:order-last empty:hidden">{news}</div>

      <div className="mt-3.5 flex flex-wrap gap-2 sm:mt-9">
        {queue}
        {slices.length > 1 && (
          <Segmented
            label="Games included"
            small
            className="max-md:order-last"
            value={key}
            onChange={(k) => {
              setKey(k)
              setOnly(null)
            }}
            options={slices.map((s) => ({ value: s.key, label: s.label }))}
          />
        )}
        {/* Phones have the search in the menu bar. */}
        <label className="relative flex min-w-0 items-center max-sm:hidden max-md:order-last max-md:w-full md:ml-auto md:w-56">
          <span className="sr-only">Find a champion</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 h-4 w-4 text-gray-500" />
          <input
            value={find}
            onChange={(e) => setFind(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setFind("")}
            placeholder="Find a champion"
            autoComplete="off"
            spellCheck={false}
            className="h-[30px] w-full rounded-lg border bg-paper/70 pl-9 pr-10 text-[16px] text-gray-900 outline-none placeholder:text-gray-500 focus:border-brush sm:text-xs"
          />
          {find && (
            <button type="button" onClick={() => setFind("")} aria-label="Clear" className="absolute right-0 flex h-[30px] w-9 items-center justify-center text-gray-500 hover:text-gray-900">
              <X aria-hidden className="h-4 w-4" />
            </button>
          )}
        </label>
        <Segmented
          label="View"
          small
          value={view}
          onChange={setView}
          options={[
            { value: "tiers", label: "Tiers" },
            { value: "table", label: "Table" },
          ]}
        />
      </div>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 sm:mt-2.5">
        {/* Each badge can be tapped 40px tall: the space between the rows belongs to them. On phones they're one row to swipe through. */}
        <div className="flex min-w-0 items-center [scrollbar-width:none] max-sm:-mx-[var(--side)] max-sm:overflow-x-auto max-sm:px-[calc(var(--side)-0.375rem)] sm:-mx-1.5 sm:flex-wrap">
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
        {view === "tiers" && (
          <div className="flex min-h-8 flex-wrap items-center gap-x-5 text-sm text-gray-500 max-sm:hidden">
            <p className="flex items-center gap-2">
              <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4" fill="none" strokeWidth="2">
                <rect x="1" y="1" width="14" height="14" rx="3" className="stroke-gray-300" />
                <path d="M8 1h4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H9" className="stroke-gray-700" />
              </svg>
              Border: picked or banned
            </p>
            {slice.champions.some((c) => c.hasGuide) && (
              <p className="flex items-center gap-2">
                <GuideMark className="inline-flex h-4 w-4 rounded-[3px]" label="A leaf" />
                Has a guide
              </p>
            )}
          </div>
        )}
      </div>

      <p role="status" className="sr-only">
        {(find || only) && `${champions.length} ${champions.length === 1 ? "champion" : "champions"}`}
      </p>
      {!champions.length ? (
        <p className="mt-4 rounded-xl border px-5 py-10 text-center text-gray-600">
          No jungler here by that name. A champion is only listed once enough people jungle it.
        </p>
      ) : view === "tiers" ? (
        <Tiers key={`${key}${only}`} champions={champions} decimals={decimals} lastPatch={slice.lastPatch} />
      ) : (
        <Table champions={champions} lastPatch={slice.lastPatch} />
      )}
    </div>
  )
}

/** Who leads the list in each number, so the headlines don't take a sort. */
function Leaders({ slice, decimals }: { slice: BoardSlice; decimals: number }) {
  const best = (key: "winRate" | "pickRate" | "banRate", from = slice.champions) => from.reduce((a, b) => (b[key] > a[key] ? b : a))
  const steady = slice.champions.filter((c) => c.games >= slice.enough)
  const leaders = [
    { what: "Highest win rate", short: "Top win", key: "winRate" as const, c: best("winRate", steady.length ? steady : undefined), note: `In ${slice.enough.toLocaleString("en-US")}+ games` },
    { what: "Most picked", short: "Top pick", key: "pickRate" as const, c: best("pickRate"), note: "Of all games" },
    { what: "Most banned", short: "Top ban", key: "banRate" as const, c: best("banRate"), note: "Of all games" },
  ]
  return (
    <ul className="grid grid-cols-3 divide-x rounded-xl border bg-paper/70">
      {leaders.map(({ what, short, key, c, note }) => (
        <li key={what}>
          <Link href={`/champions/${c.slug}`} className="group flex h-full items-center gap-2 px-2 py-2 sm:gap-3.5 sm:px-4 sm:py-4">
            <Portrait id={c.id} size={48} className="max-sm:[zoom:0.7]" />
            <span className="min-w-0 flex-1">
              <span className="block">
                <span className="block truncate text-[11px] leading-tight text-gray-500 sm:text-[13px]">
                  <span className="max-sm:hidden">{what}</span>
                  <span className="sm:hidden">{short}</span>
                </span>
                <span className="mt-1 block truncate font-medium leading-tight text-gray-900 underline-offset-4 group-hover:underline max-sm:sr-only">{c.name}</span>
              </span>
              <span title={note} className="mt-0.5 block font-display text-[15px] font-semibold leading-tight tracking-tight tabular-nums text-gray-900 sm:text-lg sm:leading-tight">
                {c[key].toFixed(decimals)}%
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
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

type Placed = BoardChampion & { place: number }

const stroke = (tier: Tier) => `url(#tier-${tier})`
const numbers = (c: BoardChampion, decimals: number) => `${c.winRate.toFixed(decimals)}% win rate, picked or banned in ${c.presence.toFixed(1)}% of games`

/**
 * A champion, the same size in every tier: the portrait in a border that fills with how often they're picked or banned, and the name.
 * The win rate stays in the table and on hover, since it isn't what sets the tier. Phones show the class as its weapon.
 */
function Tile({ c, index, decimals, lastPatch }: { c: Placed; index: number; decimals: number; lastPatch?: string }) {
  const frame = framePath(1.25, 1.25, 47.5, 7)
  return (
    <Link href={`/champions/${c.slug}`} title={`${c.name}: ${numbers(c, decimals)}`} className="press group block text-center">
      <span className="relative block aspect-square">
        <svg viewBox="0 0 50 50" aria-hidden className="absolute inset-0 h-full w-full" fill="none" strokeWidth="2.5">
          <path d={frame} className="stroke-gray-200" />
          <path d={frame} pathLength={100} strokeDasharray={`${c.presence} 100`} stroke={stroke(c.tier)} className="ring-sweep" style={{ "--i": index } as React.CSSProperties} />
        </svg>
        <span className="absolute inset-[7%] overflow-hidden rounded-[5px] bg-gray-100">
          <Image src={portraitUrl(c.id)} alt="" width={120} height={120} sizes="(min-width: 640px) 100px, 64px" className="h-full w-full scale-[1.14] object-cover transition-transform duration-500 ease-out group-hover:scale-[1.24] motion-reduce:transition-none" />
        </span>
        <ClassMark archetype={c.archetype} size={19} className="absolute -bottom-1 -right-1 sm:hidden" />
        <span className="absolute inset-x-0 -bottom-1.5 flex justify-center max-sm:hidden">
          <ClassTag archetype={c.archetype} height={15} onArt />
        </span>
        {c.lastTier !== undefined && c.lastTier !== c.tier && (
          <span className="absolute -left-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-paper px-0.5">
            <Move c={c} lastPatch={lastPatch} />
          </span>
        )}
        {c.hasGuide && <GuideMark label="Has a guide" className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 rounded-[4px] ring-2 ring-paper sm:h-5 sm:w-5" />}
      </span>
      <span className="relative mt-1.5 block truncate text-[11px] font-medium leading-tight tracking-tight text-gray-900 sm:mt-3.5 sm:text-sm sm:leading-tight">
        {/* The one name too long for a tile */}
        {c.name.replace(" & Willump", "")}
        <span className="sr-only">, {numbers(c, decimals)}</span>
      </span>
    </Link>
  )
}

/**
 * One panel per tier, lit softly in its color from the corner where its name stands. Phones have no room to spare for
 * boxes, so there a dotted path leads on from the name, like the homepage's.
 */
function Tiers({ champions, decimals, lastPatch }: { champions: Placed[]; decimals: number; lastPatch?: string }) {
  return (
    <div className="mt-3 space-y-6 sm:space-y-3">
      {TIERS.map((tier) => {
        const row = champions.filter((c) => c.tier === tier)
        if (!row.length) return null
        return (
          <section
            key={tier}
            className={cn(
              "sm:rounded-2xl sm:border sm:bg-paper/80 sm:bg-[radial-gradient(90%_16rem_at_0%_0%,color-mix(in_srgb,var(--t2)_15%,transparent),transparent)] sm:px-6 sm:py-5 lg:grid lg:grid-cols-[5.5rem_minmax(0,1fr)] lg:gap-x-6",
              TIER_COLORS[tier],
            )}
          >
            <svg aria-hidden className="absolute h-0 w-0">
              <linearGradient id={`tier-${tier}`} x1="0" y1="0" x2="1" y2="1">
                {["--t1", "--t2", "--t3"].map((t, i) => (
                  <stop key={t} offset={i / 2} style={{ stopColor: `var(${t})` }} />
                ))}
              </linearGradient>
            </svg>
            <header className="mb-2 flex items-center gap-x-3 sm:mb-4 sm:flex-wrap sm:items-baseline sm:gap-x-3.5 sm:gap-y-1.5 lg:mb-0 lg:block lg:pt-1">
              {/* The letter is what changes from row to row, so it alone has the color and the line */}
              <h2 className="mb-1.5 flex w-fit items-baseline gap-1.5 text-lg leading-none sm:gap-2 sm:text-[1.75rem] sm:leading-none">
                <TierLetter tier={tier} />{" "}
                <span className="text-base font-medium tracking-normal text-gray-600 sm:text-lg">tier</span>
              </h2>
              <span aria-hidden className="flex-1 border-t-2 border-dotted opacity-40 sm:hidden" style={{ borderColor: "var(--t2)" }} />
            </header>
            <ul className="grid grid-cols-5 gap-x-3 gap-y-3.5 sm:grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] sm:gap-x-3.5 sm:gap-y-4 lg:grid-cols-9">
              {row.map((c, i) => (
                <li key={c.id} className="min-w-0">
                  <Tile c={c} index={i} decimals={decimals} lastPatch={lastPatch} />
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

/** A share of games, over a bar on the scale of the longest one in its column. */
function Share({ value, max }: { value: number; max: number }) {
  return (
    <span className="block md:max-w-24">
      {value.toFixed(1)}%
      <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-sm bg-ink/10 max-md:hidden">
        <span className="block h-full rounded-sm bg-gray-500" style={{ width: `${(value / max) * 100}%` }} />
      </span>
    </span>
  )
}

function Table({ champions, lastPatch }: { champions: Placed[]; lastPatch?: string }) {
  // Champions arrive in rating order, which is also tier order.
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "tier", desc: true })
  const rows = useMemo(() => {
    const key = sort.key
    const sorted = key === "tier" ? [...champions] : [...champions].sort((a, b) => b[key] - a[key])
    return sort.desc ? sorted : sorted.reverse()
  }, [champions, sort])
  const hasItems = champions.some((c) => c.items)
  const [picked, banned] = [Math.max(...champions.map((c) => c.pickRate), 1), Math.max(...champions.map((c) => c.banRate), 1)]

  return (
    <div className="mt-2.5 overflow-x-auto rounded-2xl border bg-paper/80 px-3 pb-2 sm:px-6">
      <table className="w-full text-sm tabular-nums">
        <thead>
          <tr className="border-b text-left text-gray-500">
            <th scope="col" className="w-10 py-4 font-normal max-md:hidden">
              #
            </th>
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
            <tr key={c.id} className="transition-colors hover:bg-ink/[0.03]">
              <td className="text-gray-500 max-md:hidden">{c.place}</td>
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
                className={cn(cell, "font-display font-semibold")}
              >
                <span className="flex items-center gap-1 md:gap-2">
                  <TierLetter plain tier={c.tier} className="w-5 text-lg leading-none" />
                  <span className="font-sans">
                    <Move c={c} lastPatch={lastPatch} />
                  </span>
                </span>
              </td>
              <td className={cn(cell, "font-medium text-gray-900")}>{c.winRate.toFixed(1)}%</td>
              <td className={cn(cell, "max-md:hidden")}>{c.games.toLocaleString("en-US")}</td>
              <td className={cell}>
                <Share value={c.pickRate} max={picked} />
              </td>
              <td className={cn(cell, "max-md:hidden")}>
                <Share value={c.banRate} max={banned} />
              </td>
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
