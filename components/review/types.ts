import type { Named } from "@/lib/ddragon"

/** One game's review, as `pnpm coach:review` writes it to `.coach/reviews/<id>.json`. Any text can hold **key terms**. */
export interface Review {
  /** Riot's match id, like "NA1_5699728173". */
  id: string
  /** Champion ids as match data spells them (see `championOf` in format.ts). */
  champion: string
  foe: string
  win: boolean
  kda: [number, number, number]
  /** Seconds. */
  duration: number
  patch: string
  /** When the game started, in milliseconds. */
  start: number
  video: Recording | null
  comps: { ours: Comp; theirs: Comp }
  /** Two or three sentences. */
  verdict: string
  plan: { summary: string; lanes: LaneCall[]; points: string[] }
  measures: Measure[]
  moments: Moment[]
  curve: CurvePoint[]
  takeaways: string[]
  study: Study | null
  /** Missing from reviews written before scores and fights existed. */
  score?: Score | null
  fights?: Fight[]
  build?: Build | null
}

/** A game in a list (see GameCard): one of your reviews, or a game of a player who was looked up. */
export interface Game extends Pick<Review, "id" | "champion" | "foe" | "win" | "kda" | "duration" | "start" | "comps" | "takeaways" | "build"> {
  video?: Recording | null
  score?: { total: number; parts: (Pick<ScorePart, "key" | "score"> & { detail?: string })[] } | null
}

/** Your runes and items in the game. */
export interface Build {
  runes: {
    /** Both trees as the tier list's builds spell them (see parseRunes in lib/soloq-builds.ts). */
    page: string
    /** The keystone and its three runes, then the two from the other tree. */
    primary: Named[]
    secondary: Named[]
    secondaryTree: Named
  }
  /** What was in the six slots at the end: finished items and boots in the order they were finished, then parts. */
  items: BuildItem[]
}

export interface BuildItem extends Named {
  id: number
  kind: "item" | "boots" | "part"
  /** Seconds, or null if it wasn't bought (a few items turn into others). */
  at: number | null
}

/** Where the game would rank among the studied Challenger jungle games: 50 is a typical one, 80 beats 80% of them. */
export interface Score {
  /** 1 to 99. */
  total: number
  /** Their jungler's game, scored the same way. */
  foe: number
  /** The middle Challenger win and loss. */
  typicalWin: number
  typicalLoss: number
  /** How many Challenger games it's ranked against. */
  games: number
  parts: ScorePart[]
}

export interface ScorePart {
  key: "early" | "farm" | "fights" | "objectives" | "survival"
  label: string
  /** Share of the total, in percent. */
  weight: number
  score: number
  foe: number
  /** The numbers behind it, like "3 deaths, none before 14:00". */
  detail: string
}

/** A fight that went badly, read frame by frame from the recording. Any text can hold **key terms**. */
export interface Fight {
  /** Game clock, in seconds. */
  t: number
  end: number
  title: string
  /** How it ended, like "You died, and Neeko died 4 seconds later". */
  result: string
  /** What happened when, in order. Times can have decimals. */
  steps: FightStep[]
  /** The moment it went wrong, and why. */
  turning: string
  /** The better play in this fight. */
  instead: string
  /** The habit to take into the next game. */
  habit: string
  /** What the recording can't settle. */
  unsure: string[]
}

export interface FightStep {
  t: number
  what: string
  call: "good" | "mistake" | "neutral"
}

export interface Recording {
  /** Full path of the mp4 on this computer. */
  file: string
  /** Video seconds = game clock + offset. */
  offset: number
}

export type Position = "TOP" | "JUNGLE" | "MIDDLE" | "BOTTOM" | "UTILITY"
export type Comp = Partial<Record<Position, string>>

export interface LaneCall {
  /** "top", "mid", "bot" or "jungle". */
  lane: string
  call: string
  prio: "ours" | "theirs" | "even"
  why: string
}

export interface Measure {
  label: string
  you: number
  /** The middle Challenger game, and the range the middle half of them fall in. */
  typical: number
  low: number | null
  high: number | null
  /** "time" values are seconds. "percent" values run from 0 to 100. */
  unit: "CS" | "time" | "gold" | "count" | "percent"
  better: "higher" | "lower"
  tone: "good" | "even" | "behind"
  note: string | null
}

export type Tone = "good" | "better" | "lesson" | "note"
export type Topic = "clear" | "path" | "gank" | "objective" | "reset" | "tempo" | "invade" | "tracking" | "trade"

export interface Moment {
  /** Game clock, in seconds. */
  t: number
  end: number | null
  tone: Tone
  topic: Topic
  title: string
  what: string
  /** The read behind it. */
  why: string | null
  /** The better play. */
  instead: string | null
  /** What it set up. */
  next: string | null
  evidence: string[]
  sure: "certain" | "likely" | "guess"
  /** Riot map units, 0 to about 14,820 each way, from the bottom left. */
  spot: [number, number] | null
}

export interface CurvePoint {
  /** Minute. */
  m: number
  cs: number
  typical: number | null
  foe: number | null
  level: number | null
  foeLevel: number | null
  gold: number | null
  typicalGold: number | null
  foeGold: number | null
}

/** The Challenger games this one is compared with. */
export interface Study {
  games: number
  players: number
  sameChampion: number
  days: number
}
