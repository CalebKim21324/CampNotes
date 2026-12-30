import champions from "@/data/champions.json"
import { archetypeOf } from "@/lib/archetypes"
import { soloq, type Soloq } from "@/lib/soloq"
import type { ChampionClass, VoiceData } from "@/lib/voice/types"

/** "tank", or "AD bruiser" for the classes that are split by damage. */
function classOf(id: string) {
  const { kind, damage } = archetypeOf(id)
  return (damage ? `${damage.toUpperCase()} ${kind}` : kind) as ChampionClass
}

function trim({ patch, region, rank, games, champions: listed }: Soloq): VoiceData {
  const ids = new Set(listed.map((c) => c.id))
  return {
    patch,
    region,
    rank,
    games,
    champions: listed.map(({ id, name, slug, tier, rank, winRate, pickRate, banRate, games }) => ({
      name, slug, class: classOf(id), tier, rank, winRate, pickRate, banRate, games,
    })),
    others: Object.values(champions.champions).filter((c) => !ids.has(c.id)).map((c) => c.name),
  }
}

/** What the voice page passes to the browser, or null while there is no solo queue data. Server only: soloq reads a file. */
export const voiceData = soloq && trim(soloq)
