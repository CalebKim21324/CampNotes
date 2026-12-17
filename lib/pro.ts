import pro from "@/data/pro.json"
import { championSlug, getChampion } from "@/lib/champions"
import { presence, proScore, proTier, type Tier } from "@/lib/tiers"

export interface CountedItem {
  id: string
  name: string
  games: number
  wins: number
}

interface RawStats {
  id: string
  games: number
  wins: number
  winRate: number
  pickRate: number
  banRate: number
  jungleShare: number
  kda: number
  items: CountedItem[]
  boots: CountedItem[]
  runes: { name: string; games: number }[]
  players: { name: string; games: number; wins: number }[]
}

interface RawSlice {
  games: number
  from: string
  to: string
  patches: string[]
  champions: RawStats[]
}

export interface ProGame {
  player: string
  team: string
  vs: string
  enemy: string | null
  win: boolean
  kda: string
  items: { id: string; name: string }[]
  date: string
  event: string
  patch: string
}

export interface ChampionStats extends RawStats {
  name: string
  slug: string
  tier: Tier | null
  presence: number
}

export type SliceKey = "worlds" | "all"

export interface Slice extends Omit<RawSlice, "champions"> {
  key: SliceKey
  label: string
  champions: ChampionStats[]
}

const slices = pro.slices as Record<SliceKey, RawSlice>
const recent = pro.recent as Record<string, ProGame[]>

export const updated = pro.updated

export function getSlice(key: SliceKey): Slice {
  const { champions, ...rest } = slices[key]
  return {
    ...rest,
    key,
    label: key === "worlds" ? "Worlds 2026" : `Since patch ${rest.patches[0]}`,
    champions: champions
      .map((c) => ({
        ...c,
        name: getChampion(c.id).name,
        slug: championSlug(c.id),
        tier: proTier(c),
        presence: Math.min(100, presence(c)),
      }))
      .sort((a, b) => proScore(b) - proScore(a)),
  }
}

export const getStats = (key: SliceKey, id: string) => getSlice(key).champions.find((c) => c.id === id)
export const recentGames = (id: string) => recent[id] ?? []

/** Every champion with at least one pro jungle game in the data. */
export const proChampionIds = () => slices.all.champions.map((c) => c.id)
