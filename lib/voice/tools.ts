import { TIERS, type Tier } from "@/lib/tiers"
import { createNameMatcher } from "@/lib/voice/names"
import type {
  ChampionNotFound,
  ChampionResult,
  ChampionRow,
  CompareResult,
  TierListError,
  TierListResult,
  VoiceChampion,
  VoiceData,
} from "@/lib/voice/types"

/*
 * The three read-only tools the voice agent answers from. They run in the page, on data the server already trimmed.
 * What they're given was written by a language model from something misheard, so nothing about it is trusted:
 * anything missing or of the wrong type is read as empty, and no input makes them throw.
 */

/** Below this many games a win rate can be off by more than 4 points, so the agent has to say so. */
export const FEW_GAMES = 500

const DEFAULT_LIMIT = 5
const MAX_LIMIT = 10
/** Far longer than any champion's name. Keeps a runaway value from being matched, or echoed back whole. */
const MAX_TEXT = 60

const readText = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, MAX_TEXT) : ""

function readLimit(value: unknown) {
  const n = typeof value === "string" ? parseInt(value, 10) : value
  if (typeof n !== "number" || Number.isNaN(n)) return DEFAULT_LIMIT
  return Math.min(MAX_LIMIT, Math.max(1, Math.floor(n)))
}

/** "s", "S tier" and "tier S" are all S, no tier is the whole list, and null is a tier that doesn't exist. */
function readTier(asked: string): Tier | "all" | null {
  const word = asked
    .toUpperCase()
    .replace(/[^A-Z0-9+]+/g, " ")
    .replace(/\b(THE|TIERS?|JUNGLERS?|CHAMPIONS?)\b/g, "")
    .trim()
  return !word || word === "ALL" ? "all" : (TIERS.find((t) => t === word) ?? null)
}

/** Rounded the way the site's pages do it, so the agent never says a number the tier list doesn't show. */
const round = (n: number) => Number(n.toFixed(1))

const andList = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`

function fewGamesWarning(games: number) {
  // 95% margin for a win rate near 50%.
  const points = Math.round(196 * Math.sqrt(0.25 / games))
  return `Only ${games} games, so the real win rate could be about ${points} points higher or lower.`
}

const toRow = ({ name, tier, rank, winRate, pickRate, banRate, games }: VoiceChampion): ChampionRow => ({
  name,
  tier,
  rank,
  win_rate: round(winRate),
  pick_rate: round(pickRate),
  ban_rate: round(banRate),
  games,
  ...(games < FEW_GAMES && { few_games_warning: fewGamesWarning(games) }),
})

/** Whichever name goes with the bigger number, or null when they're level. */
const higher = (a: ChampionRow, b: ChampionRow, key: "win_rate" | "games") =>
  a[key] === b[key] ? null : a[key] > b[key] ? a.name : b.name

export function createVoiceTools(data: VoiceData) {
  const { patch } = data
  const source = `${data.region} solo queue, ${data.rank}`
  const byRank = [...data.champions].sort((a, b) => a.rank - b.rank)
  const match = createNameMatcher(data)

  function find(value: unknown): ChampionResult {
    const asked = readText(value)
    const m = match(asked)
    if (m.kind === "listed") return { found: true, patch, source, champion: toRow(m.champion) }

    const missing: Pick<ChampionNotFound, "found" | "patch" | "asked"> = { found: false, patch, asked }
    if (m.kind === "other") {
      return {
        ...missing,
        reason: "not_in_jungle_data",
        name: m.name,
        close_matches: [],
        message: `${m.name} isn't played in the jungle enough to be on the Camp Notes tier list for patch ${patch}.`,
      }
    }
    const closest = m.close.length && `; the closest ${m.close.length > 1 ? "names are" : "name is"} ${andList(m.close)}`
    return {
      ...missing,
      reason: "unknown_champion",
      close_matches: m.close,
      message: asked
        ? `Camp Notes has no champion called "${asked}"${closest || ""}.`
        : "No champion name was given.",
    }
  }

  return {
    get_tier_list(params?: { tier?: unknown; limit?: unknown } | null): TierListResult | TierListError {
      const { tier: value, limit } = Object(params)
      const asked = readText(value)
      const tier = readTier(asked)
      if (!tier) return { error: "unknown_tier", asked, valid_tiers: [...TIERS] }
      const inTier = tier === "all" ? byRank : byRank.filter((c) => c.tier === tier)
      return { patch, source, tier, total: inTier.length, champions: inTier.slice(0, readLimit(limit)).map(toRow) }
    },

    get_champion(params?: { name?: unknown } | null): ChampionResult {
      return find(Object(params).name)
    },

    compare_champions(params?: { a?: unknown; b?: unknown } | null): CompareResult {
      const a = find(Object(params).a)
      const b = find(Object(params).b)
      // The same champion twice has nothing to compare: neither side ranks better.
      if (!a.found || !b.found || a.champion.name === b.champion.name) return { patch, source, a, b }
      const [x, y] = [a.champion, b.champion]
      return {
        patch,
        source,
        a,
        b,
        comparison: {
          better_rank: x.rank < y.rank ? x.name : y.name,
          higher_win_rate: higher(x, y, "win_rate"),
          win_rate_gap: round(Math.abs(x.win_rate - y.win_rate)),
          more_games: higher(x, y, "games"),
        },
      }
    },
  }
}

/** The same tools the way the ElevenLabs SDK calls them: one object in, a string out. */
export function voiceClientTools(data: VoiceData) {
  const tools = createVoiceTools(data)
  return {
    get_tier_list: (params: unknown) => JSON.stringify(tools.get_tier_list(Object(params))),
    get_champion: (params: unknown) => JSON.stringify(tools.get_champion(Object(params))),
    compare_champions: (params: unknown) => JSON.stringify(tools.compare_champions(Object(params))),
  }
}
