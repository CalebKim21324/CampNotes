import { getChampion } from "@/lib/champions"

/**
 * What each jungler is, for the class badges and the class filter. Data Dragon's tags are generic (Jarvan IV is a
 * "Tank") and don't say AD or AP, so junglers are sorted by hand by how they're played in the jungle.
 */
export type Kind = "tank" | "bruiser" | "assassin" | "mage" | "marksman"
export type Damage = "ad" | "ap"
export interface Archetype {
  kind: Kind
  /** Only bruisers and assassins are split by damage type. */
  damage?: Damage
}

export const KINDS: { kind: Kind; label: string; plural: string }[] = [
  { kind: "tank", label: "Tank", plural: "Tanks" },
  { kind: "bruiser", label: "Bruiser", plural: "Bruisers" },
  { kind: "assassin", label: "Assassin", plural: "Assassins" },
  { kind: "mage", label: "Mage", plural: "Mages" },
  { kind: "marksman", label: "Marksman", plural: "Marksmen" },
]

const LIST: Record<string, string[]> = {
  tank: ["Amumu", "Chogath", "DrMundo", "Malphite", "Maokai", "Nautilus", "Nunu", "Ornn", "Poppy", "Rammus", "Sejuani", "Shen", "Sion", "Skarner", "Zac"],
  "bruiser ad": [
    "Aatrox", "Ambessa", "Belveth", "Briar", "Camille", "Darius", "Hecarim", "JarvanIV", "Jax", "Kayn", "LeeSin", "MasterYi",
    "MonkeyKing", "Nasus", "Olaf", "Pantheon", "RekSai", "Sett", "Shyvana", "Trundle", "Udyr", "Vi", "Viego", "Volibear",
    "Warwick", "XinZhao", "Yorick", "Zaahen",
  ],
  "bruiser ap": ["Diana", "Gragas", "Gwen", "Lillia", "Mordekaiser", "Rumble", "Sylas"],
  "assassin ad": ["Jayce", "Khazix", "Naafiri", "Nocturne", "Pyke", "Qiyana", "Quinn", "Rengar", "Shaco", "Talon", "Zed"],
  "assassin ap": ["Akali", "Ekko", "Elise", "Evelynn", "Fizz", "Kassadin", "Nidalee"],
  mage: ["Brand", "Fiddlesticks", "Ivern", "Karthus", "Morgana", "Swain", "Taliyah", "Teemo", "Zyra"],
  marksman: ["Graves", "Kindred"],
}

const BY_ID = new Map(
  Object.entries(LIST).flatMap(([key, ids]) => {
    const [kind, damage] = key.split(" ") as [Kind, Damage | undefined]
    return ids.map((id) => [id, { kind, damage }] as const)
  }),
)

/** From Data Dragon's first tag, for anyone not sorted above. */
const FALLBACK: Record<string, Archetype> = {
  Tank: { kind: "tank" },
  Fighter: { kind: "bruiser", damage: "ad" },
  Assassin: { kind: "assassin", damage: "ad" },
  Mage: { kind: "mage" },
  Support: { kind: "mage" },
  Marksman: { kind: "marksman" },
}

export function archetypeOf(id: string): Archetype {
  return BY_ID.get(id) ?? FALLBACK[getChampion(id)?.tags[0]] ?? { kind: "bruiser", damage: "ad" }
}
