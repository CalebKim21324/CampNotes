import type { Game } from "@/components/review/types"
import type { Region, RiotId } from "@/lib/lookup/id"

/** Everything a player's page shows. */
export interface Player {
  id: RiotId
  region: Region
  /** Solo queue this season, or null for someone who isn't ranked. */
  rank: { tier: string; division: string | null; lp: number; wins: number; losses: number } | null
  /** When it was last fetched, as a full ISO time. */
  updated: string
  /** What the games in `games` have in common, the most important first. */
  habits: { better: Habit[]; good: Habit[] }
  /** Most played in the jungle this season, in order. */
  champions: PlayerChampion[]
  /** Ranked games as jungler, newest first. */
  games: Game[]
}

/** Something a player keeps doing. Texts can hold **key terms**. */
export interface Habit {
  title: string
  /** How often it happens, in numbers from their own games. */
  evidence: string
  /** What to do instead. Only for habits worth changing. */
  instead?: string
  /** Where this site explains it. */
  read?: { href: string; label: string }
}

export interface PlayerChampion {
  id: string
  games: number
  wins: number
  /** Averages over those games. */
  kda: number
  csPerMinute: number
}

/** Why there's nothing to show. */
export type Problem = "not-connected" | "not-found" | "no-games" | "busy"
export type Found = { player: Player } | { problem: Problem }
