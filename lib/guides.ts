/** Champion guides. Chapters stay empty until their author has written them. */
export interface Chapter {
  id: string
  title: string
  /** What the chapter answers, shown in the outline. */
  about: string
  /** Paragraphs. Leave undefined until written. */
  body?: string[]
}

export interface Guide {
  championId: string
  author: { name: string; rank: string }
  chapters: Chapter[]
}

const outline = (): Chapter[] => [
  { id: "win-condition", title: "Win condition", about: "How this champion wins games, and what the plan is at each stage." },
  { id: "first-clear", title: "First clear", about: "Routes, ability usage on each camp, and when to break the clear." },
  { id: "early-game", title: "Early ganks and skirmishes", about: "Which fights to take before first item, and how to start them." },
  { id: "builds", title: "Runes and items", about: "The default setup, and what changes it." },
  { id: "matchups", title: "Matchups", about: "The junglers that matter, and how to play against each one." },
  { id: "mid-game", title: "Objectives and mid game", about: "Setting up dragons, Baron and picks." },
  { id: "teamfights", title: "Teamfights", about: "Who to hit, when to go in, and the combos that matter." },
  { id: "mistakes", title: "Common mistakes", about: "What separates a Diamond game from a Master one." },
]

const caleb = { name: "Caleb Kim", rank: "Master jungler" }
const by = (author: Guide["author"], ids: string[]): Guide[] =>
  ids.map((championId) => ({ championId, author, chapters: outline() }))

/** Caleb's main champions come first and get the big cards. Champions not listed here are open for one-tricks. */
export const mainGuides = by(caleb, ["MonkeyKing", "XinZhao", "Naafiri"])
export const moreGuides = by(caleb, ["Gwen", "Aatrox", "Ambessa", "Viego", "Pantheon", "Shyvana"])
export const guides = [...mainGuides, ...moreGuides]

export const getGuide = (championId: string) => guides.find((g) => g.championId === championId)
export const chaptersWritten = (g: Guide) => g.chapters.filter((c) => c.body?.length).length
