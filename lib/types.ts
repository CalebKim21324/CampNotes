export interface ChampionData {
  id: string
  name: string
  slug: string
  description: string
  imageUrl: string
  tier: number
  winRate: number
  pickRate: number
  banRate: number
  rankChange: number
  patch: string
  counters: string[]
  counteredBy: string[]
  synergies: { champion: string; role: string }[]
  difficulty: number
  earlyGameRating: number
  midGameRating: number
  lateGameRating: number
  aiAdvice: {
    earlyGame: string
    midGame: string
    lateGame: string
    proTips: string[]
  }
}
