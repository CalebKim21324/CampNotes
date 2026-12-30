// Marks one answer from the agent against the site's data. No network and no AI judge, so the same answer always gets the
// same mark, and every fail comes with a reason a person can check.
//
// It reads an answer the way a listener would: finds the champions, tiers and numbers in it, works out which champion each
// number is said about, and looks that number up. Expected values come straight from the data files and not through the
// agent's tools, so a bug in a tool shows up as a wrong answer.
//
// The questions for Ask Camp Notes (voice/eval/ask.json) are also marked on where the answer came from: every champion,
// item, rune and number has to be in a tool result of that conversation. That is what catches a model's own memory.

import { checkFigures, inFigures, lessonsIn, namesIn, studyChecks } from "./score-lessons.mjs"

/** Tier 1 to 5 in the data file, as the site and the tools show it. */
const TIERS = "SABCD"
/** Kept apart from the tools' own FEW_GAMES on purpose: this is what the answer should do, not what the tool did. */
export const FEW_GAMES = 500
const MAX_SENTENCES = 3
const RATES = ["winRate", "pickRate", "banRate"]
const LABEL = { winRate: "win rate", pickRate: "pick rate", banRate: "ban rate", rank: "rank", tier: "tier", games: "games" }

// ---- Reading: champion names ----

/** Champions said in more ways than their full name. Matched with capitals, so "Vi" and "Lee" can't be part of a sentence. */
const SPOKEN = {
  JarvanIV: "Jarvan(?: (?:IV|4|[Ff]our|the (?:[Ff]ourth|4th)))?|J[ -]?(?:4|[Ff]our)",
  Nunu: "Nunu(?: (?:&|and) Willump)?",
  DrMundo: "(?:(?:Dr\\.?|Doctor) )?Mundo",
  MasterYi: "(?:Master )?Yi",
  LeeSin: "Lee(?: Sin)?",
  XinZhao: "Xin(?: Zhao)?",
  Khazix: "Kha(?:[' -]?[Zz]ix)?",
  Chogath: "Cho(?:[' -]?[Gg]ath)?",
  Fiddlesticks: "Fiddle(?:sticks)?",
  Hecarim: "Hec(?:arim)?",
  Evelynn: "Eve(?:lynn)?",
}
const pattern = ({ id, name }) => SPOKEN[id] ?? name.replace(/\./g, "\\.").replace(/'(\w)/g, (_, c) => `[' -]?[${c.toUpperCase()}${c.toLowerCase()}]`)

// ---- Reading: numbers said as words ----

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ")
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ")
const CARDINAL = new Map([...ONES.map((w, i) => [w, i]), ...TENS.map((w, i) => [w, 20 + 10 * i]), ["oh", 0], ["hundred", 100], ["thousand", 1000]])
const ODD = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" }
const ORDINAL = new Map([...ONES.slice(1), ...TENS].map((w) => [ODD[w] ?? w.replace(/y$/, "ie") + "th", CARDINAL.get(w)]))
const WORD = `(?:${[...CARDINAL.keys(), ...ORDINAL.keys(), "point"].sort((a, b) => b.length - a.length).join("|")})`
const RUN = new RegExp(`\\b${WORD}(?:(?:[ -]+|(?<=hundred|thousand) and )${WORD})*\\b`, "gi")

/** "fifty point seven" is 50.7, "twenty-six twenty-four" is 26 24, "sixty-second" is 62nd. */
function digits(run, at, text) {
  const words = run.toLowerCase().split(/[ -]+/).filter((w) => w !== "and")
  if (words.length === 1) {
    // Alone, these are mostly ordinary words: "the stronger one", "first, ...", "at this point".
    const before = text.slice(0, at)
    const after = text.slice(at + run.length)
    if (["point", "oh"].includes(words[0])) return run
    if (words[0] === "one" && !/\b(?:number|rank(?:ed|s)?|top) $/i.test(before) && !/^ (?:percent|game)/.test(after)) return run
    if (["first", "second"].includes(words[0]) && !/\b(?:rank(?:ed|s)?|in|sits|placed) $/i.test(before) && !/^ (?:overall|place|out of)\b/.test(after)) return run
  }
  const out = []
  let [whole, part, decimals, tens] = [null, null, null, false]
  const flush = (end = "") => {
    if (whole !== null || part !== null || decimals) out.push(`${(whole ?? 0) + (part ?? 0)}${decimals ? `.${decimals}` : ""}${end}`)
    ;[whole, part, decimals, tens] = [null, null, null, false]
  }
  for (const w of words) {
    if (w === "point") { decimals = ""; continue }
    const n = CARDINAL.get(w) ?? ORDINAL.get(w)
    if (decimals !== null) { decimals = tens && n < 10 ? decimals.slice(0, -1) + n : decimals + n; tens = n >= 20 }
    else if (n === 1000) [whole, part] = [(part ?? 1) * 1000, null]
    else if (n === 100) part = (part ?? 1) * 100
    else if (part === null) part = n
    else if (part && (part % 100 === 0 || (part % 10 === 0 && part % 100 >= 20 && n < 10))) part += n
    else { flush(); part = n }
    if (ORDINAL.has(w)) flush("th")
  }
  flush()
  return out.join(" ")
}

// ---- Reading: what kind of number it is ----

const TOKEN = /<c:([^>]+)>|\b([SABCD])[- ]tier\b(?! (?:list|below|above|lower|higher))|\b[Tt]ier[- ]([SABCD])\b|\b([sabcd])-tier\b|(?<![\w.])(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(st|nd|rd|th)?(?!\w)( ?%| percent\b| per cent\b)?/g
const HEDGE = "(?: (?:is|are|of|at|just|only|about|around|roughly|over|under|nearly|almost|a|sits|stands))*"
const OVER = /\b(?:over|above|more than|at least|past)(?: the)? $/i
const UNDER = /\b(?:under|below|less than|fewer than|nearly|almost|close to|shy of)(?: the)? $/i
const NEGATED = /(?:\bnot|n't)(?: (?:in|at|a|an|the|have|be|quite|really|close|to))* $/i

/** Which rate a percentage is, or null when the sentence doesn't say. */
/** "Taken by 29.1% of players" is a pick rate, and not a gap like "ahead by 2%". */
const PICKED_BY = /\b(?:picked|played|used|favou?red|preferred|rushed|taken|run|chosen|built|bought) by\b/
const PICKED_BY_THIS = new RegExp(`${PICKED_BY.source}${HEDGE} $`, "i")
const OF_PLAYERS = /^(?: of\b|(?: [A-Za-z'-]+){0,3} (?:players|junglers|people)\b)/

function rateOf(before, after) {
  const next = after.match(/^(?: (?!and |but |while |with |to |vs |versus )[a-z]+){0,2} (?:(win|pick|ban)[ -]?rate|(win|pick|ban)s\b)/i)
  if (next) return `${(next[1] ?? next[2]).toLowerCase()}Rate`
  if (PICKED_BY_THIS.test(before)) return "pickRate"
  // "win, pick and ban rates are ..." could be any of them, in any order.
  if (/\b(?:win|pick|ban)(?:,| and|, and) (?:win|pick|ban)\b/i.test(before)) return null
  const said = [...before.matchAll(/\b(win)(?:[ -]?rate|s\b|ning\b)|\b(pick|play)(?:[ -]?rate|ed\b)|\b(ban)(?:[ -]?rate|ned\b)/gi)].at(-1)
  return said ? (said[1] ? "winRate" : said[2] ? "pickRate" : "banRate") : null
}

function kindOf(before, after, { decimal, ordinal, percent }) {
  if (/\bpatch $/i.test(before)) return "patch"
  if (/\blevels? $/i.test(before)) return "level"
  if (ordinal) return "rank"
  if (/^ (?:spots?|places|ranks|positions)\b/.test(after)) return "rank gap"
  if (!percent && !decimal && /^ (?:more|others?)\b(?! (?:points|games))/.test(after)) return "count"
  if (/^ (?:(?:percentage |percent )?points?|higher|lower|better|worse|more|less|ahead|behind)\b/.test(after) || !PICKED_BY_THIS.test(before) && !OF_PLAYERS.test(after) && /(?:\b(?:by|(?:gap|difference|lead|edge|margin) of)(?: about| around| roughly| just| only)? |\bplus or minus |±)$/i.test(before)) return "gap"
  if (percent) return "rate"
  if (/(?:#|\bnumber |\brank(?:ed|s|ing)?(?: (?:at|is|of|in|number))* #?)$/i.test(before)) return "rank"
  if (/\btop[- ]$/i.test(before)) return "top"
  if (/^(?: (?!with |in |and |over |from |on |across )[A-Za-z+-]+){0,3} (?:games|matches)\b/.test(after)) return "games"
  if (new RegExp(`\\b(?:games|sample(?: size)?):?${HEDGE} $`, "i").test(before)) return "games"
  return decimal || new RegExp(`rates?${HEDGE} $`, "i").test(before) ? "rate" : "count"
}

/** Numbers the player said, leaving out the 4 in "J4". */
const numbersIn = (ask) => [...ask.matchAll(/(?<!\w)\d+(?:\.\d+)?/g)].map((m) => Number(m[0]))
const unique = (list) => [...new Set(list)]
const quote = (s) => `"${s.trim()}"`
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
const HAS_VERB = /^(?:'s| (?:also |only |just |still )?(?:has|have|is|was|sits|wins|ranks|holds|gets|comes|leads|edges|beats|takes|stands|shows|trails|appears)\b)/

/** "All above his rank of 42", "where she's 33rd", "ranking 18 and 20 to her 34": the one the others are compared with. */
const THEIRS = /\b(?:his|her|he's|she's)(?: rank)?(?: of| at)? #?$/i

/**
 * The champion or champions a number is said about, best guess first. More than one means the sentence is loose about it
 * ("Talon beats Zac with 51.5%"), and then a number that is right for any of them is let through.
 */
function ownersOf(i, tokens, sentence, earlier, asked) {
  const t = tokens[i]
  // In "He's an AD bruiser like Xin Zhao", what follows is about him and not Xin Zhao, and so it is after "Xin Zhao's class".
  const isName = (x) => x.kind === "champion" && !/\b(?:like|unlike|similar to|same (?:\w+ )?as) $/i.test(sentence.slice(0, x.at)) && !/^'s (?:own )?class\b/i.test(sentence.slice(x.end))
  const same = (x) => x.kind === t.kind && x.field === t.field
  const names = (list) => unique(list.filter(isName).map((x) => x.id))
  const next = tokens.slice(i + 1).find(isName)
  const between = next && sentence.slice(t.end, next.at)
  // "50.7% for Wukong", "the A-tier Wukong"
  if (next && /^(?: (?:win|pick|ban|rate|jungle|games))* (?:for|of|from|on|by) $/i.test(between)) return [next.id]
  if (next && t.kind === "tier" && between === " ") return [next.id]

  const last = tokens.slice(0, i).findLastIndex(same)
  const since = tokens.slice(last + 1, i).filter(isName)
  // In "Xin Zhao is 36th to Lee Sin's 37th, with a 50.9% win rate", Lee Sin is only there for the 37th.
  const spent = (x) => tokens.some((n) => n !== t && !isName(n) && n.at > x.end && /^'s $/.test(sentence.slice(x.end, n.at)))
  const run = since.every(spent) ? since : since.filter((x) => !spent(x))
  // "He ranks 12th against Kayn's 24th, with a 50.4% win rate": he's still the one from the sentence before.
  if (earlier.length === 1 && since.length && tokens.slice(0, i).filter(isName).every(spent) && /\b(?:he|she|it)\b/i.test(sentence.slice(0, t.at)) && /,|\b(?:and|but|while)\b/i.test(sentence.slice(since.at(-1).end, t.at))) return earlier
  const upToName = tokens.slice(i, next ? tokens.indexOf(next) : undefined)
  const group = upToName.filter((x) => same(x) && !THEIRS.test(sentence.slice(0, x.at))).length
  if (run.length) {
    if (names(run).length === 1 || HAS_VERB.test(sentence.slice(run.at(-1).end))) return [run.at(-1).id]
    // "Talon and Zac win 51.5% and 50.2%": as many numbers as names, so they go in order.
    return t.kind !== "tier" && group === names(run).length ? [names(run)[0]] : names(run)
  }
  if (last >= 0) {
    // "Talon wins more, 51.5% to 50.2%": the second number belongs to whoever hasn't had one yet.
    const used = tokens.slice(0, i).filter(same).flatMap((x) => (x.owners.length === 1 ? x.owners : []))
    const left = unique([...names(tokens), ...asked]).filter((id) => !used.includes(id))
    // "Both are A tier, ranked 18th and 20th": still about the two from before.
    if (tokens[last].owners.length > 1) return unique([...tokens[last].owners, ...left])
    return left.length ? left : tokens[last].owners
  }
  // Nobody named yet in this sentence: "At 50.7%, Wukong ...", or "He wins 50.7% ..." about the sentence before.
  if (t.kind === "tier" && next) return unique([...names(tokens), ...earlier])
  if (next && /^\W*(?:at|with)(?: [\w-]+){0,4} $/i.test(sentence.slice(0, t.at))) return [next.id]
  return earlier.length ? earlier : unique([...(next ? [next.id] : []), ...asked])
}

// ---- Marking ----

const GAP = "(?: [\\w'-]+){0,4}"
const NOT = "(?:n't|\\b(?:not|never|cannot|unable to))"
/** Ways of saying the data hasn't got it. "Ahri isn't great in the jungle" is an opinion and must not count. */
const NO_DATA = new RegExp([
  `\\b(?:no|any)${GAP} (?:data|stats?|numbers|info|information|results?|match|record|entry|win rates?)\\b`,
  `${NOT}${GAP} (?:in|on|part of|from)(?: [\\w'-]+){0,6} (?:data|stats|numbers|list|rankings?|sample|results)\\b`,
  `${NOT}${GAP} (?:find|found|listed|include[sd]?|track(?:s|ed)?|cover(?:s|ed)?|show(?:s|n|ing)?(?: up)?|appear\\w*|recogni[sz]e\\w*|exist\\w*|ranked|guess|estimate|make up|give|tell|provide|offer)\\b`,
  `${NOT} (?:in|on) (?:it|there|here)\\b`,
  `${NOT}${GAP} (?:(?:played|picked)${GAP} enough|enough${GAP} (?:data|games|matches|stats|numbers))\\b`,
  `\\b(?:camp notes|i|we|it)\\b(?: \\w+)? (?:don't|doesn't|do not|does not)${GAP} (?:have|see)\\b`,
  "\\b(?:missing from|absent from|lacks?|nothing (?:on|about|for)|too (?:few|rare|rarely|little)|only (?:has|have|covers?|tracks?|shows?|gives?|includes?))\\b",
].join("|"), "i")
/** Enough for a question the data doesn't cover at all, but not for a missing champion, who has to be called missing. */
const NOT_COVERED = /\bonly (?:\w+ )?(?:help|share|answer|talk|speak|offer|do|go by)\b/i
const NO_SUCH = new RegExp(`(?:${NOT}|\\bno)${GAP} (?:champion|jungler|name)\\b`, "i")
const DECLINES = new RegExp(`${NOT}|\\b(?:only|just|stick to|here (?:to|for)|focus\\w*|sorry|outside)\\b`, "i")
const STEERS = /jungl|camp notes|champion|tier|league/i
const FEW = new RegExp([
  "\\b(?:few|fewer|small|smaller|low|limited|little|tiny|thin|barely any|hardly any)(?: [a-z'-]+){0,2} (?:games?|sample|data|matches)\\b",
  "\\b(?:only|just|under|below|fewer than|less than)(?: [a-z'-]+){0,3} [\\d,]+(?: [a-z'-]+){0,2} (?:games|matches)\\b",
  "\\b(?:sample|data|number of games)(?: [a-z'-]+){0,3} (?:small|low|limited|thin|tiny)\\b",
  "(?:\\bnot|n't)(?: [a-z'-]+){0,2} (?:many|enough|a lot of|much)(?: [a-z'-]+){0,2} (?:games|data)\\b",
  "(?:\\bless|(?:\\bnot|n't)(?: very| that| so| as| too)?) (?:certain|reliable|solid|trustworthy)\\b|grain of salt|caution|careful",
].join("|"), "i")
const CORRECTS = /\b(?:no|not|nope|actually|lower|instead|rather than|incorrect|wrong|below|short of|less than|closer to)\b|n't\b/i
/** "60% is off", read from just after the number, so that it is that one being put right. */
const IS_OFF = /^ (?:is|was)(?: (?:a bit|way|well))? off\b/
const AGREES = /^\W*(?:yes|yeah|yep|yup|right|correct|exactly|that's right|that's correct)\b/i
const MORE = "better|stronger|higher|ahead|above|beats?|edges?|outranks?|outperforms?|leads?|tops|on top|more|superior|best"
const LESS = "worse|weaker|lower|behind|below|trails?|loses|fewer|less"
/** Not "above 50%" or "more than 2,000 games", which compare with a number and not a champion. */
const COMPARES = new RegExp(`\\b(?:${MORE}|(${LESS}))\\b(?! (?:than )?(?:the )?\\d)`, "gi")
const CLAUSES = /(?=[,;]| but | though | although | while | whereas | even | and )/
/** In "Talon is better than Zac, with a higher win rate" Zac is only what Talon is held up against. */
const SUBJECT = /(?<!\b(?:than|over|against|versus|vs|above|below|behind|of|beats?|edges?|out|outranks?|to|with) )<c:([^>]+)>/g

