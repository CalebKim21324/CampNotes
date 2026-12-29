import type { Tier } from "@/lib/tiers"

/*
 * What the voice agent's page is given, and what its three tools answer. The page and the test run
 * (scripts/voice/eval.mjs) both call the same tools (lib/voice/tools.ts), so what is tested is what is spoken.
 */

export interface VoiceChampion {
  name: string
  tier: Tier
  rank: number
  /** Percentages as they stand in data/soloq.json, to two decimals. */
  winRate: number
  pickRate: number
  banRate: number
  games: number
}

/** The solo queue tier list, cut down to what the tools read. */
export interface VoiceData {
  patch: string
  region: string
  rank: string
  /** Games in the whole sample. */
  games: number
  /** Listed junglers, best first. */
  champions: VoiceChampion[]
  /** Names of real champions that aren't listed, so Ahri is "not a jungler here" and not "no such champion". */
  others: string[]
}

/** A champion's row as the agent reads it. Percentages are rounded to one decimal, like the site's tier list. */
export interface ChampionRow {
  name: string
  tier: Tier
  rank: number
  win_rate: number
  pick_rate: number
  ban_rate: number
  games: number
  /** Only there when the champion has fewer than FEW_GAMES games. */
  few_games_warning?: string
}

export interface TierListResult {
  patch: string
  source: string
  /** The tier asked for, or "all". */
  tier: Tier | "all"
  /** How many champions are in it, which can be more than are returned. */
  total: number
  champions: ChampionRow[]
}

export interface TierListError {
  error: "unknown_tier"
  asked: string
  valid_tiers: Tier[]
}

export interface ChampionFound {
  found: true
  patch: string
  source: string
  champion: ChampionRow
}

export interface ChampionNotFound {
  found: false
  patch: string
  /** The name as the agent passed it. */
  asked: string
  /** A real champion too rare in the jungle to be listed, or a name that matches nobody. */
  reason: "not_in_jungle_data" | "unknown_champion"
  /** The champion it is, when reason is not_in_jungle_data. */
  name?: string
  /** Listed junglers named in it or whose names are closest, best first, at most three. Empty when nothing is close. */
  close_matches: string[]
  message: string
}

export type ChampionResult = ChampionFound | ChampionNotFound

export interface CompareResult {
  patch: string
  source: string
  a: ChampionResult
  b: ChampionResult
  /** Only there when two different champions were found. Worked out here so the agent never does the arithmetic. */
  comparison?: {
    better_rank: string
    /** null when the rounded win rates are the same. */
    higher_win_rate: string | null
    /** Percentage points between the two rounded win rates. */
    win_rate_gap: number
    more_games: string | null
  }
}
