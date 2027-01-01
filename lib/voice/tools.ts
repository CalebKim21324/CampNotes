import { TIERS, type Tier } from "@/lib/tiers"
import { createNameMatcher } from "@/lib/voice/names"
import {
  type Build,
  CLASSES,
  LESSON_STRENGTHS,
  type BuildResult,
  type ChampionNotFound,
  type ChampionResult,
  type ChampionRow,
  type ClassFilter,
  type CompareResult,
  type FundamentalsResult,
  type GuideResult,
  type Lesson,
  type Lessons,
  type Library,
  type LibraryError,
  type Passage,
  type Sort,
  type Source,
  type StudyLesson,
  type TierListError,
  type TierListResult,
  type VoiceChampion,
  type VoiceData,
} from "@/lib/voice/types"

/*
 * The six read-only tools Ask Camp Notes answers from. They run on the server, on the
 * tier list and the library of builds, guides and fundamentals. What the tools are given was written by a language model
 * from something typed in a hurry or spelled by ear, so nothing about it is trusted: anything missing or of the wrong
 * type is read as empty, and no input makes them throw.
 */

/** Below this many games a win rate can be off by more than 4 points, so the agent has to say so. */
export const FEW_GAMES = 500

const DEFAULT_LIMIT = 5
const MAX_LIMIT = 10
/** Far longer than any champion's name. Keeps a runaway value from being matched, or echoed back whole. */
const MAX_TEXT = 60

/* Reading what the model sends */

const readText = (value: unknown) =>
  typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, MAX_TEXT) : ""

function readLimit(value: unknown) {
  const n = typeof value === "string" ? parseInt(value, 10) : value
  if (typeof n !== "number" || Number.isNaN(n)) return DEFAULT_LIMIT
  return Math.min(MAX_LIMIT, Math.max(1, Math.floor(n)))
}

/** Lower case words with single spaces: "AD-Bruisers!" is "ad bruisers". A plus stays, since S+ isn't S. */
const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9+]+/g, " ").trim()

/** Turns { meaning: "every word for it" } around, to look a word up. */
const byWord = <T extends string>(meanings: Record<T, string>) =>
  new Map(Object.entries<string>(meanings).flatMap(([meaning, list]) => list.split(" ").map((word) => [word, meaning as T])))

/** What a phrase means once its filler is gone. Nothing left means `none`, and undefined is no such thing. */
function lookUp<T>(asked: string, filler: RegExp, meanings: Map<string, T>, none: T) {
  const key = words(asked).replace(filler, "").replaceAll(" ", "")
  return key ? meanings.get(key) : none
}

const TIER_WORDS = byWord<Tier | "all">({ S: "s", A: "a", B: "b", C: "c", D: "d", all: "all" })
/** "s", "S tier" and "tier S" are all S. */
const readTier = (asked: string) => lookUp(asked, /\b(the|tiers?|junglers?|champions?)\b/g, TIER_WORDS, "all")

const CLASS_WORDS = byWord<ClassFilter | "all">({
  tank: "tank tanky",
  bruiser: "bruiser fighter",
  "AD bruiser": "adbruiser adfighter",
  "AP bruiser": "apbruiser apfighter",
  assassin: "assassin",
  "AD assassin": "adassassin",
  "AP assassin": "apassassin",
  mage: "mage apmage",
  marksman: "marksman marksmen adc adcarry admarksman admarksmen",
  all: "all",
})
const CLASS_FILTERS: ClassFilter[] = [...CLASSES, "bruiser", "assassin"]
/** "ad bruisers" and "AD bruiser junglers" are both AD bruiser, and "bruiser" alone is both kinds. */
const readClass = (asked: string) =>
  lookUp(asked.replace(/([^s\W])s\b/gi, "$1"), /\b(the|classe?|type|jungler?|champion|champ)\b/g, CLASS_WORDS, "all")

const SORT_WORDS = byWord<Sort>({
  rank: "rank ranking tier strongest",
  win_rate: "win wins winning wr",
  pick_rate: "pick picks picked popular popularity",
  ban_rate: "ban bans banned",
  games: "game games played gamesplayed",
})
/** "winrate", "highest win rate" and "most banned" all work. "Lowest" isn't filler: there's no such order. */
const readSort = (asked: string) =>
  lookUp(asked.replace(/rates?\b/gi, " "), /\b(the|by|highest|most|best|top|percent|percentage)\b/g, SORT_WORDS, "rank")

