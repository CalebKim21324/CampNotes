import ItemIcon from "@/components/item-icon"
import type { ChampionStats } from "@/lib/pro"
import { cn } from "@/lib/utils"

/** Finished items by how often they were completed, leaving out one-offs. */
export default function ProBuild({ stats, className }: { stats: ChampionStats; className?: string }) {
  const rows = [...stats.items, ...stats.boots]
    .filter((i) => i.games / stats.games >= 0.1)
    .sort((a, b) => b.games - a.games)
  return (
    <ul className={cn("space-y-3", className)}>
      {rows.map((i) => {
        const share = Math.round((i.games / stats.games) * 100)
        return (
          <li key={i.id} className="flex items-center gap-4">
            <ItemIcon id={i.id} name={i.name} size={40} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium leading-snug text-gray-900">{i.name}</span>
                <span className="shrink-0 tabular-nums text-gray-500">{share}% of games</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-sm bg-gray-100">
                <div className="h-full rounded-sm bg-gray-500" style={{ width: `${share}%` }} />
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
