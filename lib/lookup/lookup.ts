import type { Region, RiotId } from "@/lib/lookup/id"
import type { Found } from "@/lib/lookup/types"

/**
 * Looks a player up. This is the one piece that's missing: a personal Riot key isn't allowed to serve the public, so it
 * waits for the production key. Then it asks Riot for the player, their rank and their last ranked jungle games, and
 * returns them as a Player. The pages already show everything it can return.
 */
export async function lookUp(_region: Region, _id: RiotId): Promise<Found> {
  return { problem: "not-connected" }
}
