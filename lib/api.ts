import type { ChampionData } from "./types"

// Riot API endpoints - these would be used with a real API key
const RIOT_API_KEY = process.env.RIOT_API_KEY || ""
const DDRAGON_BASE_URL = "https://ddragon.leagueoflegends.com/cdn"
const RIOT_API_BASE_URL = "https://na1.api.riotgames.com/lol"
const LATEST_VERSION = "15.10.1" // This would be fetched dynamically in a real implementation

// Function to get champion square image URL
export function getChampionImageUrl(championId: string): string {
  if (!championId) return "/generic-trophy-icon.png"
  try {
    return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/champion/${championId}.png`
  } catch (error) {
    console.error(`Error generating champion image URL for ${championId}:`, error)
    return "/generic-trophy-icon.png"
  }
}

// Function to get champion splash art URL
export function getChampionSplashUrl(championId: string, skinNum = 0): string {
  if (!championId) return "/fantasy-champion.png"
  try {
    return `${DDRAGON_BASE_URL}/img/champion/splash/${championId}_${skinNum}.jpg`
  } catch (error) {
    console.error(`Error generating champion splash URL for ${championId}:`, error)
    return "/fantasy-champion.png"
  }
}

// Function to get champion loading screen image URL
export function getChampionLoadingUrl(championId: string, skinNum = 0): string {
  if (!championId) return "/placeholder-thq4e.png"
  try {
    return `${DDRAGON_BASE_URL}/img/champion/loading/${championId}_${skinNum}.jpg`
  } catch (error) {
    console.error(`Error generating champion loading URL for ${championId}:`, error)
    return "/placeholder-thq4e.png"
  }
}

// Function to get champion ability image URL
export function getChampionAbilityUrl(championId: string, spellKey: string): string {
  if (!championId || !spellKey) return "/placeholder.svg?height=64&width=64"
  return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/spell/${championId}${spellKey}.png`
}

// Function to get item image URL
export function getItemImageUrl(itemId: string): string {
  if (!itemId) return "/placeholder.svg?height=64&width=64"
  return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/item/${itemId}.png`
}

// Function to get rune image URL
export function getRuneImageUrl(runePath: string, runeId: string): string {
  if (!runePath || !runeId) return "/placeholder.svg?height=64&width=64"
  return `https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/${runePath}/${runeId}/${runeId}.png`
}

// Function to get rune path image URL
export function getRunePathImageUrl(runePath: string): string {
  if (!runePath) return "/placeholder.svg?height=64&width=64"
  return `https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/${runePath}.png`
}

// In a real implementation, this would fetch from Riot API
// For now, we'll use the Data Dragon API which is publicly accessible
export async function fetchAllChampions(): Promise<any> {
  try {
    const response = await fetch(`${DDRAGON_BASE_URL}/${LATEST_VERSION}/data/en_US/champion.json`)
    const data = await response.json()
    return data.data
  } catch (error) {
    console.error("Error fetching champions:", error)
    return {}
  }
}

// In a real implementation, this would fetch from Riot API
export async function fetchChampionDetails(championId: string): Promise<any> {
  try {
    const response = await fetch(`${DDRAGON_BASE_URL}/${LATEST_VERSION}/data/en_US/champion/${championId}.json`)
    const data = await response.json()
    return data.data[championId]
  } catch (error) {
    console.error(`Error fetching details for champion ${championId}:`, error)
    return null
  }
}

// This would use the Riot API to get champion mastery data in a real implementation
async function fetchChampionMastery(summonerId: string, championId: string): Promise<any> {
  // In a real implementation:
  // const url = `${RIOT_API_BASE_URL}/champion-mastery/v4/champion-masteries/by-summoner/${summonerId}/by-champion/${championId}?api_key=${RIOT_API_KEY}`
  // const response = await fetch(url)
  // return await response.json()

  // For now, return mock data
  return {
    championId: championId,
    championLevel: 7,
    championPoints: 150000,
    lastPlayTime: Date.now() - 86400000, // 1 day ago
    championPointsSinceLastLevel: 0,
    championPointsUntilNextLevel: 0,
    chestGranted: true,
    tokensEarned: 3,
  }
}

// This would use the Riot API to get match data in a real implementation
async function fetchChampionMatchData(championId: string): Promise<any> {
  // In a real implementation, we would:
  // 1. Get a list of matches
  // 2. Filter for matches with the champion
  // 3. Analyze the data to get win rates, etc.

  // For now, return realistic mock data based on champion tier
  return getRealChampionStats(championId)
}

// Function to search champions by name
export async function searchChampions(query: string): Promise<ChampionData[]> {
  try {
    const champions = await getJungleChampions()
    if (!query) return champions

    const lowerQuery = query.toLowerCase()
    return champions.filter((champion) => {
      // Check if champion and its properties exist before accessing them
      if (!champion) return false

      const nameMatch = champion.name && champion.name.toLowerCase().includes(lowerQuery)
      const classMatch = champion.championClass && champion.championClass.toLowerCase().includes(lowerQuery)

      return nameMatch || classMatch
    })
  } catch (error) {
    console.error("Error searching champions:", error)
    return []
  }
}

// Function to get jungle champions
export async function getJungleChampions(): Promise<ChampionData[]> {
  // In a real implementation, you would filter champions based on their roles from the API
  const champions = await fetchAllChampions()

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
    "MonkeyKing", // Wukong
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
      // In a real implementation, we would fetch this data from the Riot API
      // For now, we'll use realistic mock data
      const championStats = getRealChampionStats(champId)

      jungleChampions.push({
        id: champions[champId].key,
        name: champions[champId].name,
        slug: champId.toLowerCase(),
        imageUrl: getChampionImageUrl(champId),
        splashUrl: getChampionSplashUrl(champId),
        description: champions[champId].title,
        tier: championStats.tier,
        winRate: championStats.winRate,
        pickRate: championStats.pickRate,
        banRate: championStats.banRate,
        rankChange: championStats.rankChange,
        patch: "15.10",
        counters: championStats.counters,
        counteredBy: championStats.counteredBy,
        synergies: championStats.synergies,
        difficulty: championStats.difficulty,
        earlyGameRating: championStats.earlyGameRating,
        midGameRating: championStats.midGameRating,
        lateGameRating: championStats.lateGameRating,
        championClass: determineChampionClass(champId),
        aiAdvice: championStats.aiAdvice,
        recommendedRunes: championStats.recommendedRunes,
        recommendedItems: championStats.recommendedItems,
        summonerSpells: championStats.summonerSpells,
        skillOrder: championStats.skillOrder,
      })
    } else {
      // For champions that might have different IDs in the API
      console.log(`Champion not found: ${champId}`)
    }
  }

  // Sort champions by tier (S > A > B > C) and then by win rate
  return jungleChampions.sort((a, b) => {
    const tierOrder = { S: 0, A: 1, B: 2, C: 3 }
    if (tierOrder[a.tier] !== tierOrder[b.tier]) {
      return tierOrder[a.tier] - tierOrder[b.tier]
    }
    // Then by win rate
    return b.winRate - a.winRate
  })
}

// Function to get top jungle champions
export async function getTopJunglers(limit = 6): Promise<ChampionData[]> {
  const champions = await getJungleChampions()
  return champions.slice(0, limit)
}

// Function to get champion data by slug
export async function getChampionData(slug: string): Promise<ChampionData | null> {
  const champions = await getJungleChampions()
  return champions.find((champion) => champion.slug === slug) || null
}

// Function to filter champions by class
export async function getChampionsByClass(championClass: string): Promise<ChampionData[]> {
  try {
    const champions = await getJungleChampions()
    if (!champions || champions.length === 0) {
      return []
    }

    if (championClass === "All") {
      return champions
    }

    return champions.filter((champion) => champion.championClass === championClass)
  } catch (error) {
    console.error("Error filtering champions by class:", error)
    return []
  }
}

// Helper function to get realistic champion stats based on current meta
// In a real implementation, this would come from the Riot API
function getRealChampionStats(championId: string): Partial<ChampionData> {
  // Current meta tier list data (based on realistic data)
  const championTiers: Record<string, string> = {
    // S Tier
    Hecarim: "S",
    Khazix: "S",
    Ekko: "S",
    Rammus: "S",
    Maokai: "S",
    Amumu: "S",
    // A Tier
    Vi: "A",
    Diana: "A",
    Evelynn: "A",
    Fiddlesticks: "A",
    Jarvan: "A",
    Nunu: "A",
    RekSai: "A",
    Sejuani: "A",
    Trundle: "A",
    Volibear: "A",
    MonkeyKing: "A",
    Zac: "A",
    // B Tier
    Gragas: "B",
    Ivern: "B",
    Karthus: "B",
    Poppy: "B",
    Skarner: "B",
    Taliyah: "B",
    Udyr: "B",
    Warwick: "B",
    XinZhao: "B",
    Shaco: "B",
    Rengar: "B",
    Nidalee: "B",
    // C Tier
    Elise: "C",
    Graves: "C",
    Kayn: "C",
    Kindred: "C",
    LeeSin: "C",
    Lillia: "C",
    Nocturne: "C",
    Pantheon: "C",
    Viego: "C",
    Belveth: "C",
    Sylas: "C",
    Talon: "C",
  }

  // Default to B tier if not specified
  const tier = championTiers[championId] || "B"

  // Generate realistic stats based on tier
  let winRateBase = 0
  let pickRateBase = 0
  let banRateBase = 0

  switch (tier) {
    case "S":
      winRateBase = 52.0
      pickRateBase = 8.0
      banRateBase = 4.0
      break
    case "A":
      winRateBase = 50.5
      pickRateBase = 6.0
      banRateBase = 2.5
      break
    case "B":
      winRateBase = 49.0
      pickRateBase = 4.0
      banRateBase = 1.0
      break
    case "C":
      winRateBase = 47.5
      pickRateBase = 2.0
      banRateBase = 0.5
      break
  }

  // Add some variation to make each champion unique
  const winRate = Number((winRateBase + (Math.random() * 1.5 - 0.75)).toFixed(1))
  const pickRate = Number((pickRateBase + (Math.random() * 2 - 1)).toFixed(1))
  const banRate = Number((banRateBase + (Math.random() * 1.5 - 0.75)).toFixed(1))

  // Generate rank change (-3 to +3)
  const rankChange = Math.floor(Math.random() * 7) - 3

  // Champion-specific data
  const specificData = getChampionSpecificData(championId)

  // Combine with general data
  return {
    tier,
    winRate,
    pickRate,
    banRate,
    rankChange,
    difficulty: specificData.difficulty || Math.floor(Math.random() * 5) + 3,
    earlyGameRating: specificData.earlyGameRating || Math.floor(Math.random() * 4) + 4,
    midGameRating: specificData.midGameRating || Math.floor(Math.random() * 4) + 5,
    lateGameRating: specificData.lateGameRating || Math.floor(Math.random() * 4) + 4,
    counters: specificData.counters || getRandomCounters(championId),
    counteredBy: specificData.counteredBy || getRandomCounteredBy(championId),
    synergies: specificData.synergies || getRandomSynergies(),
    aiAdvice: specificData.aiAdvice || getDefaultAIAdvice(championId),
    recommendedRunes: specificData.recommendedRunes || getDefaultRunes(championId),
    recommendedItems: specificData.recommendedItems || getDefaultItems(championId),
    summonerSpells: specificData.summonerSpells || ["SummonerFlash", "SummonerSmite"],
    skillOrder: specificData.skillOrder || getDefaultSkillOrder(championId),
  }
}

// Helper function to get random counters
function getRandomCounters(excludeChampion: string): string[] {
  const possibleCounters = [
    "Warwick",
    "Olaf",
    "Udyr",
    "Trundle",
    "XinZhao",
    "Nocturne",
    "Rengar",
    "Elise",
    "LeeSin",
  ].filter((champ) => champ !== excludeChampion)

  // Shuffle and take 3
  return shuffleArray(possibleCounters).slice(0, 3)
}

// Helper function to get random countered by
function getRandomCounteredBy(excludeChampion: string): string[] {
  const possibleCounteredBy = [
    "Khazix",
    "Graves",
    "Kindred",
    "Rammus",
    "Amumu",
    "Sejuani",
    "Zac",
    "Morgana",
    "Lillia",
  ].filter((champ) => champ !== excludeChampion)

  // Shuffle and take 3
  return shuffleArray(possibleCounteredBy).slice(0, 3)
}

// Helper function to get random synergies
function getRandomSynergies(): { champion: string; role: string }[] {
  const possibleSynergies = [
    { champion: "Orianna", role: "Mid" },
    { champion: "Yasuo", role: "Mid" },
    { champion: "Jinx", role: "ADC" },
    { champion: "Malphite", role: "Top" },
    { champion: "Yuumi", role: "Support" },
    { champion: "Galio", role: "Mid" },
    { champion: "Miss Fortune", role: "ADC" },
    { champion: "Thresh", role: "Support" },
    { champion: "Camille", role: "Top" },
    { champion: "Twisted Fate", role: "Mid" },
    { champion: "Ashe", role: "ADC" },
    { champion: "Leona", role: "Support" },
    { champion: "Katarina", role: "Mid" },
    { champion: "Gangplank", role: "Top" },
    { champion: "Anivia", role: "Mid" },
    { champion: "Renekton", role: "Top" },
    { champion: "Samira", role: "ADC" },
    { champion: "Lux", role: "Support" },
    { champion: "Kayle", role: "Top" },
    { champion: "Kog'Maw", role: "ADC" },
  ]

  // Shuffle and take 3
  return shuffleArray(possibleSynergies).slice(0, 3)
}

// Helper function to shuffle an array
function shuffleArray<T>(array: T[]): T[] {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

// Helper function to get default AI advice
function getDefaultAIAdvice(championId: string): {
  earlyGame: string
  midGame: string
  lateGame: string
  proTips: string[]
} {
  return {
    earlyGame: `Focus on efficient clearing and look for ganks when your abilities are available. ${championId} has good ${determineChampionClass(championId) === "Assassin" ? "burst damage" : determineChampionClass(championId) === "Tank" ? "crowd control" : determineChampionClass(championId) === "Mage" ? "area damage" : "dueling potential"} for early skirmishes.`,
    midGame: `Prioritize objectives and look for picks around the map. ${championId}'s ${determineChampionClass(championId) === "Assassin" ? "mobility" : determineChampionClass(championId) === "Tank" ? "tankiness" : determineChampionClass(championId) === "Mage" ? "area of effect abilities" : "versatility"} makes ${championId} strong in the mid game.`,
    lateGame: `Position carefully in team fights and focus on your role (${determineChampionClass(championId) === "Assassin" ? "assassinating priority targets" : determineChampionClass(championId) === "Tank" ? "engaging and peeling" : determineChampionClass(championId) === "Mage" ? "dealing area damage" : "dealing sustained damage"}).`,
    proTips: [
      `Use ${championId}'s abilities efficiently to maximize damage and utility`,
      "Track the enemy jungler to counter-gank or invade when they show on the opposite side",
      "Coordinate with your team for objective control",
      "Adapt your build based on the enemy team composition",
    ],
  }
}

