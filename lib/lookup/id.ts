/** A player's name in every Riot game: "Klove#Caleb" is the name and its tag. */
export interface RiotId {
  name: string
  tag: string
}

/** The servers that can be looked up. The tier list is from North America too. */
export const REGIONS = { na: "North America" } as const
export type Region = keyof typeof REGIONS
export const isRegion = (text: string): text is Region => Object.hasOwn(REGIONS, text)

export const riotIdText = ({ name, tag }: RiotId) => `${name}#${tag}`

/** Riot allows 3 to 16 characters in a name and 3 to 5 letters or digits in a tag, in any alphabet. */
function riotId(name: string, tag: string): RiotId | null {
  const length = [...name].length
  return length >= 3 && length <= 16 && !name.includes("#") && /^[\p{L}\p{N}]{3,5}$/u.test(tag) ? { name, tag } : null
}

/** What someone typed or pasted, or null if it isn't a Riot ID. Copied from League, one has invisible marks around it. */
export function parseRiotId(text: string): RiotId | null {
  const [name, tag, ...rest] = text.replace(/\p{Cf}/gu, "").split("#").map((part) => part.trim().replace(/\s+/g, " "))
  return tag === undefined || rest.length ? null : riotId(name, tag)
}

/** A player's page, spelled the way op.gg does it: /players/na/Klove-Caleb. */
export const playerPath = (region: Region, { name, tag }: RiotId) => `/players/${region}/${encodeURIComponent(`${name}-${tag}`)}`

/** The Riot ID in a page's address, or null. Only a name can have a dash of its own, so the last one is in front of the tag. */
export function riotIdFromPath(segment: string): RiotId | null {
  let text: string
  try {
    text = decodeURIComponent(segment)
  } catch {
    return null
  }
  const dash = text.lastIndexOf("-")
  return dash < 0 ? null : riotId(text.slice(0, dash), text.slice(dash + 1))
}
