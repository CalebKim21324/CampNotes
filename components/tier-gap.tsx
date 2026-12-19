import Link from "next/link"

import ClassTag from "@/components/class-tag"
import Portrait from "@/components/portrait"
import { archetypeOf } from "@/lib/archetypes"
import { TIERS, type Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

export interface Gap {
  id: string
  name: string
  slug: string
  soloq: Tier
  pro: Tier
}

const column = (t: Tier) => TIERS.indexOf(t) + 1
const dot = "relative z-10 flex h-8 w-8 items-center justify-center justify-self-center rounded font-display text-sm font-semibold"
const soloDot = "border-2 border-gray-900 bg-paper text-gray-900"
const proDot = "bg-brushink text-paper"
// The name column fits a portrait, a two-word name and its class badge on one line from the sm breakpoint.
const grid = "grid grid-cols-[minmax(104px,1.1fr)_repeat(5,minmax(34px,1fr))] items-center sm:grid-cols-[minmax(236px,1.6fr)_repeat(5,minmax(34px,1fr))]"

/** Each champion's solo queue tier and pro tier on one scale, joined by a line. */
export default function TierGap({ gaps }: { gaps: Gap[] }) {
  return (
    <div className="rounded-xl border bg-paper/70 px-4 py-6 backdrop-blur-[2px] sm:px-9 sm:py-8">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
        <span className="flex items-center gap-2">
          <span className={cn("h-4 w-4 rounded-sm", soloDot)} /> Solo queue
        </span>
        <span className="flex items-center gap-2">
          <span className={cn("h-4 w-4 rounded-sm", proDot)} /> Pro play
        </span>
      </div>
      <ul className="mt-5">
        {gaps.map((g) => {
          const [from, to] = [column(g.soloq), column(g.pro)].sort((a, b) => a - b)
          return (
            <li key={g.id} className={cn(grid, "border-t border-gray-200/70 py-3.5")}>
              <Link
                href={`/champions/${g.slug}`}
                className="group flex items-center gap-3 text-sm font-medium text-gray-900 underline-offset-4 hover:underline sm:text-base"
              >
                <Portrait id={g.id} size={40} className="max-sm:hidden" />
                <span className="whitespace-nowrap">{g.name}</span>
                <ClassTag archetype={archetypeOf(g.id)} height={18} className="max-sm:hidden" />
              </Link>
              <span
                aria-hidden="true"
                className="row-start-1 h-0.5 bg-gray-300"
                // Runs between the centers of the two columns, which are equal widths.
                style={{
                  gridColumn: `${from + 1} / ${to + 2}`,
                  marginInline: `calc(50% / ${to - from + 1})`,
                }}
              />
              <span className={cn(dot, soloDot, "row-start-1")} style={{ gridColumn: column(g.soloq) + 1 }}>
                <span className="sr-only">Solo queue </span>
                {g.soloq}
              </span>
              <span className={cn(dot, proDot, "row-start-1")} style={{ gridColumn: column(g.pro) + 1 }}>
                <span className="sr-only">Pro play </span>
                {g.pro}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
