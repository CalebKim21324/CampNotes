import { existsSync, readFileSync } from "node:fs"
import path from "node:path"

export interface Owner {
  riotId: string
  region: string
  /** League profile icon id (Data Dragon). Missing in files written before it was kept. */
  profileIcon?: number
  /** Date of the last update, like 2026-12-17. */
  updated: string
  rank: { tier: string; division: string | null; lp: number; wins: number; losses: number } | null
  peakLp: number
  /** Most-played champions by mastery points, highest first. */
  champions: { id: string; level: number; points: number }[]
}

// Shown until the data job first writes data/owner.json (scripts/fetch-owner.mjs): the Riot API on 2026-12-17.
const SNAPSHOT: Owner = {
  riotId: "Klove#Caleb",
  region: "NA",
  // HEARTSTEEL Live My Life Yone Border Icon, from the Riot API on 2026-12-18.
  profileIcon: 7311,
  updated: "2026-12-17",
  rank: { tier: "MASTER", division: null, lp: 90, wins: 222, losses: 217 },
  peakLp: 240,
  champions: [
    { id: "MonkeyKing", level: 153, points: 1654811 },
    { id: "XinZhao", level: 127, points: 1363621 },
    { id: "Naafiri", level: 43, points: 449032 },
  ],
}

function load(): Owner {
  const file = path.join(process.cwd(), "data", "owner.json")
  if (!existsSync(file)) return SNAPSHOT
  // Files from before the icon was kept fall back to the snapshot's icon.
  return { profileIcon: SNAPSHOT.profileIcon, ...(JSON.parse(readFileSync(file, "utf8")) as Owner) }
}

/** Caleb's solo queue rank and top champions, refreshed with the solo queue data. */
export const owner = load()

/**
 * The highest he's been, which is what his guides stand on. Pages show this and not his current rank, since that one drops
 * by itself when he takes a break. `peakLp` only counts Master and above.
 */
export const peak = { tier: "MASTER", lp: owner.peakLp }

/**
 * Caleb's mastery points on a champion, kept to two figures and rounded down so it never says more than he has:
 * 1.6M, 440K. Null for champions outside his most-played.
 */
export function masteryOf(id: string) {
  const points = owner.champions.find((c) => c.id === id)?.points
  if (!points) return null
  const scale = 10 ** (Math.floor(Math.log10(points)) - 1)
  const shown = Math.floor(points / scale) * scale
  return shown >= 1e6 ? `${shown / 1e6}M` : `${shown / 1e3}K`
}

/** Caleb's favorite skin: About and its share card show it instead of a photo (he'd rather not show his face). */
export const FAVORITE = { champion: "Riven", skin: 55, name: "Broken Covenant Riven" }

export const OPGG_URL = "https://op.gg/lol/summoners/na/Klove-Caleb"
export const PORTFOLIO_URL = "https://kimcaleb.com"

/** The champions Caleb climbed on, from his portfolio. */
export const climbedOn = [
  { id: "MonkeyKing", role: "One-trick" },
  { id: "XinZhao", role: "Second pick" },
  { id: "Naafiri", role: "Third pick" },
]
