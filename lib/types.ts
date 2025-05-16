// Define comprehensive types for our application

export interface ChampionData {
  id: string
  name: string
  slug: string
  imageUrl: string
  splashUrl: string
  description: string
  tier: string
  winRate: number
  pickRate: number
  banRate: number
  rankChange: number
  patch: string
  counters?: string[]
  counteredBy?: string[]
  synergies?: {
    champion: string
    role: string
  }[]
  difficulty: number
  earlyGameRating: number
  midGameRating: number
  lateGameRating: number
  championClass: string
  aiAdvice?: {
    earlyGame?: string
    midGame?: string
    lateGame?: string
    proTips?: string[]
  }
  recommendedRunes?: {
    primaryPath?: string
    primaryRunes?: string[]
    secondaryPath?: string
    secondaryRunes?: string[]
  }
  recommendedItems?: {
    coreItems?: string[]
    situationalItems?: string[]
  }
  summonerSpells?: string[]
  skillOrder?: string[]
}

export interface ApiResponse<T> {
  data: T
  error?: string
  status: number
}
