import Link from "next/link"

import RankEmblem, { rankName } from "@/components/rank-emblem"
import { owner, peak } from "@/lib/owner"
import { cn } from "@/lib/utils"

/** Who writes the page: Caleb's Riot ID with the highest rank he's reached, linking to About. */
export default function AuthorLine({ className }: { className?: string }) {
  return (
    <Link href="/about#who" className={cn("group inline-flex items-center gap-3", className)}>
      <RankEmblem tier={peak.tier} alt="" className="-my-2 w-14 shrink-0" />
      <span className="leading-tight">
        <span className="block font-medium text-gray-900 transition-colors group-hover:text-brushink">{owner.riotId}</span>
        <span className="mt-0.5 block text-sm text-gray-500">
          Peak {rankName(peak.tier)} {peak.lp} LP, {owner.region}
        </span>
      </span>
    </Link>
  )
}