/** What gives away which section is meant, besides its id and title. Any ending will do: "gank" is also ganking. */
const CHAPTER_WORDS: Record<string, string[]> = {
  "win-condition": ["win", "plan", "playstyle", "spike", "strength"],
  "first-clear": ["clear", "path", "route", "camp", "start"],
  "early-game": ["early", "(counter)?gank", "skirmish", "combo"],
  builds: ["build", "rune", "item", "boot", "buy", "skill", "max", "keystone"],
  // Matchups too: the guides' answer to them is to play your own plan, and to watch for early invaders.
  "go-or-ignore": ["ignore", "ping", "invad", "match ?up", "counter(?!gank)", "against", "versus", "vs"],
  "mid-game": ["mid", "objective", "drake", "dragon", "baron", "herald", "grub"],
  teamfights: ["team ?fight", "engage", "combo"],
  mistakes: ["mistake", "avoid", "wrong"],
}
const TOPIC_WORDS: Record<string, string[]> = {
  pets: ["pet", "scorchclaw", "gustwalker", "mosstomper"],
  "first-camp": ["first camp", "start", "raptor", "buff", "clear", "path", "route"],
  farm: ["farm", "cs"],
  "second-crab": ["crab", "scuttle", "drake", "dragon"],
  smite: ["smite", "treat", "evolve"],
  tracking: ["track", "ward", "enemy jungler"],
  ganking: ["(counter)?gank", "wave"],
  invading: ["invad", "counter ?jungl", "buff"],
  recalling: ["recall", "reset", "back", "base"],
  trading: ["trad", "cross map", "objective", "drake", "dragon", "baron|nash"],
  "holding-smite": ["smite", "hold", "save", "objective", "drake", "dragon", "baron|nash"],
  // Counts twice, so it beats the sections that only mention Baron.
  baron: ["baron|nash", "(?=.*(baron|nash))"],
}

/* What Challenger games showed, where the library has it */

/** Topics the fundamentals have no section on, only the lessons. `near` is where the fundamentals do touch on it. */
export const LESSON_TOPICS: Record<string, { title: string; near?: string; words: string[] }> = {
  // Not with Baron in it: that has its own section, and asking about both is asking for neither.
  drake: { title: "Drake", near: "second-crab and trading", words: ["^(?!.*(baron|nash)).*(drake|dragon)"] },
  grubs: { title: "Grubs", words: ["grub"] },
  herald: { title: "Herald", words: ["herald"] },
  behind: { title: "Playing from behind", words: ["behind", "losing", "comeback"] },
  "after-a-kill": { title: "After a kill", words: ["kill", "after a", "won fight"] },
  // Two words here as well, so it beats a kill on its own.
  "their-jungler-died": { title: "Their jungler is dead", words: ["(?=.*jungl).*(dead|died|dies|kill)", "(?=.*(dead|died|dies|kill)).*jungl"] },
  fights: { title: "Taking fights", near: "invading", words: ["fight", "skirmish", "outnumber"] },
  pace: { title: "Pace", near: "farm and smite", words: ["pace", "benchmark"] },
  // Each of its words only counts with the other one there. Then it has two, and beats drake and grubs on their own.
  "drake-or-grubs": { title: "Drake or grubs", words: ["(?=.*grub).*(drake|dragon)", "(?=.*(drake|dragon)).*grub"] },
  style: { title: "How the top junglers play", words: ["style", "(top|best) jungler"] },
}
const LESSON_WORDS = Object.fromEntries(Object.entries(LESSON_TOPICS).map(([id, { words }]) => [id, words]))

/**
 * The one lesson that goes with a section: one against the author's advice there, or else the surest that is most about
 * it. Given more, the agent mixes up what they counted. How the top junglers play is the exception, as each of those
 * stands on its own. Nothing when there's none.
 */
function challengers(lessons: Lessons | undefined, section: string): { challengers?: Lesson[] } {
  const about = (l: StudyLesson) => l.topics.indexOf(section)
  const differs = (l: StudyLesson) => l.against.includes(section)
  const order = (l: StudyLesson) => LESSON_STRENGTHS.indexOf(l.strength) + about(l)
  const found = (lessons?.list ?? [])
    .filter((l) => about(l) >= 0)
    .sort((a, b) => Number(differs(b)) - Number(differs(a)) || order(a) - order(b) || about(a) - about(b))
    .slice(0, section === "style" ? 2 : 1)
    .map((l): Lesson => ({ finding: l.finding, ...(l.unless && { unless: l.unless }), evidence: l.evidence, ...(differs(l) && { differs: true }) }))
  return found.length ? { challengers: found } : {}
}

const studySource = ({ games }: Lessons): Source => ({ label: `Challenger study, ${games.toLocaleString("en-US")} games` })

