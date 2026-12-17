import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

import { championSlug, getChampion } from "@/lib/champions"
import { TIERS, type Tier } from "@/lib/tiers"

interface RawStats {
  id: string
  /** LOL.PS tier, 1 (best) to 5. */
  tier: number
  rank: number
  games: number
  winRate: number
  pickRate: number
  /** Pick rate on the patch before, or null if too few people played it. */
  lastPickRate?: number | null
  banRate: number
}

export interface SoloqStats extends Omit<RawStats, "tier"> {
  name: string
  slug: string
  tier: Tier
  presence: number
}

export interface Soloq {
  source: string
  region: string
  rank: string
  patch: string
  lastPatch?: string
  updated: string
  games: number
  champions: SoloqStats[]
}

function load(): Soloq | null {
  // Not in the repo (see scripts/fetch-soloq-data.mjs), so every page has to work without it.
  const file = path.join(process.cwd(), "data", "soloq.json")
  if (!existsSync(file)) return null
  const data = JSON.parse(readFileSync(file, "utf8")) as Omit<Soloq, "champions"> & { champions: RawStats[] }
  return {
    ...data,
    champions: data.champions.map((c) => ({
      ...c,
      name: getChampion(c.id).name,
      slug: championSlug(c.id),
      tier: TIERS[c.tier - 1],
      presence: Math.min(100, c.pickRate + c.banRate),
    })),
  }
}

/** Solo queue tier list, or null when the data file hasn't been fetched. */
export const soloq = load()
export const getSoloq = (id: string) => soloq?.champions.find((c) => c.id === id)
