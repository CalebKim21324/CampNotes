import data from "@/data/champions.json"

const CDN = "https://ddragon.leagueoflegends.com/cdn"

export interface Champion {
  id: string
  name: string
  title: string
  tags: string[]
}

const champions = data.champions as Record<string, Champion>

/** Data Dragon's internal id differs from the name players use for a few champions. */
const SLUGS: Record<string, string> = { MonkeyKing: "wukong" }

export const championSlug = (id: string) => SLUGS[id] ?? id.toLowerCase()
export const getChampion = (id: string): Champion => champions[id]
export const championBySlug = (slug: string) => Object.values(champions).find((c) => championSlug(c.id) === slug)

export const portraitUrl = (id: string) => `${CDN}/${data.version}/img/champion/${id}.png`
// Data Dragon's centered splash for Fiddlesticks keeps an old spelling of the id.
const SPLASH_IDS: Record<string, string> = { Fiddlesticks: "FiddleSticks" }
export const splashUrl = (id: string) => `${CDN}/img/champion/centered/${SPLASH_IDS[id] ?? id}_0.jpg`
/** A skin's loading screen art, 308 x 560: the picture on a player's card while the game loads. */
export const loadingUrl = (id: string, skin = 0) => `${CDN}/img/champion/loading/${id}_${skin}.jpg`
export const profileIconUrl = (id: number) => `${CDN}/${data.version}/img/profileicon/${id}.png`
export const itemUrl = (id: string) => `${CDN}/${data.version}/img/item/${id}.png`
export const spellUrl = (image: string) => `${CDN}/${data.version}/img/spell/${image}`
/** Rune and shard icons, from the paths in lib/guide-data.ts. */
export const perkUrl = (icon: string) => `${CDN}/img/${icon}`
