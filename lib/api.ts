import type { ChampionData, ApiResponse } from "@/lib/types"

// Constants
const RIOT_API_KEY = process.env.RIOT_API_KEY || ""
const DDRAGON_BASE_URL = "https://ddragon.leagueoflegends.com/cdn"
const RIOT_API_BASE_URL = "https://na1.api.riotgames.com/lol"
const LATEST_VERSION = "15.10.1" // In a production app, you would fetch this dynamically

// Helper function to handle API responses
async function handleApiResponse<T>(promise: Promise<Response>, errorMessage: string): Promise<ApiResponse<T>> {
  try {
    const response = await promise
    if (!response.ok) {
      console.error(`${errorMessage}: ${response.status}`)
      return {
        data: null as unknown as T,
        error: `${errorMessage}: ${response.status}`,
        status: response.status,
      }
    }
    const data = await response.json()
    return { data, status: response.status }
  } catch (error) {
    console.error(`${errorMessage}:`, error)
    return {
      data: null as unknown as T,
      error: `${errorMessage}: ${error instanceof Error ? error.message : "Unknown error"}`,
      status: 500,
    }
  }
}

// Fetch all champions from Data Dragon
export async function fetchAllChampions(): Promise<ApiResponse<any>> {
  return handleApiResponse<any>(
    fetch(`${DDRAGON_BASE_URL}/${LATEST_VERSION}/data/en_US/champion.json`),
    "Failed to fetch champions",
  )
}

// Fetch champion details from Data Dragon
export async function fetchChampionDetails(championId: string): Promise<ApiResponse<any>> {
  return handleApiResponse<any>(
    fetch(`${DDRAGON_BASE_URL}/${LATEST_VERSION}/data/en_US/champion/${championId}.json`),
    `Failed to fetch champion details for ${championId}`,
  )
}

// Fetch champion mastery data using the Riot API
export async function fetchChampionMastery(summonerId: string, championId: string): Promise<ApiResponse<any>> {
  return handleApiResponse<any>(
    fetch(
      `${RIOT_API_BASE_URL}/champion-mastery/v4/champion-masteries/by-summoner/${summonerId}/by-champion/${championId}?api_key=${RIOT_API_KEY}`,
    ),
    `Failed to fetch champion mastery for ${championId}`,
  )
}

// Mock function to get champion stats (replace with real API call in production)
function getChampionStats(championId: string): any {
  // Replace this with actual data fetching from an external source or API
  return {
    tier: "S",
    winRate: Math.floor(Math.random() * 15 + 45), // Win rate between 45% and 60%
    pickRate: Math.floor(Math.random() * 15 + 5), // Pick rate between 5% and 20%
    banRate: Math.floor(Math.random() * 10 + 1), // Ban rate between 1% and 10%
    rankChange: Math.floor(Math.random() * 10) - 5, // Rank change between -5 and 4
    counters: ["Kha'Zix", "Lee Sin", "Graves"],
    counteredBy: ["Warwick", "Olaf", "Udyr"],
    synergies: [
      { champion: "Orianna", role: "Mid" },
      { champion: "Malphite", role: "Top" },
      { champion: "Ashe", role: "ADC" },
    ],
    difficulty: Math.floor(Math.random() * 10) + 1, // Difficulty between 1 and 10
    earlyGameRating: Math.floor(Math.random() * 5) + 1, // Rating between 1 and 5
    midGameRating: Math.floor(Math.random() * 5) + 1, // Rating between 1 and 5
    lateGameRating: Math.floor(Math.random() * 5) + 1, // Rating between 1 and 5
    aiAdvice: {
      earlyGame: "Focus on efficient clearing and look for early ganks when lanes are pushed.",
      midGame: "Secure objectives and help winning lanes snowball their advantage.",
      lateGame: "Position carefully in teamfights and focus on peeling for your carries.",
      proTips: [
        "Use your ultimate to engage when the enemy team is grouped up.",
        "Counter-jungle when you see the enemy jungler on the opposite side of the map.",
        "Prioritize Dragon control in the early game.",
        "Build adaptively based on the enemy team composition.",
      ],
    },
    recommendedRunes: {
      primaryPath: "Precision",
      primaryRunes: ["Conqueror", "Triumph", "LegendAlacrity", "CoupDeGrace"],
      secondaryPath: "Domination",
      secondaryRunes: ["SuddenImpact", "RelentlessHunter"],
    },
    recommendedItems: {
      coreItems: ["3078", "3111", "3053"],
      situationalItems: ["3065", "3143", "3075"],
    },
    summonerSpells: ["SummonerFlash", "SummonerSmite"],
    skillOrder: ["Q", "W", "E", "Q", "Q", "R", "Q", "E", "Q", "E", "R", "E", "E", "W", "W", "R", "W", "W"],
  }
}

