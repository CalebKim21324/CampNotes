import Link from "next/link"

import { SplashArt } from "@/components/motion"
import { loadingUrl } from "@/lib/champions"
import { TIERS, type Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

export interface Gap {
  id: string
  name: string
  slug: string
  soloq: Tier
  pro: Tier
}

const tile = "flex h-9 w-9 items-center justify-center rounded-md font-display text-base font-semibold"
const soloTile = "border-2 border-white bg-[#0b100d] text-white"
const proTile = "bg-[#F2C14E] text-[#2b1c00]"
/** How far down a tier's row is, as a share of the ladder. */
const row = (t: Tier) => (TIERS.indexOf(t) + 0.5) / TIERS.length

/** What the two kinds of tile stand for. */
export function GapKey({ className }: { className?: string }) {
  return (
    <p className={cn("flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600", className)}>
      <span className="flex items-center gap-2">
        <span className="h-4 w-4 rounded-sm bg-[#F2C14E]" /> Pro play
      </span>
      <span className="flex items-center gap-2">
        <span className="h-4 w-4 rounded-sm border-2 border-gray-900 bg-paper" /> Solo queue
      </span>
    </p>
  )
}

/** Each champion on a ladder from S down to D, with its tier in pro play and in solo queue, and the drop between them. */
export default function TierGap({ gaps }: { gaps: Gap[] }) {
  return (
    <div className="flex gap-3">
      <div aria-hidden className="relative hidden w-5 sm:block">
        <div className="absolute inset-x-0 bottom-16 top-4">
          {TIERS.map((t) => (
            <span key={t} className="absolute -translate-y-1/2 font-display text-sm font-semibold text-gray-500" style={{ top: `${row(t) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
      </div>
      <ul className="grid flex-1 grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-2.5">
        {gaps.map((g) => {
          const [top, bottom] = [row(g.soloq), row(g.pro)].sort((a, b) => a - b)
          return (
            <li key={g.id}>
              <Link href={`/champions/${g.slug}`} className="group relative block h-[320px] overflow-hidden rounded-lg bg-[#0b100d] text-white sm:h-[400px]">
                <SplashArt src={loadingUrl(g.id)} sizes="308px" className="object-[50%_12%]" />
                <span className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/35 transition-opacity duration-500 group-hover:opacity-80" />
                <span className="absolute inset-x-0 bottom-16 top-4">
                  {TIERS.map((t) => (
                    <span key={t} className="absolute inset-x-0 h-px bg-white/15" style={{ top: `${row(t) * 100}%` }} />
                  ))}
                  <span className="absolute left-1/2 w-0.5 -translate-x-1/2 bg-white/80" style={{ top: `${top * 100}%`, height: `${(bottom - top) * 100}%` }} />
                  {(
                    [
                      ["Pro play", g.pro, proTile],
                      ["Solo queue", g.soloq, soloTile],
                    ] as const
                  ).map(([where, tier, look]) => (
                    <span key={where} className={cn(tile, look, "absolute left-1/2 -translate-x-1/2 -translate-y-1/2")} style={{ top: `${row(tier) * 100}%` }}>
                      <span className="sr-only">{where} </span>
                      {tier}
                    </span>
                  ))}
                </span>
                <span className="absolute inset-x-0 bottom-0 flex h-14 items-center justify-center px-1.5 text-center text-sm font-semibold leading-tight sm:text-base">
                  {g.name}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
