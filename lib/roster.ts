import { championSlug, getChampion } from "@/lib/champions"
import { proChampionIds } from "@/lib/pro"
import { soloq } from "@/lib/soloq"

/** Every champion with a page: played jungle in pro games, ranked solo queue, or both. */
export const roster = [...new Set([...(soloq?.champions.map((c) => c.id) ?? []), ...proChampionIds()])].map((id) => ({
  id,
  slug: championSlug(id),
  name: getChampion(id).name,
}))