// Function to determine champion class
function determineChampionClass(championId: string, tags: string[]): string {
  if (!tags || tags.length === 0) {
    const classes = ["Fighter", "Tank", "Mage", "Assassin", "Support", "Marksman"]
    return classes[Math.floor(Math.random() * classes.length)]
  }
  return tags[0] // Use the first tag as the primary class
}

// Function to get champion image URL
export function getChampionImageUrl(championId: string): string {
  if (!championId) return "/placeholder.svg?height=120&width=120"
  return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/champion/${championId}.png`
}

// Function to get champion splash URL
export function getChampionSplashUrl(championId: string): string {
  if (!championId) return "/placeholder.svg?height=400&width=1200"
  return `${DDRAGON_BASE_URL}/img/champion/splash/${championId}_0.jpg`
}

// Function to get item image URL
export function getItemImageUrl(itemId: string): string {
  if (!itemId) return "/placeholder.svg?height=64&width=64"
  return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/item/${itemId}.png`
}

// Function to get rune image URL
export function getRuneImageUrl(runePath: string, runeId: string): string {
  if (!runePath || !runeId) return "/placeholder.svg?height=64&width=64"
  return `${DDRAGON_BASE_URL}/img/perk-images/Styles/${runePath}/${runeId}.png`
}

// Function to get rune path image URL
export function getRunePathImageUrl(runePath: string): string {
  if (!runePath) return "/placeholder.svg?height=64&width=64"
  return `${DDRAGON_BASE_URL}/img/perk-images/Styles/${runePath}.png`
}

