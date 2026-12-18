import Image from "next/image"

import { cn } from "@/lib/utils"

export const RANK_TIERS = ["IRON", "BRONZE", "SILVER", "GOLD", "PLATINUM", "EMERALD", "DIAMOND", "MASTER", "GRANDMASTER", "CHALLENGER"]

/** "MASTER" to "Master". */
export const rankName = (tier: string) => (tier === "GRANDMASTER" ? "Grandmaster" : tier.charAt(0) + tier.slice(1).toLowerCase())

/**
 * A ranked emblem from the game (public/ranks, cut from CommunityDragon's copies). Every emblem shares one frame,
 * so higher tiers come out bigger, as they do in the client. Pass `alt=""` when the tier is written next to it.
 */
export default function RankEmblem({ tier, alt, className }: { tier: string; alt?: string; className?: string }) {
  return (
    <Image
      src={`/ranks/${tier.toLowerCase()}.webp`}
      alt={alt ?? rankName(tier)}
      width={330}
      height={258}
      className={cn("h-auto select-none", className)}
      draggable={false}
    />
  )
}
