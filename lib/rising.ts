import { soloq } from "@/lib/soloq"

export interface Riser {
  id: string
  name: string
  slug: string
  from: number
  to: number
  winRate: number
  /** Why, when Riot's patch notes or a hotfix explain it. */
  note?: string
}

export interface Rising {
  star: Riser
  others: Riser[]
  intro: string
  /** Says what the two pick rates are. */
  caption: string
}

/** What Riot changed for each champion, by patch. Only add a note that a source backs up. */
const NOTES: Record<string, Record<string, string>> = {
  "26.24": {
    Sion: "Riot has already stepped in: a December 15 hotfix cut his Q damage to monsters from 165% to 125%.",
    Nocturne: "Buffed this patch",
    Ivern: "Buffed this patch",
  },
}

/** The note on a champion's change on a patch, for the lists of who moved. */
export const patchNote = (patch: string, id: string): string | undefined => NOTES[patch]?.[id]

const climb = (c: Riser) => c.to - c.from
const rank = (all: Riser[]) => all.filter((c) => climb(c) > 0).sort((a, b) => climb(b) - climb(a))

/** Junglers whose pick rate grew most in solo queue since the last patch. Null until there's a last patch to compare with. */
export function getRising(): Rising | null {
  if (!soloq?.lastPatch) return null
  const { patch, lastPatch, region } = soloq
  const [star, ...others] = rank(
    soloq.champions.flatMap((c) => (c.lastPickRate ? [{ ...c, from: c.lastPickRate, to: c.pickRate, note: patchNote(patch, c.id) }] : [])),
  )
  return star
    ? {
        star,
        others: others.slice(0, 4),
        intro: `The junglers gaining the most picks in ${region} solo queue since patch ${lastPatch}.`,
        caption: `Pick rate on patch ${lastPatch}, then on patch ${patch}.`,
      }
    : null
}