// Helper function to get default runes
function getDefaultRunes(championId: string): {
  primaryPath: string
  primaryRunes: string[]
  secondaryPath: string
  secondaryRunes: string[]
  statRunes: string[]
} {
  const championClass = determineChampionClass(championId)

  switch (championClass) {
    case "Assassin":
      return {
        primaryPath: "Domination",
        primaryRunes: ["Electrocute", "SuddenImpact", "EyeballCollection", "RelentlessHunter"],
        secondaryPath: "Precision",
        secondaryRunes: ["Triumph", "CoupDeGrace"],
        statRunes: ["AdaptiveForce", "AdaptiveForce", "Armor"],
      }
    case "Tank":
      return {
        primaryPath: "Resolve",
        primaryRunes: ["Aftershock", "FontOfLife", "Conditioning", "Unflinching"],
        secondaryPath: "Precision",
        secondaryRunes: ["Triumph", "LegendAlacrity"],
        statRunes: ["AttackSpeed", "AdaptiveForce", "Armor"],
      }
    case "Mage":
      return {
        primaryPath: "Domination",
        primaryRunes: ["DarkHarvest", "CheapShot", "EyeballCollection", "UltimateHunter"],
        secondaryPath: "Sorcery",
        secondaryRunes: ["Transcendence", "Waterwalking"],
        statRunes: ["AdaptiveForce", "AdaptiveForce", "Armor"],
      }
    case "Fighter":
    default:
      return {
        primaryPath: "Precision",
        primaryRunes: ["Conqueror", "Triumph", "LegendAlacrity", "CoupDeGrace"],
        secondaryPath: "Domination",
        secondaryRunes: ["SuddenImpact", "RelentlessHunter"],
        statRunes: ["AttackSpeed", "AdaptiveForce", "Armor"],
      }
  }
}

