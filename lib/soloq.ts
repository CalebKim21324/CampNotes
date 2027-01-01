import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

import { championSlug, getChampion } from "@/lib/champions"
import { TIERS, type Tier } from "@/lib/tiers"

/**
 * How often new solo queue games reach the site. The data workflow starts a run every 6 hours and pushes what it has
 * counted every 80 minutes. GitHub often starts a run late, so the last update before the next one can be 4 hours old.
 */
export const SOLOQ_REFRESH = "few hours"

interface RawStats {
  id: string
  /** Tier, 1 (best) to 5, set the way LOL.PS sets its tiers (see scripts/fetch-riot-soloq.mjs). */
  tier: number
  rank: number
  games: number
  winRate: number
  pickRate: number
  /** Pick rate on the patch before, or null if too few people played it. */
  lastPickRate?: number | null
  /** Tier, rank and win rate on the patch before, null if it wasn't listed then. Only there when lastPatch is. */
  lastTier?: number | null
  lastRank?: number | null
  lastWinRate?: number | null
  banRate: number
}

export interface SoloqStats extends Omit<RawStats, "tier" | "lastTier"> {
  name: string
  slug: string
  tier: Tier
  lastTier?: Tier | null
  presence: number
}

export interface Soloq {
  source: string
  region: string
  rank: string
  patch: string
  lastPatch?: string
  /** When the list was rebuilt: a full ISO time, or a bare date in files written before times were kept. */
  updated: string
  /** First and last days its games were played, Eastern time. Missing in files written before they were kept. */
  from?: string
  to?: string
  games: number
  champions: SoloqStats[]
}

function load(): Soloq | null {
  // Written by scripts/fetch-riot-soloq.mjs once a patch has enough games, so every page has to work without it.
  const file = path.join(process.cwd(), "data", "soloq.json")
  if (!existsSync(file)) return null
  const data = JSON.parse(readFileSync(file, "utf8")) as Omit<Soloq, "champions"> & { champions: RawStats[] }
  return {
    ...data,
    // A champion released after data/champions.json was last refreshed waits for pnpm data:pro.
    champions: data.champions.filter((c) => getChampion(c.id)).map(({ lastTier, ...c }) => ({
      ...c,
      name: getChampion(c.id).name,
      slug: championSlug(c.id),
      tier: TIERS[c.tier - 1],
      ...(lastTier !== undefined && { lastTier: lastTier === null ? null : TIERS[lastTier - 1] }),
      presence: Math.min(100, c.pickRate + c.banRate),
    })),
  }
}

/** Solo queue tier list, or null when the data file hasn't been fetched. */
export const soloq = load()
export const getSoloq = (id: string) => soloq?.champions.find((c) => c.id === id)
