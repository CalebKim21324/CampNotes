// Helper functions for Riot API

/**
 * Fetches the latest Data Dragon version
 */
export async function getLatestVersion(): Promise<string> {
  try {
    const response = await fetch("https://ddragon.leagueoflegends.com/api/versions.json")
    if (!response.ok) {
      throw new Error(`Failed to fetch versions: ${response.status}`)
    }
    const versions = await response.json()
    return versions[0] // First item is the latest version
  } catch (error) {
    console.error("Error fetching latest version:", error)
    return "15.10.1" // Fallback to a known version
  }
}

/**
 * Fetches champion data from the Riot API
 */
export async function fetchChampionData(championId: string, version = "15.10.1"): Promise<any> {
  try {
    // First try to get detailed champion data
    const response = await fetch(
      `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion/${championId}.json`,
    )
    if (!response.ok) {
      throw new Error(`Failed to fetch champion data: ${response.status}`)
    }
    const data = await response.json()
    return data.data[championId]
  } catch (error) {
    console.error(`Error fetching data for champion ${championId}:`, error)
    return null
  }
}

/**
 * Fetches item data from the Riot API
 */
export async function fetchItemData(version = "15.10.1"): Promise<any> {
  try {
    const response = await fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/item.json`)
    if (!response.ok) {
      throw new Error(`Failed to fetch item data: ${response.status}`)
    }
    const data = await response.json()
    return data.data
  } catch (error) {
    console.error("Error fetching item data:", error)
    return {}
  }
}

/**
 * Fetches summoner spell data from the Riot API
 */
export async function fetchSummonerSpellData(version = "15.10.1"): Promise<any> {
  try {
    const response = await fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/summoner.json`)
    if (!response.ok) {
      throw new Error(`Failed to fetch summoner spell data: ${response.status}`)
    }
    const data = await response.json()
    return data.data
  } catch (error) {
    console.error("Error fetching summoner spell data:", error)
    return {}
  }
}

/**
 * Parses champion ability data
 */
export function parseAbilityData(spell: any): {
  name: string
  description: string
  cooldown: string
  cost: string
  range: string
} {
  return {
    name: spell.name || "",
    description: spell.description || "",
    cooldown: spell.cooldownBurn || "",
    cost: spell.costBurn || "",
    range: spell.rangeBurn || "",
  }
}

/**
 * Gets champion abilities
 */
export function getChampionAbilities(championData: any): any[] {
  if (!championData || !championData.spells) {
    return []
  }

  return championData.spells.map((spell: any) => ({
    id: spell.id,
    name: spell.name,
    description: spell.description,
    image: `https://ddragon.leagueoflegends.com/cdn/15.10.1/img/spell/${spell.image.full}`,
    cooldown: spell.cooldownBurn,
    cost: spell.costBurn,
    range: spell.rangeBurn,
  }))
}
