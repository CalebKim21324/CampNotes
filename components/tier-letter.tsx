import type { Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

/**
 * Each tier's color, as --t1 to --t3, after the levels players know from League's augments: prismatic, gold and silver, then
 * bronze and gray. Deeper on the light theme, so it reads as well there.
 */
export const TIER_COLORS: Record<Tier, string> = {
  S: "[--t1:#C2559F] [--t2:#7560DB] [--t3:#2794B8] dark:[--t1:#FFC4EC] dark:[--t2:#BBA8FF] dark:[--t3:#93E2EE]",
  A: "[--t1:#C08A1E] [--t2:#A06F12] [--t3:#80550B] dark:[--t1:#FBE3A4] dark:[--t2:#E8C06A] dark:[--t3:#D6A244]",
  B: "[--t1:#7B8797] [--t2:#657181] [--t3:#505B69] dark:[--t1:#F0F4F9] dark:[--t2:#C9D2DE] dark:[--t3:#A6B2C3]",
  C: "[--t1:#A5653A] [--t2:#8D542C] [--t3:#75431F] dark:[--t1:#E3B08C] dark:[--t2:#CB956E] dark:[--t3:#B37A50]",
  D: "[--t1:#7A7E85] [--t2:#6E7279] [--t3:#62666D] dark:[--t1:#9A9EA5] dark:[--t2:#8B8F96] dark:[--t3:#7C8087]",
}

/** A tier's name in plain type, tinted with its color: just the letter, or whatever `children` say. */
export default function TierLetter({ tier, className, children = tier }: { tier: Tier; className?: string; children?: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-block bg-[linear-gradient(120deg,var(--t1),var(--t2),var(--t3))] bg-clip-text font-display font-semibold leading-none tracking-tight text-transparent",
        TIER_COLORS[tier],
        className,
      )}
    >
      {children}
    </span>
  )
}