/**
 * The section a phrase means. "several" is when it fits more than one as well ("drake"), and it's never a guess
 * between them: the outline comes back instead.
 */
function pickSection<T extends Pick<Passage, "id" | "title">>(sections: T[], asked: string, hints: Record<string, string[]>): T | "several" | undefined {
  const phrase = words(asked)
  const named = sections.find((s) => [s.id, s.title].some((name) => words(name) === phrase))
  if (named) return named
  const hits = sections
    .map((s) => ({ s, n: (hints[s.id] ?? []).filter((hint) => new RegExp(`\\b${hint}`).test(phrase)).length }))
    .filter(({ n }) => n > 0)
    .sort((a, b) => b.n - a.n)
  return hits.length > 1 && hits[0].n === hits[1].n ? "several" : hits[0]?.s
}

/* Writing the results */

/** Rounded the way the site's pages do it, so the agent never says a number the tier list doesn't show. */
const round = (n: number) => Number(n.toFixed(1))

const andList = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`

function fewGamesWarning(games: number) {
  // 95% margin for a win rate near 50%.
  const points = Math.round(196 * Math.sqrt(0.25 / games))
  return `Only ${games} games, so the real win rate could be about ${points} points higher or lower.`
}

const toRow = (c: VoiceChampion): ChampionRow => ({
  name: c.name,
  class: c.class,
  tier: c.tier,
  rank: c.rank,
  win_rate: round(c.winRate),
  pick_rate: round(c.pickRate),
  ban_rate: round(c.banRate),
  games: c.games,
  ...(c.games < FEW_GAMES && { few_games_warning: fewGamesWarning(c.games) }),
})

/** Whichever name goes with the bigger number, or null when they're level. */
const higher = (a: ChampionRow, b: ChampionRow, key: "win_rate" | "games") =>
  a[key] === b[key] ? null : a[key] > b[key] ? a.name : b.name

const inFull = ({ id, title, summary, text }: Passage) => ({ id, title, summary, ...(text && { text }) })
const inShort = ({ id, title, summary }: Passage) => ({ id, title, summary })

/** A result for the agent, and the pages it came from for the reader. */
interface Answer<T> {
  result: T
  sources: Source[]
}
const answer = <T>(result: T, ...sources: Source[]): Answer<T> => ({ result, sources })

const SORT_KEYS = { win_rate: "winRate", pick_rate: "pickRate", ban_rate: "banRate", games: "games" } as const

function createAnswers(data: VoiceData, fetchLibrary: () => Promise<Library>) {
  const { patch } = data
  const source = `${data.region} solo queue, ${data.rank}`
  const byRank = [...data.champions].sort((a, b) => a.rank - b.rank)
  const match = createNameMatcher(data)

  async function load() {
    try {
      const library = await fetchLibrary()
      return library?.builds && library.guides && library.fundamentals ? library : null
    } catch {
      return null
    }
  }
  let fetched: Promise<Library | null> | undefined
  /** The library, fetched once and shared, or null when it can't be had. A failure is forgotten, so the next call retries. */
  const getLibrary = () =>
    (fetched ??= load().then((library) => {
      if (!library) fetched = undefined
      return library
    }))
  const unavailable: LibraryError = {
    error: "unavailable",
    message: "Camp Notes can't load its builds, guides and fundamentals right now.",
  }

  function find(value: unknown): { champion: VoiceChampion } | { missing: ChampionNotFound } {
    const asked = readText(value)
    const m = match(asked)
    if (m.kind === "listed") return { champion: m.champion }

    const missing: Pick<ChampionNotFound, "found" | "patch" | "asked"> = { found: false, patch, asked }
    if (m.kind === "other") {
      return {
        missing: {
          ...missing,
          reason: "not_in_jungle_data",
          name: m.name,
          close_matches: [],
          message: `${m.name} isn't played in the jungle enough to be on the Camp Notes tier list for patch ${patch}.`,
        },
      }
    }
    const closest = m.close.length && `; the closest ${m.close.length > 1 ? "names are" : "name is"} ${andList(m.close)}`
    return {
      missing: {
        ...missing,
        reason: "unknown_champion",
        close_matches: m.close,
        message: asked
          ? `Camp Notes has no champion called "${asked}"${closest || ""}.`
          : "No champion name was given.",
      },
    }
  }

  const pageOf = (c: VoiceChampion, label = c.name): Source => ({ label, href: `/champions/${c.slug}` })

  /** Two win rates side by side read like a matchup, and they aren't one. */
  const note = "These are overall win rates. Camp Notes has no win rate for one champion against another."

  function champion(value: unknown): Answer<ChampionResult> {
    const m = find(value)
    if ("missing" in m) return answer(m.missing)
    return answer({ found: true, patch, source, champion: toRow(m.champion) }, pageOf(m.champion))
  }

  return {
    get_tier_list(params: unknown): Answer<TierListResult | TierListError> {
      const asked = Object(params)
      const [tierText, classText, sortText] = [asked.tier, asked.class, asked.sort_by].map(readText)
      const tier = readTier(tierText)
      if (!tier) return answer({ error: "unknown_tier", asked: tierText, valid: [...TIERS] })
      const kind = readClass(classText)
      if (!kind) return answer({ error: "unknown_class", asked: classText, valid: CLASS_FILTERS })
      const sort = readSort(sortText)
      if (!sort) return answer({ error: "unknown_sort", asked: sortText, valid: ["rank", ...Object.keys(SORT_KEYS)] })

      const fits = byRank.filter(
        (c) => (tier === "all" || c.tier === tier) && (kind === "all" || c.class === kind || c.class.endsWith(` ${kind}`)),
      )
      // Champions level on a stat stay in order of rank.
      if (sort !== "rank") fits.sort((a, b) => b[SORT_KEYS[sort]] - a[SORT_KEYS[sort]])
      return answer(
        {
          patch,
          source,
          tier,
          class: kind,
          sorted_by: sort,
          total: fits.length,
          champions: fits.slice(0, readLimit(asked.limit)).map(toRow),
        },
        { label: "Solo queue tier list", href: "/tierlist/soloq" },
      )
    },

    get_champion: (params: unknown) => champion(Object(params).name),

    compare_champions(params: unknown): Answer<CompareResult> {
      const [first, second] = [champion(Object(params).a), champion(Object(params).b)]
      const [a, b] = [first.result, second.result]
      // The same champion twice has nothing to compare: neither side ranks better.
      if (a.found && b.found && a.champion.name === b.champion.name) return answer({ patch, source, a, b, note }, ...first.sources)
      const sources = [...first.sources, ...second.sources]
      if (!a.found || !b.found) return answer({ patch, source, a, b, note }, ...sources)
      const [x, y] = [a.champion, b.champion]
      const comparison = {
        better_rank: x.rank < y.rank ? x.name : y.name,
        higher_win_rate: higher(x, y, "win_rate"),
        win_rate_gap: round(Math.abs(x.win_rate - y.win_rate)),
        more_games: higher(x, y, "games"),
      }
      return answer({ patch, source, a, b, note, comparison }, ...sources)
    },

    async get_build(params: unknown): Promise<Answer<BuildResult>> {
      const m = find(Object(params).name)
      if ("missing" in m) return answer(m.missing)
      const library = await getLibrary()
      if (!library) return answer(unavailable)
      const { name, games } = m.champion
      const build = library.builds[name]
      if (!build) {
        return answer({
          found: false,
          reason: "no_build",
          champion: name,
          message: `Camp Notes has no build for ${name} on patch ${patch}.`,
        })
      }
      // The author's advice comes along, so an answer about what most players run can't miss that it differs.
      const advice = library.guides[name]?.find((c) => c.id === "builds")
      return answer(
        {
          found: true,
          patch,
          source,
          champion: name,
          build,
          guide: advice ? { title: advice.title, summary: advice.summary, ...(advice.text && { text: advice.text }) } : null,
          ...shareNote(build),
          // Last, where it's hardest to miss.
          ...(games < FEW_GAMES && { few_games_warning: fewGamesWarning(games) }),
        },
        pageOf(m.champion, `${name} build`),
        ...(advice ? [{ label: `${name} guide: ${advice.title}`, href: advice.href }] : []),
      )
    },

    async get_guide(params: unknown): Promise<Answer<GuideResult>> {
      const m = find(Object(params).name)
      if ("missing" in m && !m.missing.name) return answer(m.missing)
      // A guide outlives its champion's place on the tier list, so an unlisted champion can still have one.
      const name = "champion" in m ? m.champion.name : m.missing.name!
      const library = await getLibrary()
      if (!library) return answer(unavailable)
      const guide = library.guides[name]
      if (!guide?.length) {
        if ("missing" in m) return answer(m.missing)
        return answer({
          found: false,
          reason: "no_guide",
          champion: name,
          message: `Camp Notes has no guide on ${name} yet.`,
          guides_on: Object.keys(library.guides),
        })
      }

      const asked = readText(Object(params).chapter)
      const chapter = asked ? pickSection(guide, asked, CHAPTER_WORDS) : "several"
      if (!chapter) return answer({ error: "unknown_chapter", asked, valid: guide.map((c) => c.id) })
      if (chapter === "several") {
        const [page] = guide[0].href.split("#")
        return answer({ found: true, champion: name, chapters: guide.map(inShort) }, { label: `${name} guide`, href: page })
      }
      const { lessons } = library
      const extra = challengers(lessons, `${name} ${chapter.id}`)
      return answer(
        { found: true, champion: name, chapters: [{ ...inFull(chapter), ...extra }] },
        { label: `${name} guide: ${chapter.title}`, href: chapter.href },
        ...(lessons && extra.challengers ? [studySource(lessons)] : []),
      )
    },

    async get_fundamentals(params: unknown): Promise<Answer<FundamentalsResult | LibraryError>> {
      const library = await getLibrary()
      if (!library) return answer(unavailable)
      const asked = readText(Object(params).topic)
      const topic = asked ? pickSection(library.fundamentals, asked, TOPIC_WORDS) : "several"
      const { lessons } = library
      const study = lessons ? [studySource(lessons)] : []
      if (topic && topic !== "several") {
        const extra = challengers(lessons, topic.id)
        return answer(
          { topics: [{ ...inFull(topic), ...extra }] },
          { label: `Fundamentals: ${topic.title}`, href: topic.href },
          ...(extra.challengers ? study : []),
        )
      }

      // The author's own sections come first. Only what fits none of them, or several ("drake"), can be one of these.
      const more = Object.entries(LESSON_TOPICS).flatMap(([id, { title, near }]) => (challengers(lessons, id).challengers ? [{ id, title, near }] : []))
      const found = asked ? pickSection(more, asked, LESSON_WORDS) : undefined
      if (found && found !== "several") {
        const { id, title, near } = found
        const summary = `What Challenger games show${near ? `. The fundamentals cover parts of it in ${near}` : ""}.`
        return answer({ topics: [{ id, title, summary, ...challengers(lessons, id) }] }, ...study)
      }
      const outline = { topics: library.fundamentals.map(inShort), timers: library.timers, ...(more.length && { challenger_topics: more.map((m) => m.id) }) }
      if (!topic) return answer({ ...outline, unknown_topic: asked })
      return answer(outline, { label: "Jungle fundamentals", href: "/fundamentals" })
    },
  }
}

