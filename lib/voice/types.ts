import type { Tier } from "@/lib/tiers"

/*
 * What Ask Camp Notes is given, and what its six tools answer. The page and the test run (scripts/voice/eval.mjs)
 * both call the same tools (lib/voice/tools.ts), so what is tested is what is answered.
 */

/** A jungler's class, as lib/archetypes.ts sorts them by hand. */
export const CLASSES = ["tank", "AD bruiser", "AP bruiser", "AD assassin", "AP assassin", "mage", "marksman"] as const
export type ChampionClass = (typeof CLASSES)[number]
/** What a tier list can be cut down to: a class, or both kinds of bruiser or assassin at once. */
export type ClassFilter = ChampionClass | "bruiser" | "assassin"

/** What a tier list can be put in order of. Everything but rank goes from high to low. */
export const SORTS = ["rank", "win_rate", "pick_rate", "ban_rate", "games"] as const
export type Sort = (typeof SORTS)[number]

/** Where an answer came from. Shown under the answer, and never sent to the agent. */
export interface Source {
  label: string
  /** The page on this site, and it can point at a section: "/guides/wukong#first-clear". The Challenger study has no page. */
  href?: string
}

export interface VoiceChampion {
  name: string
  /** For its page: /champions/<slug>. */
  slug: string
  class: ChampionClass
  tier: Tier
  rank: number
  /** Percentages as they stand in data/soloq.json, to two decimals. */
  winRate: number
  pickRate: number
  banRate: number
  games: number
}

/** The solo queue tier list, cut down to what the tools read. */
export interface VoiceData {
  patch: string
  region: string
  rank: string
  /** Games in the whole sample. */
  games: number
  /** Listed junglers, best first. */
  champions: VoiceChampion[]
  /** Names of real champions that aren't listed, so Ahri is "not a jungler here" and not "no such champion". */
  others: string[]
}

/** One thing players run, with how often and how well. Rates are percentages to one decimal. */
export interface BuildChoice {
  /** Names in order: a keystone and its runes, or items as they're finished. */
  names: string[]
  pick_rate: number
  win_rate: number
  games: number
}

/** What players run on a champion, most picked first. A kind with too few games is left out, as on champion pages. */
export interface Build {
  runes?: BuildChoice[]
  first_item?: BuildChoice[]
  /** The first three items finished. */
  core_items?: BuildChoice[]
  boots?: BuildChoice[]
  starting_items?: BuildChoice[]
  /** Which ability is maxed first, second and third, like ["Q", "E", "W"]. */
  skill_order?: BuildChoice[]
  summoner_spells?: BuildChoice[]
}

/** A piece of the site's own writing as plain text: no ** marks, no links, and icons turned into names. */
export interface Passage {
  /** The section's anchor on its page. */
  id: string
  title: string
  /** What it comes down to, in a line or two. */
  summary: string
  /** Everything else in it. */
  text: string
  href: string
}

/** How sure a lesson is, surest first. "their style" is what only the players studied most do. */
export const LESSON_STRENGTHS = ["strong", "likely", "their style"] as const
export type LessonStrength = (typeof LESSON_STRENGTHS)[number]

/** Something Challenger games showed, as the agent gets it. It never names a player. */
export interface Lesson {
  /** What to do, in one short sentence. */
  finding: string
  /** Only there when a player would do the wrong thing without it. */
  unless?: string
  /** What was counted, as a sentence to say as it is. It also tells how sure it is, so nothing is left to put in other words. */
  evidence: string
  /** Only there when it goes against the author's own advice beside it. */
  differs?: true
}

export interface StudyLesson extends Lesson {
  strength: LessonStrength
  /**
   * Where it fits, best first: topics of the fundamentals, those in LESSON_TOPICS (lib/voice/tools.ts), and a guide's
   * chapter like "Wukong mid-game".
   */
  topics: string[]
  /** Those of its topics where the author's own advice says otherwise. */
  against: string[]
}

export interface Lessons {
  /** Challenger games they were found in. */
  games: number
  list: StudyLesson[]
}

/** The longest question the page lets you type, and the longest one that's answered. */
export const MAX_QUESTION = 300

/** A question from before, and what was answered. */
export interface Exchange {
  ask: string
  answer: string
}

/** Why there's no answer: Claude Code isn't there or isn't signed in, a limit is reached, Claude won't answer it, or anything else. */
export type Problem = "not-configured" | "limit" | "refused" | "unavailable"