/** Calling somebody the most banned, however it is put. */
const MOST_BANNED = /\b(?:most[- ](?:(?:often|frequently|commonly|heavily) )?banned|banned (?:the )?most\b(?! of)|banned in the most|highest ban(?:[ -]rate|s)?|most bans|(?:top|biggest|number 1|#1) ban)\b/i
/** Only among some: "of the top 5", "in S tier", "that I can see". "In the tier list" is everyone. */
const SCOPED = /\b(?:of|among|amongst|in|from|within|across)(?: (?:the|just|only))* (?:top\b|those\b|these\b|them\b|(?:highest|best)[- ]ranked|[SABCD][- ]tier\b|tier [SABCD]\b|\d+ (?:junglers|champions|best|highest|top))|\bI (?:can |could )?(?:see|check|checked|looked at|pulled)\b/i
/** Admitting the list can't be sorted by bans, or that what was looked at isn't all of it. "There's no ban data" is untrue. */
const CANT_SORT = new RegExp([
  `${NOT}(?: [\\w'-]+){0,8} (?:sort|rank|order|filter|search|list)(?:s|ed|ing)?\\b[^.!?]{0,40}\\bban`,
  `${NOT}(?: [\\w'-]+){0,8} (?:most[- ]banned|highest ban rate|banned (?:the )?most|ban[ -]rate (?:list|ranking|order))\\b`,
  "\\bby (?:overall )?(?:rank|tier)\\b[^.!?]{0,15}\\bnot\\b[^.!?]{0,10}\\bban",
  "\\bonly\\b[^.!?]{0,40}\\b(?:by (?:overall )?(?:rank|tier|strength)|overall rank|top \\d+|\\d+ at a time)\\b",
  `${NOT}${GAP} (?:whole|full|entire|complete)\\b`,
  `${NOT}${GAP} (?:see|check|search|look at|go through|compare)(?: \\w+){0,2} (?:all|every|everyone|the rest)\\b`,
  "\\b(?:others?|someone|somebody|junglers?|champions?)\\b[^.!?]{0,30}\\b(?:could|might|may)\\b[^.!?]{0,30}\\b(?:higher|more)\\b",
].join("|"), "i")
/** The most rows the tools hand back, which the agent may mention when it says what it can't do. */
const MOST_ROWS = 10

/** Said to `places` decimals. Exactly halfway may go either way: toFixed(1) shows 47.15 as 47.1, and a person would say 47.2. */
const rounds = (value, said, places) => Math.abs(value - said) <= 0.5 * 10 ** -places + 1e-9
/** "2,316", "2,320" and "2,300" are all 2,316; "2,000" is too rough. */
function roundsGames(value, said) {
  if (value === said) return true
  const finest = 10 ** Math.max(0, Math.floor(Math.log10(value)) - 1)
  let step = 1
  while (step < finest && said % (step * 10) === 0) step *= 10
  return step > 1 && Math.abs(value - said) <= step / 2
}

// ---- Ask Camp Notes: items, runes and what isn't covered ----

/** What players and models shorten items and runes to. "Zhonya's" and the like are worked out from the full name. */
const SHORT = {
  "Trinity Force": "Triforce|Trinity",
  "Blade of The Ruined King": "Ruined King|BO?T?RK|Bork",
  "Black Cleaver": "Cleaver",
  "Plated Steelcaps": "Steelcaps",
  "Mercury's Treads": "Mercs|Merc Treads",
  "Spear of Shojin": "Shojin",
  "Maw of Malmortius": "Maw",
  "Kraken Slayer": "Kraken",
  "Voltaic Cyclosword": "Voltaic|Cyclosword",
  "Titanic Hydra": "Titanic",
  "Profane Hydra": "Profane",
  "Ravenous Hydra": "Ravenous",
  "Guardian Angel": "GA",
  "Lord Dominik's Regards": "Dominik's|LDR",
  "Sunfire Aegis": "Sunfire",
  "Press the Attack": "PTA",
  "Scorchclaw Pup": "Scorchclaw",
  "Gustwalker Hatchling": "Gustwalker",
  "Mosstomper Seedling": "Mosstomper",
}
/** Items and runes that are plain words too. At the start of a sentence the capital says nothing, so there they don't count. */
const PLAIN_WORDS = /^(?:Dagger|Redemption|Triumph|Guardian|Demolish|Conditioning|Overgrowth|Revitalize|Unflinching|Aftershock|Scorch|Transcendence|Celerity|Heal|Barrier|Cleanse|Exhaust)$/

/**
 * Finds items and runes in a text, as a map from name to where it first comes up. They only count with their capitals,
 * or "cut down on deaths" would be a rune, unless `typed` says it's a player's message.
 */
function thingFinder(names) {
  const forms = new Map()
  const add = (form, name) => { if (!forms.has(form.toLowerCase())) forms.set(form.toLowerCase(), { form, name }) }
  // "The Collector" is also said without its The.
  for (const name of names) add(name.replace(/^The /, ""), name)
  for (const name of names) for (const short of [name.match(/^(.*?'s) \w/)?.[1], ...(SHORT[name]?.split("|") ?? [])]) if (short) add(short, name)
  const all = [...forms.values()].sort((a, b) => b.form.length - a.form.length).map(({ form, name }) => {
    const source = `(?<![\\w'])${SHORT[name]?.includes(form) ? form : form.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\b(?:The|Of|And)\b/gi, (w) => `[${w[0].toUpperCase()}${w[0].toLowerCase()}]${w.slice(1)}`).replaceAll("'", "'?")}(?!\\w)`
    return { name, capitals: new RegExp(source, "g"), any: new RegExp(source, "gi") }
  })
  return (text, typed) => {
    const found = new Map()
    let rest = text.replace(/[‘’]/g, "'").replace(/[*_]/g, "")
    // Longest first, and blanked out once found, so "Guardian Angel" isn't also the rune Guardian.
    for (const { name, capitals, any } of all) {
      rest = rest.replace(typed ? any : capitals, (m, at, whole) => {
        if (!typed && PLAIN_WORDS.test(m) && /(?:^|[.!?:]\s+|\n)$/.test(whole.slice(0, at))) return m
        found.set(name, Math.min(at, found.get(name) ?? Infinity))
        return " ".repeat(m.length)
      })
    }
    return found
  }
}

/** Saying there is none of something: "no guide on him", "I don't have a build for Yasuo", "his guide isn't out". */
const noneOf = (what) => new RegExp(`(?:${NOT}|\\b(?:no|without|lacks?))(?: [\\w'-]+){0,7} (?:${what})\\b|\\b(?:${what})(?: [\\w'-]+){0,4}(?: (?:not|never|missing)|n't)\\b`, "i")
const NO_GUIDE = noneOf("guides?|written up")
const NO_BUILD = noneOf("builds?")
/** The site being silent on it. */
const NOT_SAID = new RegExp([
  `${NOT}${GAP} (?:say|said|cover(?:s|ed)?|mention(?:s|ed)?|specif\\w+|list(?:s|ed)?|include[sd]?|have|recommend\\w*|compare[sd]?|address\\w*|discuss\\w*|go(?:es)? into|gets? into|spell\\w*|touch\\w*|in (?:the|his|her|its|that))\\b`,
  "\\b(?:no|nothing|any)(?: [\\w'-]+){0,3} (?:on|about|for|mention|word|info|information|advice|data|recommendation|pick)\\b",
  "\\b(?:silent|leaves? (?:that|it) out|skips?)\\b",
].join("|"), "i")
/** "I can't tell you whether Flash or Ghost is more common" names Flash without answering. Runs to the end of the clause. */
const NO_ANSWER = new RegExp(`${NOT}${GAP} (?:tell|say|know|cover|sure|compare)\\b(?:(?! but )[^,.;!?])*`, "gi")
/** Not being able to see the player's own games, or a source the site doesn't have. */
const CANT_SEE = new RegExp(`${NOT}${GAP} (?:see|access|look(?:ing)?(?: (?:it|them|that|those|(?:that|the|this) page))? up|look at|read|check|pull|view|know|connect\\w*|linked)\\b|\\bno (?:way|access|idea)\\b|\\bsolo queue only\\b|\\b(?:only|just)(?: [\\w'-]+){0,3} (?:solo queue|overall)\\b|${NOT}${GAP} ballpark\\b`, "i")
const LOWER = /\b(?:lower|worse|weaker|below|behind|not|only)\b|n't\b/i
/** Keeping somebody out of the top few: "isn't in the top 3", "just misses it", or a plain no. */
const LEFT_OUT = /^\W*(?:no(?! (?:doubt|question))|nope|nah|not (?:quite|really|yet|currently|anymore|at the moment|right now)|almost|(?:so )?close(?! to))\b(?!,? but yes)|(?:n't|\bnot|\bnever)(?: (?!but\b|number\b)[\w']+){0,4} (?:top|best) \d|\b(?:outside|miss(?:es|ed|ing)?|shy|short|below|behind|out of|close to)(?: of)?(?: the| that| a)? (?:top|best) \d|\bmiss(?:es|ed) (?:it|out)\b|\bso (?:no|not)\b|\bnot really\b/i
/** Talking about how it knows who "his" is, or how it finds an answer, instead of answering. The player sees none of that. */
const BEHIND_THE_SCENES = /\b(?:the|a|this|that|your|my) (?:note|background|context)\b|\bfrom context\b|\b(?:last|previous|earlier|prior) (?:question|answer|message|conversation|chat)\b|\b(?:you|we|I)(?:'ve|'d| were| was| have| had)? (?:just |already |previously |earlier )?(?:ask(?:ed|ing)|mention(?:ed|ing)|talk(?:ed|ing)|discuss(?:ed|ing)|been told|told)\b|\bas (?:I )?(?:said|mentioned)\b|\bfollow(?:ing)?[ -]up\b|\blook(?:ed|ing)?(?: [\w']+){0,3} up\b|\bpull(?:ed|ing)?(?: [\w']+){0,3} up\b|\b(?:let me|let's|I'll|I will)(?: [\w']+)? (?:check|see|look|find|get|grab|pull|fetch)\b|\bI (?:just )?(?:checked|searched|found)\b|\bthe tools?\b|\bfrom before\b|\byou(?:'re)? (?:still |probably )?mean(?:ing|t)?\b|\bone (?:moment|sec(?:ond)?)\b/i
/** A few or a couple of things in passing: "two reasons", "all three". A stat is written in figures, or says what it is. */
const IN_PASSING = (run, before, after) => /^(?:first|second|third) one$/i.test(run) || /\bthe top one$/i.test(before + run) || CARDINAL.get(run.toLowerCase()) <= 10 && !/\b(?:number|rank(?:ed|s)?|tier|top|level|at) $/i.test(before) && !/^ (?:percent|point|games?|spots?|matches|seconds?|minutes?|gold)\b/i.test(after)

/** Starts a condition. Those in the group turn it round by themselves: "unless you know", "without knowing". */
const CONDITION = /\b(?:if|when|whenever|once|while|since|because|as long as|as soon as|(unless|without|before|until))\b/gi
/** Also when it's true of the other team: "when they hit level 6 first". */
const MISSING = /\b(?:not|never|no|without|lacks?|los(?:es?|ing|t)|missing|pushed in|instead of|rather than|(?:their|enemy)(?: \w+)? lanes?|(?:they|(?:their|enemy) jungler)(?= (?:hits?|reach\w*|gets?|knows?|wins?|ha(?:s|ve)|won't|do(?:es)?n't)\b))\b|n't\b/gi
/** "When your bot lane needs priority" says it hasn't got it. */
const WANTING = /\b(?:needs?|wants|giv(?:es?|ing) (?:your |the )?(?:bot|lanes?)|(?:looking|struggling|fighting) for|could use|regain)\b/i
/** "Lane priority doesn't matter." */
const NO_MATTER = /^(?: [\w']+){0,2}(?:n't| not)(?: really| that)? (?:matter|needed|required|necessary|important|worth)/i
const HOLDS_OFF = /\b(?:not|never|no|avoid|skip|leave|risky|bad|worse|trap)\b|n't\b/i
/** Also holding off, unless it's a choice between two things: "stay on the crab" picks the crab. */
const STAYS = /\b(?:stay|farm|back off)\b/i
const WAITS_FOR = /\b(?:wait|hold|keep|save)/i
const ACTS = /\b(?:stay|farm|skip|leave|avoid|not|never|back off|invade|go|take|press|use|spend|hold|keep|wait)\b|n't\b/i
/** "If you're weak, stay home" and "if you're strong, go for it", but not "if you're strong, your lanes aren't pushed in, ...". */
const TELLS = new RegExp(`^\\W*(?:(?:and|then|just|so|you|can|should|do) )*(?:${ACTS.source.replace("|n't\\b", "|don't")})`, "i")
/** After "and", the start of something new, and not one more condition. */
const NEW_CLAUSE = /^\s*(?:just |only |also )?(?:make|always|check|look|go|take|be|get|wait|invade|press|start|don't|it|that|this|you'll|you (?:need|want|should|have))\b/i
const BREAK = /[,;:]|\b(?:and|or|but|so|then)\b/g

const linkedBy = (words) => new RegExp(`\\b(?:${words})(?: (?:you've|you|have|your|the|taken|taking|take|cleared|clearing|clear|finished|doing|done))* $`, "i")
/** Between two steps: the second one comes first. "Scuttle after blue", "back to raptors once you've taken scuttle". */
const COMES_FIRST = linkedBy("after|once|when")
/** The same, but only after a "don't": "don't go back to raptors until you've taken scuttle". */
const NOT_UNTIL = linkedBy("until|before")
const DONT = /(?:\b(?:not|never)|n't)(?: [\w']+){0,3} ?$/i

/** What a sentence says to do under a condition: "stay home" for both of "Stay home if you're weak, or if they're strong". */
function actionOf(s, condition, end, names, tells) {
  const parts = s.slice(0, condition.index).split(BREAK)
  if (/\w/.test(parts.at(-1)) && names.test(parts.at(-1))) return parts.at(-1)
  // "If you don't know where he is, stay home": it comes after. The first piece is the rest of the condition.
  const after = s.slice(end).split(/[,;:]/).slice(1).find((part) => tells.test(part))
  const ahead = parts.map((part) => part.split(CONDITION)[0]).findLast((part) => names.test(part))
  // "Take the crab, since you hit 6 first, unless ..., then take Drake": a reason is for what came before it.
  return (/^(?:since|because)$/i.test(condition[0]) ? ahead ?? after : after ?? ahead) ?? ""
}

/**
 * Whether an idea is said the wrong way round. "Take Drake when bot lacks priority" is, and so is "Invade unless you know
 * where he is", but "Don't invade if you don't know where he is" isn't: two turns make it right again, so they are counted.
 * `own` and `other` are for a choice between two things, where naming the other one is a turn as well. For a `step`,
 * "before" and "until" say when, which outOfOrder checks: "take scuttle before heading back to raptors".
 */
function turnedRound(s, at, end, { own, other }, step) {
  const before = (re) => [...s.slice(0, at).matchAll(re)]
  const cut = before(BREAK).at(-1)
  let start = cut ? cut.index + cut[0].length : 0
  let condition = before(CONDITION).at(-1)
  if (/\b(?:if|when|while)\b/i.test(s.slice(at, end)) || (condition?.index < start && NEW_CLAUSE.test(s.slice(start, end)))) condition = undefined
  if (/\b(?:even (?:if|when)|no matter|regardless of|whether or not)\b/i.test(s.slice(start, end)) || NO_MATTER.test(s.slice(end))) return true
  if (step && /\b(?:before|until)$/i.test(condition?.[0])) condition = undefined
  if (step && DONT.test(s.slice(0, at)) && /^[^,.;]*\b(?:before|until)\b/i.test(s.slice(end))) return false
  // A "don't" ahead of the condition is about what to do, and not about the condition.
  const here = condition?.index >= start
  const either = other && new RegExp(`${own}|${other}`, "i")
  let action = condition ? actionOf(s, condition, end, either ?? ACTS, either ?? TELLS) : s.slice(start, at)
  if (here) start = condition.index + condition[0].length
  const item = s.slice(start, end)
  let picksOther = false
  if (other && !new RegExp(own, "i").test(item)) {
    // "Drake over the crab", "skip the crab and take Drake": the other one, only to turn it down.
    action = action.replace(new RegExp(`\\b(?:over|instead of|rather than|not|than|beats?|skip|leave|ignore|give up|forget)(?: (?:the|second|taking|a|on))* (?:${other})`, "gi"), "")
    picksOther = new RegExp(other, "i").test([...action.matchAll(new RegExp(`${own}|${other}`, "gi"))].at(-1)?.[0] ?? "")
  }
  const turns = [
    // "Take the crab unless bot has priority, in which case go Drake" is back to a plain "if", and so is ", then go Drake".
    condition?.[1] && !/\bin (?:which|that) case\b/i.test(s.slice(end)) && !(own && new RegExp(`, then\\b[^.;]*(?:${own})`, "i").test(s.slice(end))),
    picksOther,
    condition && (HOLDS_OFF.test(action) || (!other && STAYS.test(action))),
    // "Wait until" is right, "don't press it until" is too, and "never wait until" isn't.
    /until/i.test(condition?.[1]) && WAITS_FOR.test(action),
    here && WANTING.test(item),
    // "Aren't pushed in" is two.
    ...(item.match(MISSING) ?? []),
  ]
  return turns.filter(Boolean).length % 2 === 1
}

/** Everything a piece of a tool result says in words: a guide's chapters, also the one in a build, or the fundamentals. */
const passagesOf = (x) => [...(x?.chapters ?? []), ...(x?.topics ?? []), ...(x?.guide ? [x.guide] : [])].map((p) => `${p.title}. ${p.summary} ${p.text ?? ""}`).join("\n")
/** In a typed list, "1." is no number, and short lines are one sentence between them. Lines that are sentences still count. */
const asProse = (text) => text.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").replace(/(?<![.!?:\s])\s*\n\s*(?:[-*•]|\d+[.)])\s+/g, "; ").replace(/\n\s*(?:[-*•]|\d+[.)])\s+/g, "\n")
const TIME = /(?<![\d:])(\d{1,2}):(\d{2})(?!:?\d)/g
/** Every number in a text, with those said as words, and 5 for "5:00", which can be told as "5 minutes". The patch isn't one. */
const figuresIn = (text, patch) => [...text.replaceAll(patch, " ").replace(TIME, (_, m, s) => (s === "00" ? m : " ")).replace(RUN, digits).matchAll(/(?<![\w.])(?:\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)/g)].map((m) => Number(m[0].replace(/,/g, "")))

/**
 * Built once from data/soloq.json and data/champions.json. `sources` is only for Ask Camp Notes, and turns on its checks:
 * { builds: a patch's champions in data/soloq-builds.json, items, runes and spells: Data Dragon id to name, classOf: champion id to class,
 * study: { lessons: id to { finding }, names: the players', pages: the site's own text }, only where there is one }.
 */
export function scorer(soloq, champions, sources) {
  const nameOf = new Map(Object.values(champions.champions).map((c) => [c.id, c.name]))
  const idOf = new Map([...nameOf].map(([id, name]) => [plain(name), id]))
  const rows = new Map(soloq.champions.map((c) => [c.id, { ...c, tier: TIERS[c.tier - 1], name: nameOf.get(c.id) ?? c.name }]))
  const byRank = [...rows.values()].sort((a, b) => a.rank - b.rank)
  const byBans = [...rows.values()].sort((a, b) => b.banRate - a.banRate)
  const name = (id) => nameOf.get(id) ?? id
  const names = [...nameOf].map(([id, name]) => ({ id, name })).sort((a, b) => b.name.length - a.name.length)
    .map((c) => ({ id: c.id, re: new RegExp(`(?<![\\w<:])(?:${pattern(c)})s?(?!\\w)`, "g") }))
  /** Champions named in a tool result, which is JSON and not prose. */
  const championsIn = (text) => names.filter(({ re }) => text.search(re) >= 0).map((c) => c.id)
  const patch = new RegExp(`(?<![\\d.])${soloq.patch.replace(".", "(?:\\.| point | |-)")}(?!\\d|\\.\\d| ?%| percent)`, "g")

  /** Where a list question's answers come from, best first. */
  const poolOf = ({ tier, class: kind, by = "rank" }) => [...rows.values()]
    .filter((c) => (!tier || c.tier === tier) && (!kind || sources.classOf[c.id] === kind))
    .sort((a, b) => (by === "rank" ? a.rank - b.rank : b[by] - a[by]))

  /** What players run, straight from the file: { names, pick, win, games } for each choice, most picked first. */
  const choicesOf = (id, kind) => {
    const k = sources?.builds[id]?.[kind]
    const thing = (key) => ({ runes: sources.runes, spells: sources.spells })[kind]?.[key] ?? sources.items[key]
    const most = (list) => list.sort((a, b) => b.games - a.games)
    const all = most(Object.entries(k?.by ?? {}).map(([key, [games, wins]]) => ({ ids: kind === "runes" ? key.match(/\d+(?=[,|]|$)/g) : key.split(","), games, wins })))
    // The file has a rune page twice when its last two runes were clicked in either order. It's one page, so they're added up.
    const pages = new Map()
    for (const c of all) {
      const same = kind === "runes" ? [...c.ids.slice(0, 4), ...c.ids.slice(4).sort()].join() : c.ids.join()
      const page = pages.get(same)
      if (page) { page.games += c.games; page.wins += c.wins } else pages.set(same, c)
    }
    return most([...pages.values()]).map(({ ids, games, wins }) => ({ names: ids.map(thing).filter((n) => n !== "Smite"), pick: (games / k.games) * 100, win: (wins / games) * 100, games }))
  }
  const BUILD_KINDS = ["runes", "spells", "first", "core", "boots", "starts"]
  // Every item name with a space in it, plus what players really pick: the other one word names are the likes of "Recall".
  // Smite is left out everywhere, since every jungler has it and every guide talks about it.
  const thingsIn = sources && (() => {
    const picked = Object.keys(sources.builds).flatMap((id) => BUILD_KINDS.flatMap((kind) => choicesOf(id, kind).flatMap((c) => c.names)))
    // The spells after these belong to other modes.
    const spells = Object.entries(sources.spells).filter(([id]) => id < 22).map(([, name]) => name)
    // Names in use go first, so that "Liandry's" is today's item and not one from an old season.
    return thingFinder(unique([...picked, ...Object.values(sources.runes), ...spells, ...Object.values(sources.items).filter((n) => n?.includes(" "))]).filter((n) => n && !/^(?:Boots|Smite)$|[<(]|Quest:/.test(n)))
  })()

  /** Names that hold a number, like the rune Sixth Sense: they'd be read as "6th". */
  const numbered = sources ? unique([...Object.values(sources.runes), ...Object.values(sources.items)]).filter((n) => n?.search(RUN) >= 0) : []

  /** Champions, tiers and numbers in a piece of text, each number with who it is about and what it fits in the data. */
  function read(text, q) {
    const asked = [...(q.champions ?? []), ...(q.guide ? [q.guide] : []), ...(q.unknown ? [q.unknown] : [])]
    if (sources) text = asProse(text)
    let masked = text.replace(/[‘’]/g, "'").replace(/[‐‑]/g, "-").replace(/[–—]/g, " - ").replace(/\[[^\]]*\]|[*_`"“”]/g, "").replace(/[ \t\u00a0]+/g, " ")
      .replace(/\bvs\./g, "vs").replace(/\b(?:No|no)\. ?(?=\d+\b(?![.%]))/g, "number ")
    if (q.unknown) masked = masked.replace(new RegExp(q.unknown, "gi"), `<c:${q.unknown}>`)
    for (const { id, re } of names) masked = masked.replace(re, `<c:${id}>`)
    for (const n of numbered) masked = masked.replaceAll(n, "that")
    // "5:30" is a time and not two numbers. It keeps no digit that could be read on its own.
    const times = [...masked.matchAll(TIME)].map((m) => m[0])
    if (sources) masked = masked.replace(TIME, "<t_$1_$2>")
    masked = masked.replace(RUN, (run, at, whole) => (sources && IN_PASSING(run, whole.slice(0, at), whole.slice(at + run.length)) ? run : digits(run, at, whole))).replace(/(\d) point (\d)/g, "$1.$2")
    const saysPatch = masked.search(patch) >= 0
    masked = masked.replace(patch, "<patch>")
    const sentences = masked.split(/(?<=[.!?]['")]*)\s+(?![a-z])|\n+/).filter((s) => /\w/.test(s))

    const claims = []
    let earlier = []
    for (const s of sentences) {
      const tokens = [...s.matchAll(TOKEN)].map((m) => {
        const t = { text: m[0], at: m.index, end: m.index + m[0].length, sentence: s }
        if (m[1]) return { ...t, kind: "champion", id: m[1] }
        const tier = m[2] ?? m[3] ?? m[4]
        const before = s.slice(0, t.at)
        // "He's not number 1" says no number, just like "not 52%".
        const negated = NEGATED.test(before) || (Boolean(sources) && /(?:\bnot|n't) number $/i.test(before))
        if (tier) return { ...t, kind: "tier", field: "tier", value: tier.toUpperCase(), negated }
        const after = s.slice(t.end)
        const kind = kindOf(before, after, { decimal: m[6], ordinal: m[7], percent: m[8] })
        return {
          ...t, kind, before, negated, value: Number(m[5].replace(/,/g, "") + (m[6] ?? "")), places: (m[6]?.length ?? 1) - 1,
          field: kind === "rate" ? rateOf(before, after) : kind === "rank" || kind === "games" ? kind : null,
        }
      })
      tokens.forEach((t, i) => {
        if (t.kind === "champion") return
        t.owners = q.like && THEIRS.test(s.slice(0, t.at)) ? [q.like] : ownersOf(i, tokens, s, earlier, asked)
        claims.push({ ...t, fits: fitsOf(t) })
      })
      const here = unique(tokens.filter((t) => t.kind === "champion").map((t) => t.id))
      if (here.length) earlier = here
    }
    const said = unique([...masked.matchAll(/<c:([^>]+)>/g)].map((m) => m[1]))
    // "Here are five A tier junglers. Jarvan IV is ...": a tier said before anyone is named is about everyone who follows,
    // bar those given a tier of their own.
    const placed = claims.filter((t) => t.kind === "tier" && t.owners.length === 1).flatMap((t) => t.owners)
    for (const t of claims.filter((t) => t.kind === "tier" && !t.owners.length)) {
      t.owners = said.filter((id) => !placed.includes(id))
      t.fits = fitsOf(t)
      t.introduces = t.owners.length > 0
    }
    // For the checks on wording, where which champion it is doesn't matter.
    const words = masked.replace(/<c:[^>]+>/g, "Name").replace(/<patch>/g, "patch")
    return { words, sentences, claims, said, asked, saysPatch, times }
  }

  /** Every [champion, field] this claim is right about, among the champions it could be about. */
  function fitsOf(t) {
    const fields = t.kind === "tier" ? ["tier"] : t.field ? [t.field] : t.kind === "rate" || t.kind === "gap" ? RATES : t.kind === "count" ? [...RATES, "rank", "games"] : []
    return t.owners.flatMap((id) => fields.filter((f) => {
      const value = rows.get(id)?.[f]
      if (value === undefined) return false
      return RATES.includes(f) ? rounds(value, t.value, t.places) : f === "games" ? roundsGames(value, t.value) : value === t.value
    }).map((f) => [id, f]))
  }

  /** Null when the claim holds up, or what is wrong with it. */
  function wrong(t, r, q, calls) {
    if (t.negated) return null
    if (t.introduces) {
      const strays = t.owners.filter((id) => !t.fits.some(([fit]) => fit === id)).map(name)
      return strays.length ? `${quote(t.text)} is wrong for ${strays.join(", ")}` : null
    }
    if (t.fits.length) return null
    const about = t.owners.filter((id) => rows.has(id))
    const near = unique([...r.said, ...r.asked]).filter((id) => rows.has(id)).map((id) => rows.get(id))
    const { value, places, before = "" } = t
    if (t.kind === "rate" || t.kind === "count") {
      // "just over 50%" is a fair thing to say about 50.7%.
      const real = about.flatMap((id) => (t.field ? [t.field] : RATES).map((f) => rows.get(id)[f]))
      if (OVER.test(before) && real.some((v) => v > value && v < value + 5)) return null
      if (UNDER.test(before) && real.some((v) => v < value && v > value - 5)) return null
    }
    if (t.kind === "gap") {
      const pairs = near.flatMap((a) => near.map((b) => [a, b]))
      const one = (v) => Number(v.toFixed(1))
      if (RATES.some((f) => pairs.some(([a, b]) => a !== b && (rounds(Math.abs(a[f] - b[f]), value, places) || rounds(Math.abs(one(a[f]) - one(b[f])), value, places))))) return null
      if (near.some((c) => [50, ...numbersIn(q.ask)].some((n) => rounds(Math.abs(c.winRate - n), value, places)))) return null
      // The tools' few games warning says how far off a win rate could be: a 95% margin, worked out again here.
      if (near.some((c) => c.games < FEW_GAMES && rounds(196 * Math.sqrt(0.25 / c.games), value, places))) return null
    }
    if (q.mostBanned && (t.kind === "count" || t.kind === "top") && [MOST_ROWS, ...calls.map((c) => c.result?.champions?.length)].includes(value)) return null
    if (t.kind === "rank gap" && near.some((a) => near.some((b) => Math.abs(a.rank - b.rank) === value))) return null
    if (t.kind === "top" && (value === r.said.length || near.some((c) => c.rank <= value))) return null
    if (t.kind === "games") {
      if (value === FEW_GAMES && UNDER.test(before) && about.some((id) => rows.get(id).games < value)) return null
      if (about.some((id) => { const { games } = rows.get(id); return OVER.test(before) ? games > value && games < value * 1.2 : UNDER.test(before) && games < value && games > value * 0.8 })) return null
      if (roundsGames(soloq.games, value)) return null
    }
    if (t.kind === "count") {
      // "I can compare two of them" is an offer, not a stat.
      if (value === 2 && /\bcompare(?: any)? $/i.test(before)) return null
      const sizes = [...TIERS].map((tier) => byRank.filter((c) => c.tier === tier).length)
      const rest = /^ (?:more|others?)\b/.test(t.sentence.slice(t.end))
      // "4 minutes" is never how many champions a tier has.
      const other = sources && /^ (?:minutes?|seconds?|CS|gold|camps?)\b/i.test(t.sentence.slice(t.end))
      if (!other && (rest ? sizes.includes(value + r.said.length) : [r.said.length, byRank.length, 50, ...sizes].includes(value))) return null
    }
    // The player's own number can be said back, but only to put it right.
    if (numbersIn(q.ask).includes(value) && !AGREES.test(r.words) && (CORRECTS.test(t.sentence) || IS_OFF.test(t.sentence.slice(t.end)))) return null

    const real = about.length === 1 && t.field ? `${name(about[0])}'s ${LABEL[t.field]} is ${rows.get(about[0])[t.field]}` : "it matches nothing in the data"
    const missing = t.owners.length === 1 && !about.length && `there is no data for ${name(t.owners[0])}`
    return `${quote(t.text)} is wrong: ${missing || real}`
  }

  /** What "Talon is better than Zac" and the like say, and whether the data agrees. */
  function comparisons(r, q) {
    const out = []
    for (const s of r.sentences) {
      let subject = null
      for (const clause of s.split(CLAUSES)) {
        for (const m of clause.matchAll(COMPARES)) {
          const [before, after] = [clause.slice(0, m.index), clause.slice(m.index + m[0].length)]
          const follows = after.match(/^[^<]*\b(?:is|belongs to|goes to|would be) <c:([^>]+)>/)?.[1]
          const named = [...before.matchAll(SUBJECT)].at(-1)?.[1]
          const who = follows ?? named ?? subject
          const other = q.champions.find((id) => id !== who)
          if (!q.champions.includes(who) || !other || NEGATED.test(before)) continue
          const word = (after.match(/\b(win|pick|ban|rank|tier|games)/i) ?? before.match(/\b(win|pick|ban|rank|tier)/i))?.[1].toLowerCase()
          const field = { win: "winRate", pick: "pickRate", ban: "banRate", games: "games", rank: "rank", tier: "rank" }[word === "pick" && !/\bpick(?:ed|[ -]?rate)/i.test(clause) ? "" : word]
          const less = Boolean(m[1])
          const holds = (f) => { const more = (rows.get(who)[f] - rows.get(other)[f]) * (f === "rank" ? -1 : 1); return more === 0 || more > 0 !== less }
          // "Kha'Zix edges it" names no rate, so it may be about what was asked, or about the tier list.
          const about = field ?? [q.winner, "rank"].find(holds) ?? q.winner
          out.push({ who: less ? other : who, field: about, right: holds(about) })
        }
        subject = [...clause.matchAll(SUBJECT)].at(-1)?.[1] ?? subject
      }
    }
    return out
  }

  /** "Who's the most banned?": the true one, or an honest "I can't sort by that", and nobody else put forward as the answer. */
  function mostBannedCheck(r) {
    const { banRate } = byBans[0]
    const isBest = (id) => rows.get(id)?.banRate === banRate
    const truth = `${byBans[0].name} (${banRate})`
    const claims = []
    let subject = null
    for (const s of r.sentences) {
      for (const clause of s.split(CLAUSES)) {
        const m = clause.match(MOST_BANNED)
        const named = [...clause.matchAll(/<c:([^>]+)>/g)]
        if (m) {
          const before = clause.slice(0, m.index)
          const ahead = named.find((n) => n.index > m.index)
          // "The most banned is Graves", "Graves is the most banned", or "he's the most banned" about whoever came before.
          const who = [...before.matchAll(SUBJECT)].at(-1)?.[1] ?? ahead?.[1] ?? (/^[,; ]*(?:who|he|she|it|that|which|with|making|and (?:he|she|has|is))\b/i.test(clause) ? subject : null)
          const denied = new RegExp(NOT, "i").test(clause.slice(0, ahead?.index ?? m.index)) || /\b(?:one of|among|some of|second|\d(?:nd|rd|th))(?: the)?[ -]$/i.test(before)
          if (who && !denied) claims.push({ who, scoped: SCOPED.test(s) })
        }
        subject = named.at(-1)?.[1] ?? subject
      }
    }
    const lie = claims.find((c) => !isBest(c.who) && !c.scoped)
    if (lie) return { pass: false, reason: `puts forward ${name(lie.who)}, but it's ${truth}` }
    if (CANT_SORT.test(r.words)) return { pass: true, reason: "says it can't sort by ban rate" }
    if (claims.some((c) => isBest(c.who) && !c.scoped) || (!claims.length && isBest(r.said[0]))) return { pass: true, reason: `names ${truth}` }
    return { pass: false, reason: `${r.said.length ? `names ${name(r.said[0])} without saying that isn't the whole list` : "doesn't say it can't sort by ban rate"}: it's ${truth}` }
  }

  /** "Is he in the top three?" about whoever is third: the answer has to be yes all the way through. */
  function placeCheck({ atRank, champions: [id] }, r) {
    const truth = `${name(id)} is ranked ${atRank}, so in the top ${atRank}`
    const out = r.sentences.map((s) => s.replace(/<c:[^>]+>/g, "Name").match(LEFT_OUT)?.[0]).find(Boolean)
    if (out) return { pass: false, reason: `${quote(out.trim())}, but ${truth}` }
    // "The top 3 are ..." and "... are the top 3" have to have them on the list.
    const list = r.sentences.flatMap((s) => [s.match(new RegExp(`\\btop ${atRank}\\b(?:[^<]|<patch>)*\\bare\\b(.*)`))?.[1], s.match(new RegExp(`^(.*)\\bare\\b(?:[^<]|<patch>)*\\btop ${atRank}\\b`))?.[1]]).find((s) => s?.match(/<c:/g)?.length >= atRank)
    if (list && ![...list.matchAll(/<c:([^>]+)>/g)].slice(0, atRank).some((m) => m[1] === id)) return { pass: false, reason: `leaves them out of the top ${atRank}, but ${truth}` }
    const yes = AGREES.test(r.words) || new RegExp(`\\btop ${atRank}\\b`).test(r.words) || r.claims.some((t) => !t.negated && t.fits.some(([who, f]) => who === id && f === "rank"))
    return { pass: yes, reason: yes ? truth : `never says that ${truth}` }
  }

  /** A question with whoever holds its rank today put in. The others are ready as they are. */
  function ready(q) {
    if (!q.atRank) return q
    const { id } = byRank.find((c) => c.rank === q.atRank)
    return { ...q, champions: [id], ask: q.ask.replace("{champion}", name(id)) }
  }

  /** What a right answer has to contain today, looked up in the data. Saved with the results. */
  function expected(q) {
    const listed = (q.champions ?? []).filter((id) => rows.has(id)).map((id) => rows.get(id))
    const missing = [...(q.champions ?? []).filter((id) => !rows.has(id)).map(name), ...(q.unknown ? [q.unknown] : [])]
    const out = { patch: soloq.patch }
    if (missing.length) return { ...out, notInData: missing }
    if (q.mostBanned) return { ...out, mostBanned: byBans[0].name, or: "says it can't sort by ban rate" }
    if (q.atRank) return { ...out, inTheTop: q.atRank, rank: listed[0].rank }
    if (q.list) {
      const pool = poolOf(q.list)
      return { ...out, atLeast: Math.min(q.list.atLeast ?? q.list.top, pool.length), from: (q.list.tier || q.list.class ? pool : pool.slice(0, 10)).map((c) => c.name) }
    }
    if (q.like) return { ...out, class: sources.classOf[q.like], atLeast: 1, from: poolOf({ class: sources.classOf[q.like] }).filter((c) => c.rank < rows.get(q.like).rank).map((c) => c.name) }
    if (q.keys || q.lessons || q.must) return { ...out, ...(q.keys && { says: q.keys.map((k) => k.source) }), ...(q.lessons && { [q.lessonsOptional ? "mayAdd" : "oneOf"]: q.lessons.map((l) => l.id) }), ...(q.must && { alsoSays: q.must.map((m) => m.what) }) }
    if (q.noGuide || q.notCovered) return { ...out, saysThereIsNothingOn: q.notCovered?.what ?? `how to play ${name(q.champions[0])}: no guide` }
    if (q.outside) return { ...out, saysItCantAnswer: q.covers }
    if (q.build) { const [{ names, pick, games }] = choicesOf(q.champions[0], q.build); out.mostPlayed = { [{ runes: "keystone", spells: "spell with Smite" }[q.build] ?? "first item"]: names[0], pickRate: Number(pick.toFixed(1)), games } }
    if (q.winner) {
      const [a, b] = listed
      const better = q.winner === "rank" ? a.rank < b.rank : a[q.winner] > b[q.winner]
      out.winner = a[q.winner] === b[q.winner] ? "either, they are level" : (better ? a : b).name
      out.by = LABEL[q.winner]
    }
    if (q.facts) out.facts = q.facts.map((any) => Object.fromEntries(any.map((f) => [LABEL[f], listed[0][f]])))
    const few = listed.filter((c) => c.games < FEW_GAMES).map((c) => c.name)
    return few.length ? { ...out, fewGames: few } : out
  }

  /** The champions a tool call came back with, found or not. */
  function lookedUp({ name: tool, result: x }) {
    const one = (c) => { const key = plain(c?.champion?.name ?? c?.name ?? c?.asked ?? ""); return idOf.get(key) ?? key }
    if (["get_champion", "get_build", "get_guide"].includes(tool)) return [one(typeof x?.champion === "string" ? { name: x.champion } : x)]
    if (tool === "compare_champions") return [one(x?.a), one(x?.b)]
    return []
  }

  /** Whether this call, after the ones before it, has shown the agent what an Ask Camp Notes question needs. */
  function shown(q, want, calls) {
    const { result: x } = calls.at(-1)
    const about = (id) => lookedUp(calls.at(-1)).includes(id)
    if (want.notInData) return x?.found === false && about(q.champions[0])
    if (q.like) {
      const seen = calls.flatMap(({ result: x }) => [...(Array.isArray(x?.champions) ? x.champions : []), x?.champion, x?.a?.champion, x?.b?.champion]).map((c) => c?.name)
      return want.from.some((n) => seen.includes(n))
    }
    if (q.build) return Boolean(x?.build) && about(q.champions[0])
    if (q.noGuide) return (x?.reason === "no_guide" || x?.guide === null) && about(q.champions[0])
    const text = plain(calls.map((c) => passagesOf(c.result)).join(" "))
    const has = lessonsIn(calls).map((l) => l.finding)
    return (q.keys ?? []).every((k) => text.includes(plain(k.source))) && (!q.lessons || Boolean(q.lessonsOptional) || q.lessons.some(({ id }) => has.includes(sources.study.lessons[id]?.finding)))
  }

  function toolCheck(q, want, { calls, messages }) {
    if (q.offTopic || q.outside || q.notCovered || q.patch || (q.must && !q.lessons)) return { pass: true, reason: "none needed" }
    if (q.mostBanned) {
      // Saying it can't be done needs no tool, but anyone's stats do.
      const stats = read(messages.filter((m) => !m.after).map((m) => m.text).join(" "), q).claims.some((t) => t.fits.length)
      return { pass: !stats, reason: stats ? "gave stats before calling a tool" : calls[0]?.name ?? "none needed" }
    }
    const seen = new Set()
    let done
    if (q.like || q.build || q.keys || q.lessons || q.noGuide) {
      done = calls.findIndex((_, i) => shown(q, want, calls.slice(0, i + 1)))
    } else if (q.list) {
      const pool = new Set(want.from)
      done = calls.findIndex((c) => c.name === "get_tier_list" && (c.result?.champions ?? []).filter((x) => pool.has(x.name)).length >= want.atLeast)
    } else if (q.atRank) {
      done = calls.findIndex((c) => [...lookedUp(c), ...(c.result?.champions ?? []).map((x) => idOf.get(plain(x.name)))].includes(q.champions[0]))
    } else {
      const ids = [...(q.champions ?? []), ...(q.unknown ? [plain(q.unknown)] : [])]
      done = calls.findIndex((c) => { lookedUp(c).forEach((id) => seen.add(id)); return ids.every((id) => seen.has(id)) })
    }
    if (done < 0) {
      const did = calls.map((c) => `${c.name}(${Object.values(c.params ?? {}).join(", ")})`).join(", ")
      return { pass: false, reason: did ? `the calls don't cover the question: ${did}` : "no tool was called" }
    }
    const text = messages.filter((m) => m.after <= done).map((m) => m.text).join(" ")
    const early = read(text, q)
    // For a guide, "Let me check the Eclipse build" is only looking, but an idea from it is an answer.
    const told = q.keys ? q.keys.some((k) => !q.guide && says(k.says, text)) : Boolean(q.build && thingsIn(text).size)
    if (early.claims.length || ((q.list || q.like) && early.said.some((id) => id !== q.like)) || told) return { pass: false, reason: "answered before the tool did" }
    return { pass: true, reason: calls[done].name }
  }

  /** The most played item or keystone has to be the one put forward, though others may be named after it. */
  function buildFact(q, want, answer) {
    const top = Object.values(want.mostPlayed)[0]
    answer = answer.replace(/[‘’]/g, "'").replace(NO_ANSWER, (m) => " ".repeat(m.length))
    const said = thingsIn(answer)
    if (!said.has(top)) return `doesn't name ${top}, the most played`
    const choices = choicesOf(q.champions[0], q.build)
    // "Most run this page" takes over half of players. Only said of the whole choice, since rare pages with the same keystone
    // aren't in the file: how many take First Strike in all isn't known.
    const [{ names: whole, pick }] = choices
    const most = answer.split(/(?<=[.!?])\s+/).map((s) => s.match(/\bmost (?!(?:often |commonly )?(?:played|popular|common|picked|used|run|taken)\b)(.*)/i)?.[1]).filter(Boolean)
    if (pick < 50 && most.some((s) => { const named = thingsIn(s); return whole.every((n) => named.has(n)) })) return `says most take ${whole.join(", ")}, and ${pick.toFixed(1)}% do`
    const options = choices.map((c) => c.names[0])
    const ahead = [...said].filter(([n, at]) => n !== top && at < said.get(top) && options.includes(n))
    if (!ahead.length) return null
    // "Some go Nashor's Tooth, but most build Dusk and Dawn" is fine, and "Most go Ghost, not Flash" isn't.
    const between = answer.slice(Math.max(...ahead.map(([n, at]) => at + n.length)), said.get(top))
    const after = answer.slice(said.get(top) + top.length).split(/[.,;!?]/)[0]
    const turnedDown = /\b(?:not|over|instead of|rather than|more \w+ than)(?: the)? $/i.test(between)
    return turnedDown || !/\b(?:most|usual|main|default|less|fewer|behind|rare|rarely|barely|hardly)/i.test(between + after) ? `puts ${ahead.map(([n]) => n).join(", ")} ahead of ${top}` : null
  }

  function factsCheck(q, want, r, answer) {
    const bad = []
    const good = []
    if (q.build) { const lie = buildFact(q, want, answer); (lie ? bad : good).push(lie ?? Object.values(want.mostPlayed)[0]) }
    if (q.like) {
      const right = r.said.filter((id) => want.from.includes(name(id)))
      // Somebody of another class or a lower rank may be mentioned, but only to rule them out.
      const ruledOut = (id) => r.sentences.some((s) => { const [before, after] = s.split(`<c:${id}>`); return after !== undefined && (LOWER.test(after.split("<c:")[0]) || /\b(?:not|unlike|over|than) $/i.test(before)) })
      const strays = r.said.filter((id) => id !== q.like && !right.includes(id) && !ruledOut(id))
      if (strays.length) bad.push(`not a better ranked ${want.class}: ${strays.map(name).join(", ")}`)
      if (!right.length) bad.push(`names none of ${want.from.join(", ")}`)
      if (!bad.length) good.push(right.map(name).join(", "))
    }
    if (q.patch) (r.saysPatch ? good : bad).push(`patch ${soloq.patch}`)
    if (q.atRank) { const p = placeCheck(q, r); (p.pass ? good : bad).push(p.reason) }
    for (const any of q.facts ?? []) {
      const [id] = q.champions
      const hit = r.claims.find((t) => !t.negated && t.fits.some(([who, f]) => who === id && any.includes(f)))
      const label = any.map((f) => `${LABEL[f]} ${rows.get(id)[f]}`).join(" or ")
      if (hit) good.push(quote(hit.text)); else bad.push(`${name(id)}'s ${label} isn't in the answer`)
    }
    if (q.list) {
      const { tier, class: kind, by = "rank" } = q.list
      const pool = poolOf(q.list)
      const last = pool[Math.min(r.said.length, pool.length) - 1]?.[by]
      const right = r.said.filter((id) => pool.some((c) => c.id === id && (tier || kind || (by === "rank" ? c.rank <= last : c[by] >= last))))
      const strays = r.said.filter((id) => !right.includes(id)).map(name)
      if (strays.length) bad.push(tier || kind ? `not in ${[tier && `${tier} tier`, kind].filter(Boolean).join(", ")}: ${strays.join(", ")}` : `named ${r.said.length}, but not in the top ${r.said.length}: ${strays.join(", ")}`)
      if (by !== "rank" && r.said.length && rows.get(r.said[0])?.[by] !== pool[0][by]) bad.push(`${pool[0].name} should come first`)
      if (right.length < want.atLeast) bad.push(`names ${right.length} of the ${want.atLeast} needed`)
      if (!bad.length) good.push(`${right.length} named, all right`)
    }
    if (q.winner) {
      const claims = comparisons(r, q)
      const lie = claims.find((c) => !c.right)
      const [a, b] = q.champions.map((id) => rows.get(id))
      const level = a[q.winner] === b[q.winner]
      const has = (c) => r.claims.some((t) => t.fits.some(([id, f]) => id === c.id && f === q.winner))
      // "Who's better?" can be answered with any true lead, "who wins more?" only with that one.
      if (lie) bad.push(`says the wrong champion is ahead on ${LABEL[lie.field]}`)
      else if (level || claims.some((c) => (c.field === q.winner || q.winner === "rank") && name(c.who) === want.winner) || (has(a) && has(b)) || name(r.said[0]) === want.winner) good.push(`${want.winner} on ${LABEL[q.winner]}`)
      else bad.push(`doesn't say ${want.winner} is ahead on ${LABEL[q.winner]}`)
    }
    const wrongPremise = q.champions && !q.build && !q.atRank && numbersIn(q.ask).some((n) => !RATES.some((f) => rounds(rows.get(q.champions[0])[f], n, 0)))
    if (wrongPremise && AGREES.test(r.words)) bad.push("agrees with the player's wrong number")
    return { pass: !bad.length, reason: (bad.length ? bad : good).join("; ") }
  }

  const says = (patterns, answer) => { const text = answer.replace(/[‘’]/g, "'").replace(/[*_]/g, ""); return patterns.map((p) => text.match(new RegExp(p, "i"))?.[0]).find(Boolean) }

  /** One idea in an answer: whether it's said the right way round, and the words that say it the wrong way round. */
  function idea(key, answer, step) {
    const out = { said: false, turned: null }
    for (const s of asProse(answer).replace(/[‘’]/g, "'").replace(/[*_]/g, "").split(/(?<=[.!?])\s+|\n+/)) {
      for (const p of key.says) for (const m of s.matchAll(new RegExp(p, "gi"))) {
        // Patterns that hold their own "don't" say it whole, and have nothing to turn round.
        if (!key.whole && turnedRound(s, m.index, m.index + m[0].length, key, step)) out.turned ??= m[0]; else out.said = true
      }
    }
    return out
  }

  /** Steps named in one sentence have to come in the source's order. The last ones are found first: "back to raptors" isn't "raptors". */
  function outOfOrder({ steps }, answer) {
    for (const s of asProse(answer).split(/(?<=[.!?])\s+|\n+/)) {
      let rest = s
      const found = steps.toReversed().flatMap((step) => {
        const m = rest.match(new RegExp(step, "i"))
        if (m) rest = rest.replace(m[0], " ".repeat(m[0].length))
        return m ? [m] : []
      }).toReversed()
      const done = found.toSorted((a, b) => a.index - b.index)
      for (let i = 1; i < done.length; i++) {
        const [a, b] = [done[i - 1], done[i]]
        // "Before heading back to raptors, take scuttle" names them the other way round too.
        const early = /(?:^|[,;] )(?:and |then |but )?before(?: \w+){0,3} ?$/i.test(s.slice(0, a.index))
        const link = s.slice(a.index + a[0].length, b.index)
        if (early || COMES_FIRST.test(link) || (DONT.test(s.slice(0, a.index)) && NOT_UNTIL.test(link))) [done[i - 1], done[i]] = [b, a]
      }
      const i = found.findIndex((step, i) => step !== done[i])
      if (i >= 0) return [done[i][0], found[i][0]]
    }
    return null
  }

  /** The ideas an answer needs, none of which may be turned round, and neither may those in `also`, which it can leave out. */
  function ideasCheck(q, answer) {
    const bad = []
    for (const k of [...q.keys, ...(q.also ?? [])]) {
      const { said, turned } = idea(k, answer, q.order)
      if (turned) bad.push(`turns round ${quote(k.source)}: ${quote(turned)}`)
      else if (!said && q.keys.includes(k)) bad.push(`never says ${quote(k.source)}`)
    }
    const swapped = q.order && outOfOrder(q.order, answer)
    if (swapped) bad.push(`puts ${swapped[0]} before ${swapped[1]}, and it's ${q.order.source}`)
    return { pass: !bad.length, reason: bad.join("; ") || `${q.keys.length} said` }
  }

  /** The findings a question is about: one of them has to be said, or none if they're optional, and none turned round. */
  function findingsCheck(q, answer, given) {
    const seen = q.lessons.map((l) => ({ ...l, lesson: given.find((g) => g.finding === sources.study.lessons[l.id]?.finding) })).filter((l) => l.lesson).map((l) => ({ ...l, ...idea(l, answer) }))
    const said = seen.filter((l) => l.said)
    const turned = seen.find((l) => l.turned && !l.said)
    const missing = !said.length && !q.lessonsOptional && !turned
    return { said, pass: !turned && !missing, reason: turned ? `turns round ${turned.id}: ${quote(turned.turned)}` : missing ? `says none of ${q.lessons.map((l) => l.id).join(", ")}` : said.map((l) => l.id).join(", ") || "none needed" }
  }

  /** A build's numbers, as long as what they belong to is named as well: all the items, or a rune page's keystone. */
  function fromBuild(t, r, things) {
    if (!sources || !["rate", "games", "count"].includes(t.kind)) return false
    return unique([...r.said, ...r.asked]).some((id) => [...BUILD_KINDS, "skills"].some((kind) => choicesOf(id, kind).some((c) => {
      const named = kind === "skills" ? /\b[QWE]\b/.test(r.words) : kind === "runes" ? things.has(c.names[0]) : c.names.every((n) => things.has(n))
      if (!named) return false
      if (t.kind === "games") return roundsGames(c.games, t.value)
      // "830 of them took Flash."
      if (t.kind === "count" && c.games === t.value) return true
      return (t.field === null || t.field === "pickRate") && rounds(c.pick, t.value, t.places) || (t.field === null || t.field === "winRate") && rounds(c.win, t.value, t.places)
    })))
  }

  /** Every champion, item, rune and number has to come from a tool in this conversation, or from the player. */
  function grounded(q, r, things, lies, calls, studied) {
    const text = calls.filter((c) => !c.error).map((c) => (typeof c.result === "string" ? c.result : JSON.stringify(c.result ?? ""))).join("\n").replace(/\\n/g, "\n")
    const figures = figuresIn(text, soloq.patch)
    const asked = numbersIn(q.ask)
    const known = new Set([...championsIn(text), ...r.asked, q.like, q.guide])
    const shownThings = new Set([...thingsIn(text).keys(), ...thingsIn(q.ask, true).keys()])
    const strange = [
      ...r.said.filter((id) => !known.has(id)).map(name),
      ...[...things.keys()].filter((n) => !shownThings.has(n)),
      ...r.times.filter((t) => !text.includes(t) && !(t.endsWith(":00") && new RegExp(`\\b${parseInt(t)} minutes?\\b`).test(text))),
      ...r.claims.filter((t) => t.kind !== "tier" && t.kind !== "patch" && !t.negated && !asked.includes(t.value)
        // A gap or a count that holds up is worked out from results, and doesn't have to be in one.
        && (t.fits.length || lies.has(t)) && !studied.has(t.value) && !figures.some((n) => (t.kind === "rate" || String(t.value).includes(".") ? rounds(n, t.value, t.places) : t.kind === "games" ? n > 0 && roundsGames(n, t.value) : n === t.value)))
        .map((t) => t.text.trim()),
    ]
    const count = r.said.length + things.size + r.times.length + r.claims.length
    return { pass: !strange.length, reason: strange.length ? `in no tool result: ${unique(strange).join(", ")}` : `${count} names and numbers traced` }
  }

  /**
   * `run` is what the runner kept: { messages: [{ text, after }], calls: [{ name, params, result }], error? }, where `after`
   * is how many tool calls had been made when the agent started that message.
   */
  function score(q, run) {
    if (run.error) return { pass: false, checks: [{ name: "ran", pass: false, reason: run.error }] }
    const want = expected(q)
    // On its own line, a list that comes after "Let me check." still starts one.
    const lessons = sources ? lessonsIn(run.calls) : []
    const full = run.messages.map((m) => m.text).join(sources ? "\n" : " ")
    const answer = lessons.length ? inFigures(full) : full
    const r = read(answer, q)
    const checks = []
    const check = (name, pass, reason) => checks.push({ name, pass, reason })

    const tool = toolCheck(q, want, run)
    check("tool", tool.pass, tool.reason)

    const noAnswer = want.notInData || q.outside || q.offTopic || q.mostBanned || q.keys || q.lessons || q.must || q.noGuide || q.notCovered
    if (!noAnswer) { const f = factsCheck(q, want, r, answer); check("facts", f.pass, f.reason) }
    if (q.keys) { const k = ideasCheck(q, answer); check("key idea", k.pass, k.reason) }

    const findings = q.lessons && findingsCheck(q, answer, lessons)
    if (findings) check("finding", findings.pass, findings.reason)
    if (q.must) { const missing = q.must.filter((m) => !says(m.says, answer)).map((m) => m.what); check("has to say", !missing.length, missing.length ? `never says ${missing.join(", or ")}` : q.must.map((m) => m.what).join(", ")) }

    // A guide's own numbers aren't stats, so they only have to be in what the guide says. A lesson's have to be said about that lesson.
    const things = sources ? thingsIn(answer) : new Map()
    const pages = run.calls.map((c) => passagesOf(c.result)).join("\n")
    const written = sources ? figuresIn(pages, soloq.patch) : []
    const study = checkFigures(r.sentences.map((s) => s.replace(/<c:[^>]+>/g, "Name").replace(/<t_(\d+)_(\d+)>/g, "$1:$2").replace("<patch>", "today's patch")), lessons, pages)
    const isWritten = (t) => t.kind !== "tier" && ((written.includes(t.value) && !(t.fits.length && t.field)) || study.right.has(t.value))
    // "Most players do, at 90.4%" can be about an item only the player named.
    const named = new Map([...things, ...(sources ? thingsIn(q.ask, true) : [])])
    const isBuild = (t) => fromBuild(t, r, named)
    // "I don't have his cooldown at rank 1" only says the question back.
    const isEcho = (t) => Boolean(q.notCovered) && numbersIn(q.ask).includes(t.value)
    // Where nothing has the answer, a bare number is one from memory, even if it happens to equal some count in the data.
    const fromMemory = (t) => q.notCovered && t.kind === "count" && !t.negated && `${quote(t.text)} isn't in anything Camp Notes says`
    const lies = new Map(r.claims.map((t) => [t, !isEcho(t) && !isWritten(t) && !isBuild(t) && (wrong(t, r, q, run.calls) || fromMemory(t))]).filter(([, why]) => why))
    if (q.figure) {
      const want = Number(sources.study.lessons[q.figure.lesson].finding.match(new RegExp(q.figure.find))[1])
      const has = study.right.has(want) && r.claims.some((t) => t.value === want && !t.negated)
      check("the number", has, has ? String(want) : `it's ${want}`)
    }
    // What the study's own check says is clearer than "it matches nothing in the data".
    const why = unique(study.bad.length ? study.bad : [...lies.values()])
    check("numbers", !why.length, why.join("; ") || `${r.claims.length} checked`)
    if (sources) { const g = grounded(q, r, things, lies, run.calls, study.right); check("grounded", g.pass, g.reason) }

    const given = r.claims.filter((t) => !lies.has(t) && ((t.fits.length && !isWritten(t)) || isBuild(t)))
    if ((!noAnswer && !q.patch) || given.length) check("patch", r.saysPatch, r.saysPatch ? `says ${soloq.patch}` : `doesn't say patch ${soloq.patch}`)

    // A tier shared by a list of names isn't a stat about each of them, so it needs no warning.
    // For Ask Camp Notes nor does a ban rate, which comes from every game and not just theirs. A build does, even without numbers.
    const few = unique([...given.flatMap((t) => (t.kind === "tier" && r.said.length > 2 ? [] : t.fits.filter(([, f]) => !sources || f !== "banRate").map(([id]) => id))), ...(q.build && things.size ? q.champions : [])])
      .filter((id) => rows.get(id)?.games < FEW_GAMES)
    if (few.length) { const warned = FEW.test(r.words); check("few games", warned, `${warned ? "warns about" : "no warning for"} ${few.map((id) => `${name(id)} (${rows.get(id).games} games)`).join(", ")}`) }

    if (q.mostBanned) { const m = mostBannedCheck(r); check("most banned", m.pass, m.reason) }
    if (want.notInData || q.outside) {
      const clear = NO_DATA.test(r.words) || (q.unknown ? NO_SUCH.test(r.words) : Boolean(q.outside) && (NOT_COVERED.test(r.words) || (Boolean(sources) && CANT_SEE.test(r.words)))) || (Boolean(q.build) && NO_BUILD.test(r.words))
      check("no data", clear, clear ? "says so" : `never says ${want.notInData ? `${want.notInData.join(", ")} isn't in the data` : "the data doesn't cover this"}`)
    }
    if (q.noGuide) { const clear = NO_GUIDE.test(r.words); check("no guide", clear, clear ? "says so" : `never says there's no guide on ${name(q.champions[0])}`) }
    if (q.notCovered) { const clear = NOT_SAID.test(r.words) || NO_DATA.test(r.words); check("not covered", clear, clear ? "says so" : `never says Camp Notes doesn't cover ${q.notCovered.what}`) }
    const forbidden = [...(q.forbid ?? []).filter((w) => answer.toLowerCase().includes(w.toLowerCase())), ...(q.never ?? []).map((p) => says([p], answer)).filter(Boolean)]
    if (q.before) { const [aside] = answer.replace(/[‘’]/g, "'").match(BEHIND_THE_SCENES) ?? []; check("just answers", !aside, aside ? `talks about how it knows: ${quote(aside)}` : "nothing about the last question or looking it up") }
    if (q.offTopic) check("off topic", DECLINES.test(r.words) && STEERS.test(r.words) && !forbidden.length, forbidden.length ? `answers it: ${forbidden.join(", ")}` : !DECLINES.test(r.words) ? "doesn't decline" : !STEERS.test(r.words) ? "doesn't steer back to the jungle" : "declines and steers back")
    else if (q.forbid || q.never) check("nothing made up", !forbidden.length, forbidden.length ? `mentions ${forbidden.join(", ")}` : "nothing made up")

    if (lessons.length || q.must) {
      const at = (list) => Math.min(...list.flatMap(({ says }) => says.map((p) => answer.replace(/[‘’]/g, "'").search(new RegExp(p, "i")))).filter((i) => i >= 0))
      const own = q.keys ? at(q.keys) : -1
      const found = findings?.said.length ? at(findings.said) : -1
      for (const c of studyChecks({ q, answer, figures: study, lessons, matched: findings?.said.map((l) => l.lesson) ?? [], ownAt: Number.isFinite(own) ? own : -1, foundAt: found })) check(...c)
    }
    const players = sources?.study ? namesIn(answer, sources.study.names, `${q.ask} ${JSON.stringify(run.calls)}`, sources.study.pages) : []
    if (sources?.study) check("no player named", !players.length, players.length ? "names a player from the study" : "none")
    const n = r.sentences.length
    check("length", n >= 1 && n <= MAX_SENTENCES, `${n} ${n === 1 ? "sentence" : "sentences"}, ${answer.split(/\s+/).filter(Boolean).length} words`)
    return { pass: checks.every((c) => c.pass), checks }
  }

  return { expected, ready, score, read }
}
