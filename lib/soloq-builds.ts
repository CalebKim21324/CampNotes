import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

import { soloq } from "@/lib/soloq"

/** The kinds of choice scripts/fetch-riot-soloq.mjs counts for each champion (see tally and addBuild there). */
export type Kind = "runes" | "shards" | "spells" | "items" | "boots" | "starts" | "first" | "core" | "skills" | "levels"

interface RawKind {
  /** Games where this kind was seen. Timeline kinds (starts, first, core, skills, levels) only have some games. */
  games: number
  /** Option key to [games, wins]. */
  by: Record<string, [number, number]>
}

export interface Choice {
  /** As the script writes it: "8000:8010,9111,9104,8299|8100:8143,8135" for runes, "4,11" for spells and so on. */
  key: string
  games: number
  /** Share of the kind's games, in percent. */
  pick: number
  winRate: number
}

export interface BuildKind {
  games: number
  options: Choice[]
}

/** A kind is shown once this many games recorded it; below that the most popular pick is mostly chance. */
export const MIN_KIND_GAMES = 30
/** An option is listed once this many games used it... */
export const MIN_OPTION_GAMES = 10
/** ...and at least this share of the kind's games, in percent. */
export const MIN_OPTION_PICK = 3

function load(): Record<string, Partial<Record<Kind, RawKind>>> | null {
  // Written by the data bot, so pages must work without it (it first appeared on Dec 18, 2026).
  const file = path.join(process.cwd(), "data", "soloq-builds.json")
  if (!soloq || !existsSync(file)) return null
  const data = JSON.parse(readFileSync(file, "utf8")) as { patches: Record<string, { champions: Record<string, Partial<Record<Kind, RawKind>>> }> }
  // Only the patch the tier list shows, so builds and stats come from the same games.
  return data.patches[soloq.patch]?.champions ?? null
}

const champions = load()

const round1 = (n: number) => Math.round(n * 10) / 10

/** A champion's solo queue choices on the shown patch, small samples left out, or null if there are none to show. */
export function getSoloqBuild(id: string): Partial<Record<Kind, BuildKind>> | null {
  const kinds = champions?.[id]
  if (!kinds) return null
  const out: Partial<Record<Kind, BuildKind>> = {}
  for (const [kind, k] of Object.entries(kinds) as [Kind, RawKind][]) {
    if (!k?.by || k.games < MIN_KIND_GAMES) continue
    const options = Object.entries(k.by)
      .map(([key, [games, wins]]) => ({ key, games, pick: round1((games / k.games) * 100), winRate: round1((wins / games) * 100) }))
      .filter((o) => o.games >= MIN_OPTION_GAMES && o.pick >= MIN_OPTION_PICK)
      .sort((a, b) => b.games - a.games)
    if (options.length) out[kind] = { games: k.games, options }
  }
  return Object.keys(out).length ? out : null
}

/** "8000:8010,9111|8100:8143" to its trees and runes. */
export function parseRunes(key: string) {
  const [primary, secondary] = key.split("|").map((part) => {
    const [tree, perks] = part.split(":")
    return { tree, perks: perks ? perks.split(",") : [] }
  })
  return { primary, secondary }
}