/** "Most players run First Strike" was said of a page that 3 in 10 run. */
function shareNote(build: Build): { share_note?: string } {
  const kinds = Object.entries({ ...build }).filter(([, choices]) => choices?.length && choices[0].pick_rate < 50).map(([kind]) => kind.replace("_", " "))
  if (!kinds.length) return {}
  return { share_note: `Under half of players pick the top choice here for: ${kinds.join(", ")}. Call it the most common one, never what most players run.` }
}

export function createVoiceTools(data: VoiceData, library: () => Promise<Library>) {
  const answers = createAnswers(data, library)
  return {
    get_tier_list: (params?: unknown) => answers.get_tier_list(params).result,
    get_champion: (params?: unknown) => answers.get_champion(params).result,
    compare_champions: (params?: unknown) => answers.compare_champions(params).result,
    get_build: async (params?: unknown) => (await answers.get_build(params)).result,
    get_guide: async (params?: unknown) => (await answers.get_guide(params)).result,
    get_fundamentals: async (params?: unknown) => (await answers.get_fundamentals(params)).result,
  }
}

/**
 * The same tools the way a language model calls them: one object in, a string out. The pages an answer came from go
 * to `onSources` and not in the string: the agent has no use for them, and would read them out.
 */
export function voiceClientTools(data: VoiceData, library: () => Promise<Library>, onSources?: (sources: Source[]) => void) {
  const answers = createAnswers(data, library)
  function send({ result, sources }: Answer<unknown>) {
    try {
      if (sources.length) onSources?.(sources)
    } catch (error) {
      // Showing the sources is an extra. The answer still has to get through.
      console.error(error)
    }
    return JSON.stringify(result)
  }
  return {
    get_tier_list: (params: unknown) => send(answers.get_tier_list(params)),
    get_champion: (params: unknown) => send(answers.get_champion(params)),
    compare_champions: (params: unknown) => send(answers.compare_champions(params)),
    get_build: async (params: unknown) => send(await answers.get_build(params)),
    get_guide: async (params: unknown) => send(await answers.get_guide(params)),
    get_fundamentals: async (params: unknown) => send(await answers.get_fundamentals(params)),
  }
}