/** What the tools read besides the tier list. */
export interface Library {
  /** By champion name, as in VoiceChampion. */
  builds: Record<string, Build>
  /** The written guides by champion name. Drafts are never in here. */
  guides: Record<string, Passage[]>
  fundamentals: Passage[]
  /** When drake, Baron and the rest first spawn, in sentences. */
  timers: string
  /** Only on the owner's own computer (lib/voice/lessons.ts). The public site never has them. */
  lessons?: Lessons
}

/** A champion's row as the agent reads it. Percentages are rounded to one decimal, like the site's tier list. */
export interface ChampionRow {
  name: string
  class: ChampionClass
  tier: Tier
  rank: number
  win_rate: number
  pick_rate: number
  ban_rate: number
  games: number
  /** Only there when the champion has fewer than FEW_GAMES games. */
  few_games_warning?: string
}

export interface TierListResult {
  patch: string
  source: string
  /** The tier and class asked for, or "all". */
  tier: Tier | "all"
  class: ClassFilter | "all"
  sorted_by: Sort
  /** How many champions fit, which can be more than are returned. */
  total: number
  champions: ChampionRow[]
}

export interface TierListError {
  error: "unknown_tier" | "unknown_class" | "unknown_sort"
  asked: string
  valid: string[]
}

export interface ChampionFound {
  found: true
  patch: string
  source: string
  champion: ChampionRow
}

export interface ChampionNotFound {
  found: false
  patch: string
  /** The name as the agent passed it. */
  asked: string
  /** A real champion too rare in the jungle to be listed, or a name that matches nobody. */
  reason: "not_in_jungle_data" | "unknown_champion"
  /** The champion it is, when reason is not_in_jungle_data. */
  name?: string
  /** Listed junglers named in it or whose names are closest, best first, at most three. Empty when nothing is close. */
  close_matches: string[]
  message: string
}

export type ChampionResult = ChampionFound | ChampionNotFound

export interface CompareResult {
  patch: string
  source: string
  a: ChampionResult
  b: ChampionResult
  /** Only there when two different champions were found. Worked out here so the agent never does the arithmetic. */
  /** What these numbers can't say. */
  note: string
  comparison?: {
    better_rank: string
    /** null when the rounded win rates are the same. */
    higher_win_rate: string | null
    /** Percentage points between the two rounded win rates. */
    win_rate_gap: number
    more_games: string | null
  }
}

/** The library couldn't be fetched. The agent says so instead of answering from memory. */
export interface LibraryError {
  error: "unavailable"
  message: string
}

export interface BuildFound {
  found: true
  patch: string
  source: string
  champion: string
  build: Build
  /** Names each kind whose top choice under half of players pick, so that it isn't called what most players run. */
  share_note?: string
  /** Set when the champion has too few games for its numbers to be trusted. */
  few_games_warning?: string
  /** What the site's author recommends, which can be something else than most players run. null when there's no guide. */
  guide: { title: string; summary: string; text?: string } | null
}

/** The champion is listed, but the site has nothing of this kind on them. */
export interface NothingOn {
  found: false
  reason: "no_build" | "no_guide"
  champion: string
  message: string
  /** For no_guide: who there are guides on. */
  guides_on?: string[]
}

export type BuildResult = BuildFound | NothingOn | ChampionNotFound | LibraryError

export interface GuideFound {
  found: true
  champion: string
  /** The chapter asked for, or the one line summaries of all of them when none was. */
  chapters: { id: string; title: string; summary: string; text?: string; challengers?: Lesson[] }[]
}

/** There's a guide, but no such chapter in it. */
export interface UnknownChapter {
  error: "unknown_chapter"
  asked: string
  valid: string[]
}

export type GuideResult = GuideFound | UnknownChapter | NothingOn | ChampionNotFound | LibraryError

export interface FundamentalsResult {
  /** The topic asked for in full, or the one line summaries of all of them when none was, or none matched. */
  topics: { id: string; title: string; summary: string; text?: string; challengers?: Lesson[] }[]
  /** With the outline: when things spawn, since "drake" fits several sections and none of their summaries says it. */
  timers?: string
  /** With the outline: more topics to ask for, which the fundamentals don't have but Challenger games say something on. */
  challenger_topics?: string[]
  /** Only there when a topic was asked for that isn't one. */
  unknown_topic?: string
}