// Helper function to get default items
function getDefaultItems(championId: string): {
  startingItems: string[]
  coreItems: string[]
  situationalItems: string[]
} {
  const championClass = determineChampionClass(championId)

  const startingItems = ["1103", "2031"] // Emberknife, Refillable Potion

  let coreItems: string[] = []
  let situationalItems: string[] = []

  switch (championClass) {
    case "Assassin":
      coreItems = ["6691", "3158", "3142"] // Duskblade, Ionian Boots, Youmuu's
      situationalItems = ["3814", "6676", "3156"] // Edge of Night, The Collector, Maw of Malmortius
      break
    case "Tank":
      coreItems = ["3068", "3111", "3143"] // Sunfire Aegis, Mercury's Treads, Randuin's Omen
      situationalItems = ["3075", "3065", "3083"] // Thornmail, Spirit Visage, Warmog's
      break
    case "Mage":
      coreItems = ["6653", "3020", "3089"] // Liandry's Anguish, Sorcerer's Shoes, Rabadon's
      situationalItems = ["3157", "3135", "4645"] // Zhonya's, Void Staff, Shadowflame
      break
    case "Fighter":
    default:
      coreItems = ["6631", "3047", "3071"] // Divine Sunderer, Plated Steelcaps, Black Cleaver
      situationalItems = ["3053", "3156", "3026"] // Sterak's Gage, Maw of Malmortius, Guardian Angel
      break
  }

  return {
    startingItems,
    coreItems,
    situationalItems,
  }
}

