import type { ChampionData } from "./types"

// Riot API endpoints
const DDRAGON_BASE_URL = "https://ddragon.leagueoflegends.com/cdn"
const LATEST_VERSION = "15.10.1" // This would ideally be fetched dynamically
const CHAMPION_API_URL = "https://developer.riotgames.com/apis#champion-v3/GET_getChampionInfo"

// Function to get champion square image URL
export function getChampionImageUrl(championId: string): string {
  return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/champion/${championId}.png`
}

// Function to get champion splash art URL
export function getChampionSplashUrl(championId: string, skinNum = 0): string {
  return `${DDRAGON_BASE_URL}/img/champion/splash/${championId}_${skinNum}.jpg`
}

// Function to get champion loading screen image URL
export function getChampionLoadingUrl(championId: string, skinNum = 0): string {
  return `${DDRAGON_BASE_URL}/img/champion/loading/${championId}_${skinNum}.jpg`
}

// Function to get champion ability image URL
export function getChampionAbilityUrl(spellId: string): string {
  return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/spell/${spellId}.png`
}

// Function to get item image URL
export function getItemImageUrl(itemId: string): string {
  return `${DDRAGON_BASE_URL}/${LATEST_VERSION}/img/item/${itemId}.png`
}

// Function to fetch all champions data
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

// Function to fetch detailed champion data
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

// Function to get jungle champions
export async function getJungleChampions(): Promise<ChampionData[]> {
  // In a real implementation, you would filter champions based on their roles
  // For now, we'll use our mock data but with real images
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
  ]

  const jungleChampions: ChampionData[] = []

  for (const champId of jungleChampionIds) {
    if (champions[champId]) {
      const mockData = getMockDataForChampion(champId)

      jungleChampions.push({
        ...mockData,
        id: champions[champId].key,
        name: champions[champId].name,
        slug: champId.toLowerCase(),
        imageUrl: getChampionImageUrl(champId),
        description: champions[champId].title,
      })
    }
  }

  return jungleChampions
}

// Function to get top jungle champions
export async function getTopJunglers(limit = 6): Promise<ChampionData[]> {
  const champions = await getJungleChampions()
  return champions.sort((a, b) => b.winRate - a.winRate).slice(0, limit)
}

// Function to get champion data by slug
export async function getChampionData(slug: string): Promise<ChampionData | null> {
  const champions = await getJungleChampions()
  return champions.find((champion) => champion.slug === slug) || null
}