// Get jungle champions with robust error handling
export async function getJungleChampions(): Promise<ChampionData[]> {
  try {
    // Fetch all champions from Data Dragon
    const { data: championsData, error } = await fetchAllChampions()

    if (error || !championsData || !championsData.data) {
      console.error("Error fetching champions:", error)
      return getMockJungleChampions() // Fallback to mock data
    }

    const champions = championsData.data

    // Known jungle champions (this would be determined by meta data in a real app)
    const jungleChampionIds = [
      "Hecarim",
      "Vi",
      "Khazix",
      "Graves",
      "Viego",
      "Kayn",
      "Kindred",
      "LeeSin",
      "XinZhao",
      "Pantheon",
      "Nocturne",
      "Warwick",
      "Udyr",
      "Shaco",
      "Elise",
      "Nidalee",
      "Rengar",
      "Zac",
      "Lillia",
      "Belveth",
      "Ekko",
      "Diana",
      "Evelynn",
      "Fiddlesticks",
      "Gragas",
      "Ivern",
      "JarvanIV",
      "Karthus",
      "Amumu",
      "Nunu",
      "Poppy",
      "Rammus",
      "RekSai",
      "Sejuani",
      "Skarner",
      "Taliyah",
      "Trundle",
      "Volibear",
      "MonkeyKing",
      "Maokai",
      "Jax",
      "MasterYi",
      "Talon",
      "Qiyana",
      "Shyvana",
      "Sion",
      "Sylas",
      "Twitch",
      "Mordekaiser",
      "Gwen",
      "Briar",
      "Kled",
      "Malphite",
      "Nautilus",
      "Nasus",
      "Olaf",
      "Ornn",
      "Sett",
      "Tryndamere",
      "Urgot",
      "Vex",
      "Zed",
    ]

    const jungleChampions: ChampionData[] = []

    for (const champId of jungleChampionIds) {
      if (champions[champId]) {
        // Get champion stats (in a real app, this would come from an API)
        const championStats = getChampionStats(champId)

        jungleChampions.push({
          id: champions[champId].key || "",
          name: champions[champId].name || "Unknown Champion",
          slug: champId.toLowerCase(),
          imageUrl: getChampionImageUrl(champId),
          splashUrl: getChampionSplashUrl(champId),
          description: champions[champId].title || "No description available",
          tier: championStats.tier || "C",
          winRate: championStats.winRate || 50,
          pickRate: championStats.pickRate || 5,
          banRate: championStats.banRate || 1,
          rankChange: championStats.rankChange || 0,
          patch: LATEST_VERSION,
          counters: championStats.counters || [],
          counteredBy: championStats.counteredBy || [],
          synergies: championStats.synergies || [],
          difficulty: Number(champions[champId].info?.difficulty) || championStats.difficulty || 5,
          earlyGameRating: championStats.earlyGameRating || 3,
          midGameRating: championStats.midGameRating || 3,
          lateGameRating: championStats.lateGameRating || 3,
          championClass: determineChampionClass(champId, champions[champId].tags || []),
          aiAdvice: championStats.aiAdvice || {
            earlyGame: "No early game advice available.",
            midGame: "No mid game advice available.",
            lateGame: "No late game advice available.",
            proTips: ["No pro tips available."],
          },
          recommendedRunes: championStats.recommendedRunes || {
            primaryPath: "Precision",
            primaryRunes: ["Conqueror", "Triumph", "LegendAlacrity", "CoupDeGrace"],
            secondaryPath: "Domination",
            secondaryRunes: ["SuddenImpact", "RelentlessHunter"],
          },
          recommendedItems: championStats.recommendedItems || {
            coreItems: ["3078", "3111", "3053"],
            situationalItems: ["3065", "3143", "3075"],
          },
          summonerSpells: championStats.summonerSpells || ["SummonerFlash", "SummonerSmite"],
          skillOrder: championStats.skillOrder || ["Q", "W", "E", "Q", "Q", "R"],
        })
      }
    }

    // Sort champions by tier (S > A > B > C) and then by win rate
    return jungleChampions.sort((a, b) => {
      const tierOrder = { S: 0, A: 1, B: 2, C: 3 }
      const aTier = a.tier || "C"
      const bTier = b.tier || "C"

      if (tierOrder[aTier] !== tierOrder[bTier]) {
        return tierOrder[aTier] - tierOrder[bTier]
      }
      // Then by win rate
      return (b.winRate || 0) - (a.winRate || 0)
    })
  } catch (error) {
    console.error("Error in getJungleChampions:", error)
    return getMockJungleChampions() // Fallback to mock data
  }
}

// Get top junglers (subset of jungle champions)
export async function getTopJunglers(count = 6): Promise<ChampionData[]> {
  try {
    const allJunglers = await getJungleChampions()
    return allJunglers.slice(0, count)
  } catch (error) {
    console.error("Error in getTopJunglers:", error)
    return getMockJungleChampions().slice(0, count) // Fallback to mock data
  }
}

// Get champion data by slug
export async function getChampionData(slug: string): Promise<ChampionData | null> {
  try {
    const allJunglers = await getJungleChampions()
    const champion = allJunglers.find((c) => c.slug === slug)
    return champion || null
  } catch (error) {
    console.error(`Error getting champion data for ${slug}:`, error)
    return null
  }
}