// Helper function to get default skill order
function getDefaultSkillOrder(championId: string): string[] {
  // This would be champion-specific in a real implementation
  return ["Q", "W", "E", "Q", "Q", "R", "Q", "E", "Q", "E", "R", "E", "E", "W", "W", "R", "W", "W"]
}

// Helper function to get champion-specific data
function getChampionSpecificData(championId: string): Partial<ChampionData> {
  // This would contain specific data for each champion
  // For brevity, I'll only include a few champions
  const specificData: Record<string, Partial<ChampionData>> = {
    Hecarim: {
      difficulty: 5,
      earlyGameRating: 7,
      midGameRating: 9,
      lateGameRating: 6,
      counters: ["Warwick", "Trundle", "Olaf"],
      counteredBy: ["Rammus", "Amumu", "Udyr"],
      synergies: [
        { champion: "Orianna", role: "Mid" },
        { champion: "Yuumi", role: "Support" },
        { champion: "Malphite", role: "Top" },
      ],
      aiAdvice: {
        earlyGame:
          "Focus on full clearing your jungle and look for ganks after level 4. Your E (Devastating Charge) provides strong gank potential, especially in lanes with CC.",
        midGame:
          "Prioritize Herald and Dragon control. Use your ultimate to engage team fights or to counter-gank. Build towards Trinity Force for damage or Divine Sunderer against tankier teams.",
        lateGame:
          "Look for flanks with your ultimate to disrupt the enemy backline. Position yourself to knock priority targets towards your team.",
        proTips: [
          "Use your E + R combo to bypass wards and gank from unexpected angles",
          "Your Q stacks movement speed, use it before engaging for maximum damage",
          "Ghost is often better than Flash on Hecarim for extended chases",
          "Consider building Dead Man's Plate for additional movement speed and burst damage",
        ],
      },
      recommendedRunes: {
        primaryPath: "Precision",
        primaryRunes: ["Conqueror", "Triumph", "LegendAlacrity", "CoupDeGrace"],
        secondaryPath: "Sorcery",
        secondaryRunes: ["Celerity", "Waterwalking"],
        statRunes: ["AdaptiveForce", "AdaptiveForce", "Armor"],
      },
      recommendedItems: {
        startingItems: ["1103", "2031"], // Emberknife, Refillable Potion
        coreItems: ["3078", "3111", "3053"], // Trinity Force, Mercury's Treads, Sterak's Gage
        situationalItems: ["3742", "3065", "3143"], // Dead Man's Plate, Spirit Visage, Randuin's Omen
      },
      skillOrder: ["Q", "W", "E", "Q", "Q", "R", "Q", "E", "Q", "E", "R", "E", "E", "W", "W", "R", "W", "W"],
    },
    Khazix: {
      difficulty: 6,
      earlyGameRating: 6,
      midGameRating: 8,
      lateGameRating: 7,
      counters: ["Rengar", "Elise", "Warwick"],
      counteredBy: ["Rammus", "Sejuani", "Zac"],
      synergies: [
        { champion: "Lux", role: "Support" },
        { champion: "Twisted Fate", role: "Mid" },
        { champion: "Ashe", role: "ADC" },
      ],
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and look for isolated targets to gank. Invade the enemy jungle when you spot them on the opposite side of the map.",
        midGame:
          "Evolve Q first for faster clear and dueling potential. Look for picks before objectives and use your invisibility to set up ambushes.",
        lateGame:
          "In team fights, wait for key cooldowns before going in. Target isolated carries and use your evolved R to reposition between kills.",
        proTips: [
          "Always try to proc your passive and attack isolated targets for bonus damage",
          "Use your jump to escape after securing a kill in team fights",
          "Consider evolving W second for team fight utility or E for mobility",
          "Ward deep in enemy jungle to track and hunt down the enemy jungler",
        ],
      },
      recommendedRunes: {
        primaryPath: "Domination",
        primaryRunes: ["Electrocute", "SuddenImpact", "EyeballCollection", "RelentlessHunter"],
        secondaryPath: "Precision",
        secondaryRunes: ["Triumph", "CoupDeGrace"],
        statRunes: ["AdaptiveForce", "AdaptiveForce", "Armor"],
      },
      recommendedItems: {
        startingItems: ["1103", "2031"], // Emberknife, Refillable Potion
        coreItems: ["6691", "3158", "3142"], // Duskblade, Ionian Boots, Youmuu's
        situationalItems: ["3814", "6676", "3156"], // Edge of Night, The Collector, Maw of Malmortius
      },
      skillOrder: ["Q", "W", "E", "Q", "Q", "R", "Q", "W", "Q", "W", "R", "W", "W", "E", "E", "R", "E", "E"],
    },
    Amumu: {
      difficulty: 3,
      earlyGameRating: 6,
      midGameRating: 7,
      lateGameRating: 8,
      counters: ["Olaf", "Trundle", "Udyr"],
      counteredBy: ["Khazix", "Graves", "Kindred"],
      synergies: [
        { champion: "Yasuo", role: "Mid" },
        { champion: "Miss Fortune", role: "ADC" },
        { champion: "Katarina", role: "Mid" },
      ],
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and look for ganks with your Q. Your level 3 ganks are strong, especially in lanes with follow-up damage.",
        midGame:
          "Look for team fights around objectives. Your ultimate can turn the tide of skirmishes, especially when combined with other AoE abilities.",
        lateGame:
          "In team fights, look to engage on multiple targets with your Q-R combo. Your ultimate can lock down the enemy team for your carries to follow up.",
        proTips: [
          "Your Q can be used to escape over walls or to engage on enemies",
          "Your W reduces damage taken, making you tankier in extended fights",
          "Your E applies stacks of your passive, increasing your damage against monsters and champions",
          "Your ultimate is one of the strongest engage tools in the game, try to hit multiple priority targets",
        ],
      },
      recommendedRunes: {
        primaryPath: "Resolve",
        primaryRunes: ["Aftershock", "FontOfLife", "Conditioning", "Unflinching"],
        secondaryPath: "Domination",
        secondaryRunes: ["CheapShot", "RelentlessHunter"],
        statRunes: ["AdaptiveForce", "AdaptiveForce", "Armor"],
      },
      recommendedItems: {
        startingItems: ["1103", "2031"], // Emberknife, Refillable Potion
        coreItems: ["3068", "3111", "3143"], // Sunfire Aegis, Mercury's Treads, Randuin's Omen
        situationalItems: ["3075", "3065", "3083"], // Thornmail, Spirit Visage, Warmog's
      },
      skillOrder: ["W", "E", "Q", "E", "E", "R", "E", "W", "E", "W", "R", "W", "W", "Q", "Q", "R", "Q", "Q"],
    },
    // Add more champions as needed
  }

  return specificData[championId] || {}
}

