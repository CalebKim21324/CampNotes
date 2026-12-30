import type { Game } from "@/components/review/types"
import type { Region, RiotId } from "@/lib/lookup/id"

/** Everything a player's page shows. */
export interface Player {
  id: RiotId
  region: Region
  /** Riot's number for their profile icon. */
  icon?: number
  /** Solo queue this season, or null for someone who isn't ranked. */
  rank: { tier: string; division: string | null; lp: number; wins: number; losses: number } | null
  /** The highest they've been, where that's known, and then it's shown in place of the rank now. Riot only says the latter. */
  peak?: { tier: string; lp: number }
  /** When it was last fetched, as a full ISO time. */
  updated: string
  /** Ranked games as jungler, newest first. */
  games: Game[]
  /** What was played in those games, the most first. */
  champions: PlayerChampion[]
  /**
   * What the last `games` games have in common, the clearest first. That can be more games than the ones above. Both lists
   * are empty when nothing stands out, and `games` is 0 when nothing was counted.
   */
  habits: { games: number; better: Habit[]; good: Habit[]; compared?: Compared[] }
}

/** One thing counted in a player's games, next to how it usually goes for Challenger junglers. Ready to show. */
export interface Compared {
  label: string
  mine: string
  usual: string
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
  /** Kills and assists for each death, over those games together. */
  kda: number
  /** Jungle CS. */
  csPerMinute: number
}

/** Why there's nothing to show. */
export type Problem = "not-connected" | "not-found" | "no-games" | "busy"
export type Found = { player: Player } | { problem: Problem }
