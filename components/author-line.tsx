import Link from "next/link"

import RankEmblem, { rankName } from "@/components/rank-emblem"
import { owner } from "@/lib/owner"
import { cn } from "@/lib/utils"

/** Who writes the page: Caleb's rank emblem, his Riot ID and rank, linking to About. */
export default function AuthorLine({ className }: { className?: string }) {
  if (!owner.rank) return null
  return (
    <Link href="/about" className={cn("group inline-flex items-center gap-3", className)}>
      <RankEmblem tier={owner.rank.tier} alt="" className="-my-2 w-14 shrink-0" />
      <span className="leading-tight">
        <span className="block font-medium text-gray-900 transition-colors group-hover:text-brushink">{owner.riotId}</span>
        <span className="block text-sm text-gray-500">
          {rankName(owner.rank.tier)} jungler, {owner.region}
        </span>
      </span>
    </Link>
  )
}