// Helper function to determine champion class based on champion ID
function determineChampionClass(championId: string): string {
  const assassins = ["Khazix", "Rengar", "Evelynn", "Ekko", "Shaco", "Talon", "Zed", "Qiyana", "Kayn", "Nocturne"]
  const tanks = ["Amumu", "Rammus", "Zac", "Sejuani", "Nunu", "Poppy", "Maokai", "Sion", "Malphite", "Nautilus", "Ornn"]
  const mages = ["Fiddlesticks", "Karthus", "Taliyah", "Lillia", "Gragas", "Ivern", "Diana", "Sylas", "Vex"]
  const fighters = [
    "Hecarim",
    "Vi",
    "JarvanIV",
    "Trundle",
    "Volibear",
    "MonkeyKing",
    "Udyr",
    "Olaf",
    "Warwick",
    "XinZhao",
    "Jax",
    "Sett",
    "Graves",
    "Viego",
    "Kindred",
    "LeeSin",
    "Pantheon",
    "RekSai",
    "Skarner",
    "Shyvana",
    "MasterYi",
    "Tryndamere",
    "Kled",
    "Gwen",
    "Briar",
    "Belveth",
    "Mordekaiser",
    "Nasus",
    "Urgot",
  ]

  if (assassins.includes(championId)) return "Assassin"
  if (tanks.includes(championId)) return "Tank"
  if (mages.includes(championId)) return "Mage"
  if (fighters.includes(championId)) return "Fighter"

  return "Fighter" // Default class
}
