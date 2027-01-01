import { SHOW_DRAFTS } from "@/lib/drafts"
import { BOOTS, type Key, type Shard } from "@/lib/guide-data"
import { owner } from "@/lib/owner"
import { aatrox } from "@/lib/written/aatrox"
import { ambessa } from "@/lib/written/ambessa"
import { gwen } from "@/lib/written/gwen"
import { naafiri } from "@/lib/written/naafiri"
import { pantheon } from "@/lib/written/pantheon"
import { shyvana } from "@/lib/written/shyvana"
import { viego } from "@/lib/written/viego"
import { wukong } from "@/lib/written/wukong"
import { xinzhao } from "@/lib/written/xinzhao"

/**
 * One piece of a chapter. Text can mark key terms with **double asterisks**; they show highlighted.
 * Keep text short: a summary line, then a few tight points, with icons doing the rest.
 */
export type Part =
  | { kind: "points"; items: string[] }
  /**
   * The full clear on the map: "blue" goes top side to bottom (from blue side), the default; "red" bottom to top;
   * "raptors" starts at raptors, drawn on red side where they're top side.
   */
  | { kind: "clear"; start: "blue" | "red" | "raptors"; caption: string }
  /** A route or any other order of steps; the last step is the goal. */
  | { kind: "steps"; steps: string[] }
  | { kind: "combo"; keys: (Key | "Auto")[] }
  /** An item the author builds instead of the usual one (item ids). */
  | { kind: "swap"; from: string; to: string }
  /** Item ids in build order. A slot with several items is a choice, each with when to pick it. */
  | { kind: "build"; slots: { id: string; when?: string }[][]; then?: { label: string; ids: string[] } }
  | { kind: "runes"; primary: number[]; secondary: number[]; shards: Shard[] }
  /** `levels` is the ability taken at each level, 1 to 18, like "EQWQQRQEQ...". Leave it out to show only the max order. */
  | { kind: "skills"; max: Key[]; levels?: string }
  | { kind: "champions"; label: string; ids: string[] }
  /** When to leave the clear, when to ignore the pings, and what to watch out for. */
  | { kind: "calls"; go: string; ignore: string; careful: string }
  /** One of the author's own fights: public/clips/<name>.mp4, -av1.mp4 and .webp. */
  | { kind: "clip"; name: string; caption: string }

/** Champion guides. Chapters stay empty until their author has written them. */
export interface Chapter {
  id: string
  title: string
  /** What the chapter answers, shown in the outline. */
  about: string
  /** The chapter in one or two lines. Leave undefined until written. */
  summary?: string
  parts?: Part[]
}

export type Written = Record<string, Pick<Chapter, "summary" | "parts">>

export interface Guide {
  championId: string
  author: { name: string; rank: string }
  /** The patch it was written on, shown under its title. Move it on once the guide has been read against a newer one. */
  patch: string
  chapters: Chapter[]
  /** A generic write-up waiting for the author's own take. Only previews show it (see lib/drafts.ts). */
  draft?: boolean
}

const outline = (): Chapter[] => [
  { id: "win-condition", title: "Win condition", about: "How this champion wins games, and what the plan is at each stage." },
  { id: "first-clear", title: "First clear", about: "Routes, ability usage on each camp, and when to break the clear." },
  { id: "early-game", title: "Early ganks and skirmishes", about: "Which fights to take before first item, and how to start them." },
  // No matchup chapter on purpose: in the jungle it's about your own champion and your team, not who you're against.
  { id: "go-or-ignore", title: "When to go or ignore", about: "Which plays fit this champion's plan, and which pings to ignore." },
  { id: "builds", title: "Runes and items", about: "The default setup, and what changes it." },
  { id: "mid-game", title: "Objectives and mid game", about: "Setting up dragons, Baron and picks." },
  { id: "teamfights", title: "Teamfights", about: "Who to hit, when to go in, and the combos that matter." },
  { id: "mistakes", title: "Common mistakes", about: "What separates a Diamond game from a Master one." },
]

/** Written chapters by champion: the author's own answers, or research he has read and approved. Everything else stays "Not written yet". */
const written: Record<string, Written> = {
  MonkeyKing: wukong,
  XinZhao: xinzhao,
  Naafiri: naafiri,
  Gwen: gwen,
  Aatrox: aatrox,
  Ambessa: ambessa,
  Viego: viego,
  Pantheon: pantheon,
  Shyvana: shyvana,
}

/** Generic write-ups waiting for the author's own take. Publishing one means moving it up into `written`. */
const drafts: Record<string, Written> = {}

const caleb = { name: owner.riotId, rank: "peak Master jungler" }
const by = (author: Guide["author"], patch: string, ids: string[]): Guide[] =>
  ids.map((championId) => {
    const draft = SHOW_DRAFTS && championId in drafts
    const text = written[championId] ?? (draft ? drafts[championId] : undefined)
    return { championId, author, patch, draft, chapters: outline().map((c) => ({ ...c, ...text?.[c.id] })) }
  })

/** Caleb's main champions come first and get the big cards. Champions not listed here are open for one-tricks. */
export const mainGuides = by(caleb, "26.24", ["MonkeyKing", "XinZhao", "Naafiri", "Gwen"])
export const moreGuides = by(caleb, "26.24", ["Aatrox", "Ambessa", "Viego", "Pantheon", "Shyvana"])
export const guides = [...mainGuides, ...moreGuides]

/** The skin each guide is shown in, by its number in Data Dragon. Caleb picked the four mains'. */
const SKINS: Record<string, number> = {
  MonkeyKing: 26, // Mecha Kingdoms
  XinZhao: 53, // T1
  Naafiri: 29, // Warhound
  Gwen: 48, // Faerie Court
}
export const guideSkin = (championId: string) => SKINS[championId] ?? 0
/** Riot's centered art has the champion in its middle, except Mecha Kingdoms Wukong's, which cuts his head off: he gets the whole splash. */
export const needsWholeSplash = (championId: string) => championId === "MonkeyKing"
/** Where the champion stands across the mains' full splashes, for the tall cards: about where the loading screen crops them. */
export const STANDS: Record<string, string> = { MonkeyKing: "85%", XinZhao: "7%", Naafiri: "58%", Gwen: "75%" }

export const getGuide = (championId: string) => guides.find((g) => g.championId === championId)
export const chaptersWritten = (g: Guide) => g.chapters.filter((c) => c.summary).length

/** A guide at a glance, for its card: the win condition in a line, the core build without boots, and the skill max. */
export function glance(g: Guide) {
  const parts = g.chapters.flatMap((c) => c.parts ?? [])
  const find = <K extends Part["kind"]>(kind: K) => parts.find((p): p is Extract<Part, { kind: K }> => p.kind === kind)
  return {
    hook: g.chapters.find((c) => c.id === "win-condition")?.summary,
    /** The core legendary items alone: the build without its boots. */
    core: (find("build")?.slots.map((options) => options[0].id) ?? []).filter((id) => !BOOTS.has(id)),
    max: find("skills")?.max ?? [],
  }
}

/** The guides with something written, drafts left out. */
export const writtenGuides = () => guides.filter((g) => !g.draft && chaptersWritten(g) > 0)

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"]
/** How far along the guides are, for the line under their headings: drafts count as not written yet. */
export function guidesLine() {
  const done = writtenGuides().length
  const count = (WORDS[guides.length] ?? String(guides.length)).toLowerCase()
  if (done === guides.length) return `${WORDS[done] ?? done} champions I play, covered in depth.`
  return `${WORDS[done] ?? done} of the ${count} champions I play, written so far. More on the way.`
}
