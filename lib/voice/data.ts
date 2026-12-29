import champions from "@/data/champions.json"
import { soloq, type Soloq } from "@/lib/soloq"
import type { VoiceData } from "@/lib/voice/types"

function trim({ patch, region, rank, games, champions: listed }: Soloq): VoiceData {
  const ids = new Set(listed.map((c) => c.id))
  return {
    patch,
    region,
    rank,
    games,
    champions: listed.map(({ id, name, tier, rank, winRate, pickRate, banRate, games }) => ({
      id, name, tier, rank, winRate, pickRate, banRate, games,
    })),
    others: Object.values(champions.champions).filter((c) => !ids.has(c.id)).map((c) => c.name),
  }
}

/** What the voice page passes to the browser, or null while there is no solo queue data. Server only: soloq reads a file. */
export const voiceData = soloq && trim(soloq)
