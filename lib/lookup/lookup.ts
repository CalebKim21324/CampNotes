import type { Review } from "@/components/review/types"
import { getCaleb, isCaleb } from "@/lib/lookup/caleb"
import type { Region, RiotId } from "@/lib/lookup/id"
import type { Found } from "@/lib/lookup/types"
import { getReview } from "@/lib/reviews"

/**
 * Looks a player up. For anyone but Caleb this is the one piece that's missing: a personal Riot key isn't allowed to serve
 * the public, so it waits for the production key. Then it asks Riot for the player, their rank and their last ranked jungle
 * games, and returns them as a Player. The pages already show everything it can return.
 */
export async function lookUp(region: Region, id: RiotId): Promise<Found> {
  const player = isCaleb(region, id) ? await getCaleb() : null
  return player ? { player } : { problem: "not-connected" }
}

/** One of a player's games in full, or null if there's no review of it. */
export async function lookUpGame(region: Region, id: RiotId, game: string): Promise<Review | null> {
  return isCaleb(region, id) ? getReview(game) : null
}
