export const TIERS = ["S", "A", "B", "C", "D"] as const
export type Tier = (typeof TIERS)[number]

/** Fewer jungle games than this is too little to rank. */
export const MIN_GAMES = 3
/** Champions played jungle less often than this belong to another role's tier list. */
export const MIN_JUNGLE_SHARE = 25

interface Stats {
  games: number
  wins: number
  pickRate: number
  banRate: number
  jungleShare: number
}

/** Share of games a champion was picked jungle or banned. Flex champions only get their jungle share of bans. */
export const presence = (s: Stats) => s.pickRate + (s.banRate * s.jungleShare) / 100

/** Win rate pulled toward 50% as if there were 10 extra even games, so small samples can't swing it. */
export const steadyWinRate = (s: Stats) => ((s.wins + 5) / (s.games + 10)) * 100

/**
 * Pro play rating. Drafts reveal what pros fear, so presence leads;
 * each point of steady win rate above or below 50% moves it by 1.5.
 */
export const proScore = (s: Stats) => presence(s) + (steadyWinRate(s) - 50) * 1.5

export function proTier(s: Stats): Tier | null {
  if (s.games < MIN_GAMES || s.jungleShare < MIN_JUNGLE_SHARE) return null
  const score = proScore(s)
  return score >= 45 ? "S" : score >= 22 ? "A" : score >= 10 ? "B" : "C"
}
