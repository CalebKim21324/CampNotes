/**
 * Names and icons from Data Dragon for the solo queue builds on champion pages. Fetched while the site is built,
 * which happens every time the data bot pushes, so new items and reworked runes are picked up without a snapshot.
 * Only server components use this; nothing here reaches the browser bundle.
 */
import type { Key } from "@/lib/guide-data"
import { steadyFetch } from "@/lib/retry"

const CDN = "https://ddragon.leagueoflegends.com/cdn"

export interface Named {
  name: string
  /** Full icon URL. */
  icon: string
}
export interface Perk extends Named {
  /** The rune tree it belongs to, like 8000 for Precision. */
  tree: number
}

export interface Ddragon {
  version: string
  items: Record<string, Named>
  trees: Record<string, Named>
  perks: Record<string, Perk>
  summoners: Record<string, Named>
}

const perkIcon = (path: string) => `${CDN}/img/${path}`

/** Stat shards aren't in runesReforged.json. */
const SHARDS: Record<string, Named> = {
  5008: { name: "Adaptive force", icon: perkIcon("perk-images/StatMods/StatModsAdaptiveForceIcon.png") },
  5005: { name: "Attack speed", icon: perkIcon("perk-images/StatMods/StatModsAttackSpeedIcon.png") },
  5007: { name: "Ability haste", icon: perkIcon("perk-images/StatMods/StatModsCDRScalingIcon.png") },
  5010: { name: "Move speed", icon: perkIcon("perk-images/StatMods/StatModsMovementSpeedIcon.png") },
  5001: { name: "Scaling health", icon: perkIcon("perk-images/StatMods/StatModsHealthScalingIcon.png") },
  5011: { name: "Health", icon: perkIcon("perk-images/StatMods/StatModsHealthPlusIcon.png") },
  5013: { name: "Tenacity and slow resist", icon: perkIcon("perk-images/StatMods/StatModsTenacityIcon.png") },
}
export const shardOf = (id: string): Named => SHARDS[id] ?? { name: `Shard ${id}`, icon: "" }

/** Fetches JSON. Versioned files never change, so they are cached; `fresh` ones are read once per build. */
async function json<T>(url: string, fresh = false): Promise<T> {
  const res = await steadyFetch(url, fresh ? undefined : { cache: "force-cache" })
  if (!res.ok) throw new Error(`Data Dragon answered ${res.status} for ${url}`)
  return res.json() as Promise<T>
}

interface RawTree {
  id: number
  name: string
  icon: string
  slots: { runes: { id: number; name: string; icon: string }[] }[]
}

async function load(): Promise<Ddragon> {
  // The version list changes each patch, so it is the one request that isn't cached between builds. No cache option
  // (rather than no-store) keeps the champion pages static: it is fetched once while they are built.
  const [version] = await json<string[]>("https://ddragon.leagueoflegends.com/api/versions.json", true)
  const base = `${CDN}/${version}`
  const [items, trees, summoners] = await Promise.all([
    json<{ data: Record<string, { name: string }> }>(`${base}/data/en_US/item.json`),
    json<RawTree[]>(`${base}/data/en_US/runesReforged.json`),
    json<{ data: Record<string, { key: string; name: string; image: { full: string } }> }>(`${base}/data/en_US/summoner.json`),
  ])
  return {
    version,
    items: Object.fromEntries(
      Object.entries(items.data).map(([id, it]) => [id, { name: it.name, icon: `${base}/img/item/${id}.png` }]),
    ),
    trees: Object.fromEntries(trees.map((t) => [t.id, { name: t.name, icon: perkIcon(t.icon) }])),
    perks: Object.fromEntries(
      trees.flatMap((t) => t.slots.flatMap((s) => s.runes.map((r) => [r.id, { name: r.name, icon: perkIcon(r.icon), tree: t.id }]))),
    ),
    summoners: Object.fromEntries(
      Object.values(summoners.data).map((s) => [s.key, { name: s.name, icon: `${base}/img/spell/${s.image.full}` }]),
    ),
  }
}

let loaded: Promise<Ddragon | null> | undefined

/** Data Dragon's names and icons, or null if it couldn't be reached (the build sections are then left out). */
export function getDdragon() {
  return (loaded ??= load().catch((error) => {
    console.warn(`Solo queue builds left out: ${error instanceof Error ? error.message : error}`)
    return null
  }))
}

/** A champion's Q, W, E and R, or null if Data Dragon couldn't be reached. */
export async function getAbilities(championId: string): Promise<Record<Key, Named> | null> {
  const dd = await getDdragon()
  if (!dd) return null
  try {
    const data = await json<{ data: Record<string, { spells: { name: string; image: { full: string } }[] }> }>(
      `${CDN}/${dd.version}/data/en_US/champion/${championId}.json`,
    )
    const spells = data.data[championId].spells
    const keys: Key[] = ["Q", "W", "E", "R"]
    return Object.fromEntries(
      keys.map((k, i) => [k, { name: spells[i].name, icon: `${CDN}/${dd.version}/img/spell/${spells[i].image.full}` }]),
    ) as Record<Key, Named>
  } catch {
    return null
  }
}