// Helper function to get mock data for a champion
// In a real app, this would come from a database or API
function getMockDataForChampion(championId: string): Partial<ChampionData> {
  const mockData: Record<string, Partial<ChampionData>> = {
    Hecarim: {
      tier: 1,
      winRate: 52.4,
      pickRate: 8.7,
      banRate: 4.2,
      rankChange: 2,
      patch: "15.10",
      counters: ["Warwick", "Trundle", "Olaf"],
      counteredBy: ["Rammus", "Amumu", "Udyr"],
      synergies: [
        { champion: "Orianna", role: "Mid" },
        { champion: "Yuumi", role: "Support" },
        { champion: "Malphite", role: "Top" },
      ],
      difficulty: 5,
      earlyGameRating: 7,
      midGameRating: 9,
      lateGameRating: 6,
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
    },
    Vi: {
      tier: 1,
      winRate: 51.8,
      pickRate: 7.2,
      banRate: 3.1,
      rankChange: -1,
      patch: "15.10",
      counters: ["XinZhao", "Elise", "Nocturne"],
      counteredBy: ["Olaf", "Morgana", "Graves"],
      synergies: [
        { champion: "Yasuo", role: "Mid" },
        { champion: "Jinx", role: "ADC" },
        { champion: "Galio", role: "Mid" },
      ],
      difficulty: 4,
      earlyGameRating: 8,
      midGameRating: 7,
      lateGameRating: 5,
      aiAdvice: {
        earlyGame:
          "Start with a Red buff clear and look for early ganks at level 3. Your Q-E-W combo provides good burst damage and CC for successful ganks.",
        midGame:
          "Focus on securing objectives and picking off isolated targets. Your ultimate is perfect for locking down priority targets in skirmishes.",
        lateGame:
          "In team fights, use your ultimate to dive the backline and disrupt key carries. Be careful not to get kited after using your engage tools.",
        proTips: [
          "Charge your Q fully when ganking to maximize the distance and CC duration",
          "Use your E as an auto-attack reset for faster clear and more damage",
          "Your ultimate makes you unstoppable, use it to avoid CC",
          "Consider building Eclipse for damage or Divine Sunderer against tankier teams",
        ],
      },
    },
    Khazix: {
      tier: 1,
      winRate: 50.6,
      pickRate: 9.3,
      banRate: 5.8,
      rankChange: 0,
      patch: "15.10",
      counters: ["Rengar", "Elise", "Warwick"],
      counteredBy: ["Rammus", "Sejuani", "Zac"],
      synergies: [
        { champion: "Lux", role: "Support" },
        { champion: "Twisted Fate", role: "Mid" },
        { champion: "Ashe", role: "ADC" },
      ],
      difficulty: 6,
      earlyGameRating: 6,
      midGameRating: 8,
      lateGameRating: 7,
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
    },
    Graves: {
      tier: 2,
      winRate: 49.5,
      pickRate: 6.8,
      banRate: 2.4,
      rankChange: -3,
      patch: "15.10",
      counters: ["Vi", "XinZhao", "Trundle"],
      counteredBy: ["Kindred", "Khazix", "Nidalee"],
      synergies: [
        { champion: "Leona", role: "Support" },
        { champion: "Orianna", role: "Mid" },
        { champion: "Renekton", role: "Top" },
      ],
      difficulty: 7,
      earlyGameRating: 7,
      midGameRating: 6,
      lateGameRating: 8,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and counter-jungling. Your strong dueling potential allows you to invade and contest scuttle crabs effectively.",
        midGame:
          "Prioritize farm and objectives over ganks unless there's a clear opportunity. Build towards Eclipse or Galeforce depending on the enemy team composition.",
        lateGame:
          "Position like an ADC in team fights, using your E to reposition and kite. Your smoke screen can disrupt enemy carries and create opportunities for your team.",
        proTips: [
          "Use terrain to bounce your auto-attacks for maximum damage",
          "Your E resets on hitting champions, use this for extended fights",
          "Smoke screen is powerful for zoning in choke points during objective fights",
          "Consider building lethality against squishies or bruiser items against tanks",
        ],
      },
    },
    Viego: {
      tier: 2,
      winRate: 50.2,
      pickRate: 8.1,
      banRate: 4.7,
      rankChange: 1,
      patch: "15.10",
      counters: ["Warwick", "Trundle", "Nocturne"],
      counteredBy: ["Rammus", "Poppy", "Volibear"],
      synergies: [
        { champion: "Diana", role: "Mid" },
        { champion: "Nautilus", role: "Support" },
        { champion: "Aatrox", role: "Top" },
      ],
      difficulty: 6,
      earlyGameRating: 6,
      midGameRating: 7,
      lateGameRating: 8,
      aiAdvice: {
        earlyGame:
          "Focus on full clearing and look for ganks with your W stun. Your level 3 ganks are strong, especially in lanes with follow-up CC.",
        midGame:
          "Prioritize skirmishes where you can get resets from possessions. Look to snowball your lead by securing objectives and invading the enemy jungle.",
        lateGame:
          "In team fights, focus on getting the first reset, then chain possessions to turn the tide. Target the most valuable enemies to possess based on the situation.",
        proTips: [
          "Use your E to gank from unexpected angles and for the attack speed boost",
          "When possessing an enemy, prioritize using their highest impact abilities first",
          "Your ultimate can be used as an execute or to dodge important abilities",
          "Build Blade of the Ruined King first for strong dueling potential",
        ],
      },
    },
    Kayn: {
      tier: 2,
      winRate: 49.8,
      pickRate: 10.2,
      banRate: 6.3,
      rankChange: 0,
      patch: "15.10",
      counters: ["Kindred", "LeeSin", "Khazix"],
      counteredBy: ["Warwick", "Udyr", "Trundle"],
      synergies: [
        { champion: "Malphite", role: "Top" },
        { champion: "Lulu", role: "Support" },
        { champion: "Syndra", role: "Mid" },
      ],
      difficulty: 7,
      earlyGameRating: 5,
      midGameRating: 7,
      lateGameRating: 9,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and collecting orbs for your transformation. Use your E to gank through walls and surprise enemies.",
        midGame:
          "Choose your form based on the enemy team composition: Red for tanky teams, Blue for squishy teams. Prioritize objectives and look for picks.",
        lateGame:
          "As Red Kayn, engage and disrupt the enemy team while sustaining through damage. As Blue Kayn, look for flanks to eliminate priority targets.",
        proTips: [
          "Use your E to scout and gather information about the enemy jungle",
          "Your Q can be used to hop over small walls for faster clear",
          "Red Kayn excels in extended fights, while Blue Kayn wants to get in and out quickly",
          "Consider your team's needs when choosing your form, not just the enemy composition",
        ],
      },
    },
    Kindred: {
      tier: 3,
      winRate: 48.7,
      pickRate: 5.4,
      banRate: 1.8,
      rankChange: 2,
      patch: "15.10",
      counters: ["Graves", "Khazix", "Rengar"],
      counteredBy: ["Warwick", "Rammus", "Hecarim"],
      synergies: [
        { champion: "Taric", role: "Support" },
        { champion: "Zilean", role: "Mid" },
        { champion: "Ornn", role: "Top" },
      ],
      difficulty: 8,
      earlyGameRating: 6,
      midGameRating: 7,
      lateGameRating: 9,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and securing your marked camps. Coordinate with your team to contest enemy jungle marks when possible.",
        midGame:
          "Prioritize objectives and look for skirmishes where your ultimate can turn the tide. Continue collecting marks to increase your range and damage.",
        lateGame:
          "Position like an ADC in team fights, using your ultimate to deny enemy burst or save key allies. With enough marks, you become one of the strongest late-game carries.",
        proTips: [
          "Use your Q over walls to kite jungle camps and save health",
          "Your W slows enemies, making it easier to land your E follow-up",
          "Time your ultimate carefully to deny enemy executes or ultimates",
          "Prioritize marks on Scuttle Crabs and enemy champions for faster scaling",
        ],
      },
    },
    LeeSin: {
      tier: 3,
      winRate: 47.5,
      pickRate: 11.3,
      banRate: 5.2,
      rankChange: -2,
      patch: "15.10",
      counters: ["Udyr", "Trundle", "Warwick"],
      counteredBy: ["Khazix", "Graves", "Kindred"],
      synergies: [
        { champion: "Yasuo", role: "Mid" },
        { champion: "Thresh", role: "Support" },
        { champion: "Gnar", role: "Top" },
      ],
      difficulty: 9,
      earlyGameRating: 9,
      midGameRating: 7,
      lateGameRating: 5,
      aiAdvice: {
        earlyGame:
          "Focus on aggressive early ganks and invades. Your mobility and dueling potential make you one of the strongest early game junglers.",
        midGame:
          "Look for picks and skirmishes around objectives. Your kick can create game-changing plays by isolating key targets or insec'ing carries into your team.",
        lateGame:
          "Transition to more of a peeling role for your carries as your damage falls off. Look for creative kick angles to disrupt the enemy team.",
        proTips: [
          "Practice ward-hopping (W to wards) for mobility and escapes",
          "Your E reveals invisible units, use it against champions like Shaco or Kha'Zix",
          "Insec combo: Q > Q > Ward behind > W > R to kick enemy towards your team",
          "Consider building more tanky in the late game to remain relevant",
        ],
      },
    },
    XinZhao: {
      tier: 1,
      winRate: 52.1,
      pickRate: 7.8,
      banRate: 3.5,
      rankChange: 3,
      patch: "15.10",
      counters: ["Olaf", "Udyr", "Warwick"],
      counteredBy: ["Khazix", "Kayn", "Kindred"],
      synergies: [
        { champion: "Galio", role: "Mid" },
        { champion: "Leona", role: "Support" },
        { champion: "Camille", role: "Top" },
      ],
      difficulty: 4,
      earlyGameRating: 9,
      midGameRating: 7,
      lateGameRating: 4,
      aiAdvice: {
        earlyGame:
          "Focus on early ganks and skirmishes. Your level 2 and 3 ganks are extremely powerful with point-and-click CC from E and knockup from Q.",
        midGame:
          "Look for picks and invades when you have lane priority. Your ultimate can be used defensively to isolate yourself from enemy backline damage.",
        lateGame:
          "Transition to a more frontline role, focusing on peeling for your carries. Your damage falls off, but your CC remains valuable.",
        proTips: [
          "Use your E-Q-W combo for maximum burst damage in ganks",
          "Your passive gives bonus range on every third attack, use it to last hit camps or extend your reach in ganks",
          "Your ultimate makes you immune to damage from champions outside its radius, use it to dive towers or isolate key targets",
          "Consider building more tanky in the late game to remain relevant",
        ],
      },
    },
    Pantheon: {
      tier: 2,
      winRate: 49.9,
      pickRate: 6.5,
      banRate: 2.1,
      rankChange: 4,
      patch: "15.10",
      counters: ["Amumu", "Zac", "Rammus"],
      counteredBy: ["Olaf", "Udyr", "Warwick"],
      synergies: [
        { champion: "Twisted Fate", role: "Mid" },
        { champion: "Taliyah", role: "Mid" },
        { champion: "Shen", role: "Top" },
      ],
      difficulty: 5,
      earlyGameRating: 9,
      midGameRating: 6,
      lateGameRating: 4,
      aiAdvice: {
        earlyGame:
          "Focus on early ganks with your point-and-click stun. Your level 3 ganks are extremely powerful, especially when lanes have follow-up CC.",
        midGame:
          "Use your ultimate to counter-gank or secure objectives. Look for picks and skirmishes around dragon and herald.",
        lateGame:
          "Your damage falls off, so focus on peeling for your carries and looking for picks on isolated targets. Build more tanky to remain relevant.",
        proTips: [
          "Use your E to block tower shots when diving",
          "Your W is a point-and-click stun, making it reliable for ganks",
          "Empowered W gives you three quick auto attacks, great for Conqueror stacking and Press the Attack",
          "Your ultimate can be used to escape bad situations or to quickly return to lane after backing",
        ],
      },
    },
    Nocturne: {
      tier: 2,
      winRate: 50.3,
      pickRate: 5.9,
      banRate: 3.2,
      rankChange: 0,
      patch: "15.10",
      counters: ["Olaf", "Graves", "Kindred"],
      counteredBy: ["Rammus", "Warwick", "Udyr"],
      synergies: [
        { champion: "Shen", role: "Top" },
        { champion: "Twisted Fate", role: "Mid" },
        { champion: "Galio", role: "Mid" },
      ],
      difficulty: 5,
      earlyGameRating: 6,
      midGameRating: 8,
      lateGameRating: 7,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing to reach level 6 as quickly as possible. Your pre-6 ganks are decent with your fear, but your power spike comes with your ultimate.",
        midGame:
          "Use your ultimate to gank lanes from unexpected angles or to counter-gank. Look for isolated targets and coordinate with your team for follow-up.",
        lateGame:
          "In team fights, look to dive the backline and eliminate priority targets. Be careful not to get kited after using your engage tools.",
        proTips: [
          "Your spell shield can block crucial CC, time it carefully",
          "Use your Q trail for bonus AD and movement speed when chasing",
          "Your fear tether has a slight delay, so position yourself to maintain the tether",
          "Consider building more bruiser items in the late game to survive after engaging",
        ],
      },
    },
    Warwick: {
      tier: 1,
      winRate: 51.5,
      pickRate: 6.2,
      banRate: 2.8,
      rankChange: 1,
      patch: "15.10",
      counters: ["Olaf", "Udyr", "Nocturne"],
      counteredBy: ["Kindred", "Graves", "Lillia"],
      synergies: [
        { champion: "Singed", role: "Top" },
        { champion: "Yuumi", role: "Support" },
        { champion: "Orianna", role: "Mid" },
      ],
      difficulty: 3,
      earlyGameRating: 8,
      midGameRating: 7,
      lateGameRating: 5,
      aiAdvice: {
        earlyGame:
          "Focus on early ganks and invades. Your blood scent passive helps you track low health enemies, making you excellent at counter-ganking.",
        midGame:
          "Look for picks and skirmishes around objectives. Your ultimate is perfect for locking down priority targets in skirmishes.",
        lateGame:
          "In team fights, use your fear and ultimate to disrupt key carries. Build tanky to survive after engaging.",
        proTips: [
          "Your Q can follow dashes and flashes if timed correctly",
          "Hold E until you're taking significant damage to maximize damage reduction",
          "Your passive gives you movement speed towards low health enemies, use this for ganking and chasing",
          "Consider building Titanic Hydra for better clear speed and damage scaling",
        ],
      },
    },
    Udyr: {
      tier: 3,
      winRate: 48.2,
      pickRate: 4.8,
      banRate: 1.5,
      rankChange: -1,
      patch: "15.10",
      counters: ["Trundle", "Olaf", "Warwick"],
      counteredBy: ["Kindred", "Lillia", "Graves"],
      synergies: [
        { champion: "Orianna", role: "Mid" },
        { champion: "Ashe", role: "ADC" },
        { champion: "Sejuani", role: "Top" },
      ],
      difficulty: 4,
      earlyGameRating: 7,
      midGameRating: 6,
      lateGameRating: 5,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and counter-jungling. Your strong dueling potential allows you to invade and contest scuttle crabs effectively.",
        midGame:
          "Prioritize objectives and look for picks. Your speed makes you excellent at split-pushing and applying map pressure.",
        lateGame:
          "In team fights, focus on peeling for your carries or diving the backline depending on your build. Your stun is valuable for disrupting key targets.",
        proTips: [
          "Alternate between Phoenix and Bear stance for maximum clear speed",
          "Your Bear stance gives you movement speed and a stun, making it excellent for ganking",
          "Turtle stance provides sustain in extended fights and jungle clearing",
          "Consider building a mix of tank and damage items to remain relevant throughout the game",
        ],
      },
    },
    Shaco: {
      tier: 3,
      winRate: 48.5,
      pickRate: 5.1,
      banRate: 3.7,
      rankChange: -2,
      patch: "15.10",
      counters: ["Rengar", "LeeSin", "Warwick"],
      counteredBy: ["Rammus", "Udyr", "Hecarim"],
      synergies: [
        { champion: "Ivern", role: "Support" },
        { champion: "Neeko", role: "Mid" },
        { champion: "Teemo", role: "Top" },
      ],
      difficulty: 8,
      earlyGameRating: 8,
      midGameRating: 7,
      lateGameRating: 6,
      aiAdvice: {
        earlyGame:
          "Focus on creative gank paths using your Q invisibility. Set up boxes at camps before they spawn for a healthier clear.",
        midGame:
          "Look for picks on isolated targets and split push with your clone. Your boxes can provide vision control and zone control around objectives.",
        lateGame:
          "In team fights, look to assassinate priority targets or peel for your carries with boxes. Your clone can be used to bait important cooldowns.",
        proTips: [
          "Place boxes behind you when clearing camps to maximize clear efficiency",
          "Your clone can tank tower shots and objectives",
          "Use your Q over walls for unexpected gank angles",
          "Consider building AP for box damage or AD for assassination potential",
        ],
      },
    },
    Elise: {
      tier: 2,
      winRate: 49.7,
      pickRate: 4.5,
      banRate: 1.2,
      rankChange: 0,
      patch: "15.10",
      counters: ["Udyr", "Warwick", "Olaf"],
      counteredBy: ["Khazix", "Graves", "Kindred"],
      synergies: [
        { champion: "Renekton", role: "Top" },
        { champion: "Twisted Fate", role: "Mid" },
        { champion: "Leona", role: "Support" },
      ],
      difficulty: 7,
      earlyGameRating: 9,
      midGameRating: 7,
      lateGameRating: 4,
      aiAdvice: {
        earlyGame:
          "Focus on early ganks with your cocoon stun. Your level 3 tower dives are extremely powerful with spider form's rappel to drop tower aggro.",
        midGame:
          "Look for picks and skirmishes around objectives. Your burst damage and stun make you excellent at catching out priority targets.",
        lateGame:
          "Your damage falls off, so focus on landing crucial cocoons to catch out enemies. Build more utility items to remain relevant.",
        proTips: [
          "Start ganks in human form for the ranged stun, then switch to spider form for the gap closer and execute damage",
          "Your spider form's rappel can be used to dodge abilities and tower shots",
          "Human form Q does more damage to higher health targets, while spider form Q executes low health targets",
          "Consider building magic penetration items to maximize your burst damage",
        ],
      },
    },
    Nidalee: {
      tier: 3,
      winRate: 47.8,
      pickRate: 3.9,
      banRate: 0.8,
      rankChange: -1,
      patch: "15.10",
      counters: ["Khazix", "Rengar", "Nocturne"],
      counteredBy: ["Warwick", "Rammus", "Udyr"],
      synergies: [
        { champion: "Renekton", role: "Top" },
        { champion: "Twisted Fate", role: "Mid" },
        { champion: "Leona", role: "Support" },
      ],
      difficulty: 9,
      earlyGameRating: 8,
      midGameRating: 7,
      lateGameRating: 5,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and invading the enemy jungle. Your spear and pounce combo allows for fast clear and mobility.",
        midGame:
          "Look for picks with your spears and coordinate with your team for follow-up. Your healing can sustain your team during objective fights.",
        lateGame:
          "Your damage falls off, so focus on poking with spears before fights and providing healing for your team. Build more utility items to remain relevant.",
        proTips: [
          "Place traps at entrances to your jungle to track the enemy jungler",
          "Your cougar form pounce resets on hunted targets, use this for faster clear and mobility",
          "Human form provides range and healing, while cougar form provides mobility and execution damage",
          "Consider building a mix of AP and utility items to maximize your impact throughout the game",
        ],
      },
    },
    Rengar: {
      tier: 2,
      winRate: 49.3,
      pickRate: 4.2,
      banRate: 2.5,
      rankChange: 1,
      patch: "15.10",
      counters: ["Khazix", "Graves", "Kindred"],
      counteredBy: ["Rammus", "Warwick", "Udyr"],
      synergies: [
        { champion: "Ivern", role: "Support" },
        { champion: "Orianna", role: "Mid" },
        { champion: "Shen", role: "Top" },
      ],
      difficulty: 8,
      earlyGameRating: 7,
      midGameRating: 8,
      lateGameRating: 7,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and tracking the enemy jungler. Your leap from bushes gives you strong gank potential in lanes with bushes.",
        midGame:
          "Look for picks with your ultimate and coordinate with your team for follow-up. Your ferocity system allows for strong dueling potential.",
        lateGame:
          "In team fights, use your ultimate to assassinate priority targets or to provide vision of the enemy team. Build according to your team's needs.",
        proTips: [
          "Maintain ferocity stacks between camps for faster clear and stronger ganks",
          "Your empowered abilities provide different utility: Q for damage, W for healing, E for root",
          "Use bushes to your advantage for extra leaps during fights",
          "Consider building lethality for assassination or bruiser items for sustained fighting",
        ],
      },
    },
    Zac: {
      tier: 1,
      winRate: 51.2,
      pickRate: 5.7,
      banRate: 2.3,
      rankChange: 2,
      patch: "15.10",
      counters: ["Kindred", "Trundle", "Olaf"],
      counteredBy: ["Lee Sin", "Morgana", "Janna"],
      synergies: [
        { champion: "Orianna", role: "Mid" },
        { champion: "Miss Fortune", role: "ADC" },
        { champion: "Yasuo", role: "Mid" },
      ],
      difficulty: 5,
      earlyGameRating: 6,
      midGameRating: 8,
      lateGameRating: 9,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and looking for gank opportunities with your long-range E. Your passive blobs provide sustain during clearing.",
        midGame:
          "Look for team fights and skirmishes around objectives. Your CC chain and engage potential make you excellent at starting fights.",
        lateGame:
          "In team fights, look to engage on multiple targets with your E and R. Your passive makes you difficult to kill, allowing you to disrupt the enemy team for extended periods.",
        proTips: [
          "Use your E from unexpected angles for surprise ganks",
          "Your Q can hit multiple targets and terrain, use it to maximize CC",
          "Pick up your blobs to reduce your cooldowns and sustain in fights",
          "Consider building full tank with CDR to maximize your disruption potential",
        ],
      },
    },
    Lillia: {
      tier: 2,
      winRate: 49.6,
      pickRate: 4.3,
      banRate: 1.1,
      rankChange: 0,
      patch: "15.10",
      counters: ["Khazix", "Rengar", "Nocturne"],
      counteredBy: ["Udyr", "Warwick", "Rammus"],
      synergies: [
        { champion: "Orianna", role: "Mid" },
        { champion: "Malphite", role: "Top" },
        { champion: "Ashe", role: "ADC" },
      ],
      difficulty: 7,
      earlyGameRating: 6,
      midGameRating: 7,
      lateGameRating: 8,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing with your Q and passive. Your movement speed allows for fast clear and good mobility between camps.",
        midGame:
          "Look for skirmishes and team fights around objectives. Your ultimate can turn fights by putting multiple enemies to sleep.",
        lateGame:
          "In team fights, kite around the edges, applying your passive to multiple targets before using your ultimate. Your movement speed makes you difficult to catch.",
        proTips: [
          "Maintain your passive stacks for maximum movement speed and clear efficiency",
          "Your E can check bushes and provide vision from a safe distance",
          "Time your ultimate carefully to maximize the sleep duration on priority targets",
          "Consider building a mix of AP and tanky items to survive while dealing damage",
        ],
      },
    },
    Belveth: {
      tier: 1,
      winRate: 51.7,
      pickRate: 6.9,
      banRate: 4.5,
      rankChange: 3,
      patch: "15.10",
      counters: ["Rammus", "Warwick", "Trundle"],
      counteredBy: ["Khazix", "Rengar", "Graves"],
      synergies: [
        { champion: "Yuumi", role: "Support" },
        { champion: "Orianna", role: "Mid" },
        { champion: "Malphite", role: "Top" },
      ],
      difficulty: 6,
      earlyGameRating: 5,
      midGameRating: 7,
      lateGameRating: 9,
      aiAdvice: {
        earlyGame:
          "Focus on efficient clearing and scaling. Your attack speed passive makes you excellent at taking objectives and dueling.",
        midGame:
          "Look for skirmishes and objective control. After killing epic monsters or champions, use your ultimate to create void coral and spawn voidlings.",
        lateGame:
          "In team fights, use your mobility to dive the backline or peel for your carries. Your true form after ultimate makes you extremely powerful in extended fights.",
        proTips: [
          "Stack your passive on camps and champions for increased attack speed",
          "Your E damage reduction can be used to tank tower shots and survive burst damage",
          "Use your Q to dash through walls for unexpected gank paths",
          "Consider building on-hit items to maximize your attack speed scaling",
        ],
      },
    },
  }

  // Return mock data for the champion or a default object if not found
  return (
    mockData[championId] || {
      tier: 3,
      winRate: 48.0,
      pickRate: 5.0,
      banRate: 2.0,
      rankChange: 0,
      patch: "15.10",
      counters: ["Champion1", "Champion2", "Champion3"],
      counteredBy: ["Champion4", "Champion5", "Champion6"],
      synergies: [
        { champion: "Champion7", role: "Mid" },
        { champion: "Champion8", role: "Support" },
        { champion: "Champion9", role: "Top" },
      ],
      difficulty: 5,
      earlyGameRating: 5,
      midGameRating: 5,
      lateGameRating: 5,
      aiAdvice: {
        earlyGame: "Generic early game advice.",
        midGame: "Generic mid game advice.",
        lateGame: "Generic late game advice.",
        proTips: ["Generic tip 1", "Generic tip 2", "Generic tip 3", "Generic tip 4"],
      },
    }
  )
}
