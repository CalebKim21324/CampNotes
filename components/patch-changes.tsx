import Link from "next/link"
import { ChevronRight } from "lucide-react"

import Portrait from "@/components/portrait"
import TierLetter from "@/components/tier-letter"
import { patchNote } from "@/lib/rising"
import { soloq, type SoloqStats } from "@/lib/soloq"
import { TIERS, type Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

/** With fewer games on the new patch than this, a champion's tier can still move by luck. */
const ENOUGH = 300
const SHOWN = 3

type Mover = SoloqStats & { lastTier: Tier; by: number; gain: number }

/** Junglers who changed tier since the last patch, the biggest moves first. */
function movers(up: boolean): Mover[] {
  const moved = (soloq?.champions ?? []).flatMap((c) =>
    c.lastTier && c.games >= ENOUGH
      ? [{ ...c, lastTier: c.lastTier, by: TIERS.indexOf(c.lastTier) - TIERS.indexOf(c.tier), gain: c.winRate - (c.lastWinRate ?? c.winRate) }]
      : [],
  )
  const way = up ? 1 : -1
  return moved
    .filter((c) => c.by * way > 0)
    .sort((a, b) => (b.by - a.by) * way || (b.gain - a.gain) * way)
    .slice(0, SHOWN)
}

function List({ title, champions, up }: { title: string; champions: Mover[]; up: boolean }) {
  const tone = up ? "text-brushink" : "text-red-600 dark:text-red-400"
  return (
    <div className="px-4 py-4 sm:px-5">
      <h3 className={cn("text-sm font-semibold", tone)}>{title}</h3>
      {champions.length ? (
        <ul className="mt-1.5">
          {champions.map((c) => {
            const note = patchNote(soloq!.patch, c.id)
            return (
              <li key={c.id}>
                <Link href={`/champions/${c.slug}`} className="group flex items-center gap-3 py-2">
                  <Portrait id={c.id} size={40} />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block truncate font-medium text-gray-900 underline-offset-4 group-hover:underline">{c.name}</span>
                    {note && <span className="mt-0.5 block text-[13px] leading-snug text-gray-500">{note}</span>}
                  </span>
                  <span className="flex items-center gap-1 text-lg leading-none">
                    <TierLetter tier={c.lastTier} className="opacity-60" />
                    <span className="sr-only">to</span>
                    <ChevronRight aria-hidden className="h-3.5 w-3.5 text-gray-400" />
                    <TierLetter tier={c.tier} />
                  </span>
                  <span title="Win rate, and how far it moved" className="w-[4.5rem] text-right text-sm leading-tight tabular-nums">
                    <span className="block font-semibold text-gray-900">{c.winRate.toFixed(1)}%</span>
                    <span className="block text-[13px] text-gray-500">
                      {c.gain < 0 ? "−" : "+"}
                      {Math.abs(c.gain).toFixed(1)}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-gray-500">Nobody so far.</p>
      )}
    </div>
  )
}

/** Who rose and fell since the last patch. Nothing shows until there's a last patch to compare with. */
export default function PatchChanges() {
  if (!soloq?.lastPatch) return null
  const [up, down] = [movers(true), movers(false)]
  if (!up.length && !down.length) return null
  return (
    <section aria-labelledby="patch-changes" className="mt-7 sm:mt-9">
      <h2 id="patch-changes" className="text-lg sm:text-xl">
        What changed on patch {soloq.patch}
      </h2>
      <div className="mt-3 grid divide-y rounded-xl border bg-paper/70 md:grid-cols-2 md:divide-x md:divide-y-0">
        <List title="Climbed" champions={up} up />
        <List title="Dropped" champions={down} up={false} />
      </div>
    </section>
  )
}
