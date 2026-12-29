import { championsOf } from "@/lib/lookup/champions"
import { parseRiotId, playerPath, type Region, type RiotId } from "@/lib/lookup/id"
import type { Player } from "@/lib/lookup/types"
import { owner, peak } from "@/lib/owner"
import { getHabits, getReviews } from "@/lib/reviews"

/*
 * Caleb's own page. It's the example of what a lookup gives, made from the games that were already reviewed on his
 * computer, so it works before there's a key to look anyone up with.
 */

const REGION: Region = "na"
const ID = parseRiotId(owner.riotId)!

export const calebPath = playerPath(REGION, ID)

/** Riot IDs are the same in capitals or not. */
export const isCaleb = (region: Region, id: RiotId) =>
  region === REGION && id.name.toLowerCase() === ID.name.toLowerCase() && id.tag.toLowerCase() === ID.tag.toLowerCase()

/** Null anywhere but on his computer, where the games are. */
export async function getCaleb(): Promise<Player | null> {
  const [games, habits] = await Promise.all([getReviews(), getHabits()])
  if (!games.length) return null
  return {
    id: ID,
    region: REGION,
    icon: owner.profileIcon,
    rank: owner.rank,
    peak,
    updated: owner.updated,
    games,
    champions: championsOf(games),
    habits: habits ?? { games: 0, better: [], good: [] },
  }
}