// Fallback mock data function
function getMockJungleChampions(): ChampionData[] {
  const mockChampions: ChampionData[] = [
    {
      id: "104",
      name: "Graves",
      slug: "graves",
      imageUrl: getChampionImageUrl("Graves"),
      splashUrl: getChampionSplashUrl("Graves"),
      description: "The Outlaw",
      tier: "S",
      winRate: 53,
      pickRate: 15,
      banRate: 8,
      rankChange: 2,
      patch: LATEST_VERSION,
      counters: ["Kha'Zix", "Lee Sin", "Elise"],
      counteredBy: ["Warwick", "Olaf", "Udyr"],
      synergies: [
        { champion: "Orianna", role: "Mid" },
        { champion: "Malphite", role: "Top" },
        { champion: "Ashe", role: "ADC" },
      ],
      difficulty: 6,
      earlyGameRating: 4,
      midGameRating: 5,
      lateGameRating: 3,
      championClass: "Marksman",
      aiAdvice: {
        earlyGame: "Focus on efficient clearing and counter-jungling.",
        midGame: "Secure objectives and help winning lanes snowball their advantage.",
        lateGame: "Position carefully in teamfights and focus on dealing damage safely.",
        proTips: [
          "Use your E to reset your auto-attack for faster clearing.",
          "Counter-jungle when you see the enemy jungler on the opposite side of the map.",
          "Prioritize Dragon control in the early game.",
          "Build adaptively based on the enemy team composition.",
        ],
      },
      recommendedRunes: {
        primaryPath: "Precision",
        primaryRunes: ["FleetFootwork", "Triumph", "LegendAlacrity", "CoupDeGrace"],
        secondaryPath: "Domination",
        secondaryRunes: ["SuddenImpact", "RelentlessHunter"],
      },
      recommendedItems: {
        coreItems: ["6672", "3006", "3031"],
        situationalItems: ["3156", "3139", "3814"],
      },
      summonerSpells: ["SummonerFlash", "SummonerSmite"],
      skillOrder: ["Q", "E", "W", "Q", "Q", "R", "Q", "E", "Q", "E", "R", "E", "E", "W", "W", "R", "W", "W"],
    },
    {
      id: "203",
      name: "Kindred",
      slug: "kindred",
      imageUrl: getChampionImageUrl("Kindred"),
      splashUrl: getChampionSplashUrl("Kindred"),
      description: "The Eternal Hunters",
      tier: "S",
      winRate: 52,
      pickRate: 12,
      banRate: 5,
      rankChange: 1,
      patch: LATEST_VERSION,
      counters: ["Kha'Zix", "Lee Sin", "Elise"],
      counteredBy: ["Warwick", "Olaf", "Udyr"],
      synergies: [
        { champion: "Orianna", role: "Mid" },
        { champion: "Malphite", role: "Top" },
        { champion: "Ashe", role: "ADC" },
      ],
      difficulty: 8,
      earlyGameRating: 3,
      midGameRating: 4,
      lateGameRating: 5,
      championClass: "Marksman",
      aiAdvice: {
        earlyGame: "Focus on marking and hunting jungle camps and champions.",
        midGame: "Secure objectives and collect marks to scale into late game.",
        lateGame: "Position carefully in teamfights and use your ultimate to save key allies.",
        proTips: [
          "Use your Q to kite jungle camps and reduce damage taken.",
          "Coordinate with your team when invading for marks.",
          "Your ultimate can be used offensively to dive towers.",
          "Build adaptively based on the enemy team composition.",
        ],
      },
      recommendedRunes: {
        primaryPath: "Precision",
        primaryRunes: ["PressTheAttack", "Triumph", "LegendAlacrity", "CoupDeGrace"],
        secondaryPath: "Domination",
        secondaryRunes: ["SuddenImpact", "RelentlessHunter"],
      },
      recommendedItems: {
        coreItems: ["6672", "3006", "3031"],
        situationalItems: ["3156", "3139", "3814"],
      },
      summonerSpells: ["SummonerFlash", "SummonerSmite"],
      skillOrder: ["Q", "W", "E", "Q", "Q", "R", "Q", "E", "Q", "E", "R", "E", "E", "W", "W", "R", "W", "W"],
    },
    // Add more mock champions as needed
  ]

  return mockChampions
}
