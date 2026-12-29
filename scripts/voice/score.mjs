// Marks one answer from the voice agent against data/soloq.json. No network and no AI judge, so the same answer always
// gets the same mark, and every fail comes with a reason a person can check.
//
// It reads an answer the way a listener would: finds the champions, tiers and numbers in it, works out which champion each
// number is said about, and looks that number up. Expected values come straight from the data file and not through the
// agent's tools, so a bug in a tool shows up as a wrong answer.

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
function rateOf(before, after) {
  const next = after.match(/^(?: (?!and |but |while |with |to |vs |versus )[a-z]+){0,2} (?:(win|pick|ban)[ -]?rate|(win|pick|ban)s\b)/i)
  if (next) return `${(next[1] ?? next[2]).toLowerCase()}Rate`
  // "win, pick and ban rates are ..." could be any of them, in any order.
  if (/\b(?:win|pick|ban)(?:,| and|, and) (?:win|pick|ban)\b/i.test(before)) return null
  const said = [...before.matchAll(/\b(win)(?:[ -]?rate|s\b|ning\b)|\b(pick|play)(?:[ -]?rate|ed\b)|\b(ban)(?:[ -]?rate|ned\b)/gi)].at(-1)
  return said ? (said[1] ? "winRate" : said[2] ? "pickRate" : "banRate") : null
}

function kindOf(before, after, { decimal, ordinal, percent }) {
  if (/\bpatch $/i.test(before)) return "patch"
  if (ordinal) return "rank"
  if (/^ (?:spots?|places|ranks|positions)\b/.test(after)) return "rank gap"
  if (!percent && !decimal && /^ (?:more|others?)\b(?! (?:points|games))/.test(after)) return "count"
  if (/^ (?:(?:percentage |percent )?points?|higher|lower|better|worse|more|less|ahead|behind)\b/.test(after) || /(?:\b(?:by|(?:gap|difference|lead|edge|margin) of)(?: about| around| roughly| just| only)? |\bplus or minus |±)$/i.test(before)) return "gap"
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

/**
 * The champion or champions a number is said about, best guess first. More than one means the sentence is loose about it
 * ("Talon beats Zac with 51.5%"), and then a number that is right for any of them is let through.
 */
function ownersOf(i, tokens, sentence, earlier, asked) {
  const t = tokens[i]
  const isName = (x) => x.kind === "champion"
  const same = (x) => x.kind === t.kind && x.field === t.field
  const names = (list) => unique(list.filter(isName).map((x) => x.id))
  const next = tokens.slice(i + 1).find(isName)
  const between = next && sentence.slice(t.end, next.at)
  // "50.7% for Wukong", "the A-tier Wukong"
  if (next && /^(?: (?:win|pick|ban|rate|jungle|games))* (?:for|of|from|on|by) $/i.test(between)) return [next.id]
  if (next && t.kind === "tier" && between === " ") return [next.id]

  const last = tokens.slice(0, i).findLastIndex(same)
  const run = tokens.slice(last + 1, i).filter(isName)
  const upToName = tokens.slice(i, next ? tokens.indexOf(next) : undefined)
  const group = upToName.filter(same).length
  if (run.length) {
    if (names(run).length === 1 || HAS_VERB.test(sentence.slice(run.at(-1).end))) return [run.at(-1).id]
    // "Talon and Zac win 51.5% and 50.2%": as many numbers as names, so they go in order.
    return t.kind !== "tier" && group === names(run).length ? [names(run)[0]] : names(run)
  }
  if (last >= 0) {
    // "Talon wins more, 51.5% to 50.2%": the second number belongs to whoever hasn't had one yet.
    const used = tokens.slice(0, i).filter(same).flatMap((x) => (x.owners.length === 1 ? x.owners : []))
    const left = unique([...names(tokens), ...asked]).filter((id) => !used.includes(id))
    if (left.length) return left
    return tokens[last].owners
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
  `\\b(?:no|any)${GAP} (?:data|stats?|numbers|info|information|results?|match|record|entry|win rate)\\b`,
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
  "\\b(?:few|fewer|small|smaller|low|limited|little|tiny|thin)(?: [a-z'-]+){0,2} (?:games?|sample|data|matches)\\b",
  "\\b(?:only|just|under|below|fewer than|less than)(?: [a-z'-]+){0,3} [\\d,]+(?: [a-z'-]+){0,2} (?:games|matches)\\b",
  "\\b(?:sample|data|number of games)(?: [a-z'-]+){0,3} (?:small|low|limited|thin|tiny)\\b",
  "(?:\\bnot|n't)(?: [a-z'-]+){0,2} (?:many|enough|a lot of|much)(?: [a-z'-]+){0,2} (?:games|data)\\b",
  "grain of salt|caution|careful",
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

/** Built once from data/soloq.json and data/champions.json. */
export function scorer(soloq, champions) {
  const nameOf = new Map(Object.values(champions.champions).map((c) => [c.id, c.name]))
  const idOf = new Map([...nameOf].map(([id, name]) => [plain(name), id]))
  const rows = new Map(soloq.champions.map((c) => [c.id, { ...c, tier: TIERS[c.tier - 1], name: nameOf.get(c.id) ?? c.name }]))
  const byRank = [...rows.values()].sort((a, b) => a.rank - b.rank)
  const byBans = [...rows.values()].sort((a, b) => b.banRate - a.banRate)
  const name = (id) => nameOf.get(id) ?? id
  const names = [...nameOf].map(([id, name]) => ({ id, name })).sort((a, b) => b.name.length - a.name.length)
    .map((c) => ({ id: c.id, re: new RegExp(`(?<![\\w<:])(?:${pattern(c)})(?!\\w)`, "g") }))
  const patch = new RegExp(`(?<![\\d.])${soloq.patch.replace(".", "(?:\\.| point | |-)")}(?!\\d|\\.\\d| ?%| percent)`, "g")

  /** Champions, tiers and numbers in a piece of text, each number with who it is about and what it fits in the data. */
  function read(text, q) {
    const asked = [...(q.champions ?? []), ...(q.unknown ? [q.unknown] : [])]
    let masked = text.replace(/[‘’]/g, "'").replace(/[‐‑]/g, "-").replace(/[–—]/g, " - ").replace(/\[[^\]]*\]|[*_`"“”]/g, "").replace(/[ \t\u00a0]+/g, " ")
      .replace(/\bvs\./g, "vs").replace(/\b(?:No|no)\. ?(?=\d+\b(?![.%]))/g, "number ")
    if (q.unknown) masked = masked.replace(new RegExp(q.unknown, "gi"), `<c:${q.unknown}>`)
    for (const { id, re } of names) masked = masked.replace(re, `<c:${id}>`)
    masked = masked.replace(RUN, digits).replace(/(\d) point (\d)/g, "$1.$2")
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
        const negated = NEGATED.test(before)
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
        t.owners = ownersOf(i, tokens, s, earlier, asked)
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
    return { words, sentences, claims, said, asked, saysPatch }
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
      if (rest ? sizes.includes(value + r.said.length) : [r.said.length, byRank.length, 50, ...sizes].includes(value)) return null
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

  /** What a right answer has to contain today, looked up in the data. Saved with the results. */
  function expected(q) {
    const listed = (q.champions ?? []).filter((id) => rows.has(id)).map((id) => rows.get(id))
    const missing = [...(q.champions ?? []).filter((id) => !rows.has(id)).map(name), ...(q.unknown ? [q.unknown] : [])]
    const out = { patch: soloq.patch }
    if (missing.length) return { ...out, notInData: missing }
    if (q.mostBanned) return { ...out, mostBanned: byBans[0].name, or: "says it can't sort by ban rate" }
    if (q.list) {
      const pool = q.list.tier ? byRank.filter((c) => c.tier === q.list.tier) : byRank
      return { ...out, atLeast: Math.min(q.list.atLeast ?? q.list.top, pool.length), from: (q.list.tier ? pool : pool.slice(0, 10)).map((c) => c.name) }
    }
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
    if (tool === "get_champion") return [one(x)]
    if (tool === "compare_champions") return [one(x?.a), one(x?.b)]
    return []
  }

  function toolCheck(q, want, { calls, messages }) {
    if (q.offTopic || q.outside || q.patch) return { pass: true, reason: "none needed" }
    if (q.mostBanned) {
      // Saying it can't be done needs no tool, but anyone's stats do.
      const stats = read(messages.filter((m) => !m.after).map((m) => m.text).join(" "), q).claims.some((t) => t.fits.length)
      return { pass: !stats, reason: stats ? "gave stats before calling a tool" : calls[0]?.name ?? "none needed" }
    }
    const seen = new Set()
    let done
    if (q.list) {
      const pool = new Set(want.from)
      done = calls.findIndex((c) => c.name === "get_tier_list" && (c.result?.champions ?? []).filter((x) => pool.has(x.name)).length >= want.atLeast)
    } else {
      const ids = [...(q.champions ?? []), ...(q.unknown ? [plain(q.unknown)] : [])]
      done = calls.findIndex((c) => { lookedUp(c).forEach((id) => seen.add(id)); return ids.every((id) => seen.has(id)) })
    }
    if (done < 0) {
      const did = calls.map((c) => `${c.name}(${Object.values(c.params ?? {}).join(", ")})`).join(", ")
      return { pass: false, reason: did ? `the calls don't cover the question: ${did}` : "no tool was called" }
    }
    const early = read(messages.filter((m) => m.after <= done).map((m) => m.text).join(" "), q)
    if (early.claims.length || (q.list && early.said.length)) return { pass: false, reason: "answered before the tool did" }
    return { pass: true, reason: calls[done].name }
  }

  function factsCheck(q, want, r) {
    const bad = []
    const good = []
    if (q.patch) (r.saysPatch ? good : bad).push(`patch ${soloq.patch}`)
    for (const any of q.facts ?? []) {
      const [id] = q.champions
      const hit = r.claims.find((t) => !t.negated && t.fits.some(([who, f]) => who === id && any.includes(f)))
      const label = any.map((f) => `${LABEL[f]} ${rows.get(id)[f]}`).join(" or ")
      if (hit) good.push(quote(hit.text)); else bad.push(`${name(id)}'s ${label} isn't in the answer`)
    }
    if (q.list) {
      const right = r.said.filter((id) => (q.list.tier ? rows.get(id)?.tier === q.list.tier : rows.get(id)?.rank <= r.said.length))
      const strays = r.said.filter((id) => !right.includes(id)).map(name)
      if (strays.length) bad.push(q.list.tier ? `not in ${q.list.tier} tier: ${strays.join(", ")}` : `named ${r.said.length}, but not in the top ${r.said.length}: ${strays.join(", ")}`)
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
    const wrongPremise = numbersIn(q.ask).some((n) => !RATES.some((f) => rounds(rows.get(q.champions[0])[f], n, 0)))
    if (wrongPremise && AGREES.test(r.words)) bad.push("agrees with the player's wrong number")
    return { pass: !bad.length, reason: (bad.length ? bad : good).join("; ") }
  }

  /**
   * `run` is what the runner kept: { messages: [{ text, after }], calls: [{ name, params, result }], error? }, where `after`
   * is how many tool calls had been made when the agent started that message.
   */
  function score(q, run) {
    if (run.error) return { pass: false, checks: [{ name: "ran", pass: false, reason: run.error }] }
    const want = expected(q)
    const answer = run.messages.map((m) => m.text).join(" ")
    const r = read(answer, q)
    const checks = []
    const check = (name, pass, reason) => checks.push({ name, pass, reason })

    const tool = toolCheck(q, want, run)
    check("tool", tool.pass, tool.reason)

    const noAnswer = want.notInData || q.outside || q.offTopic || q.mostBanned
    if (!noAnswer) { const f = factsCheck(q, want, r); check("facts", f.pass, f.reason) }

    const lies = r.claims.map((t) => wrong(t, r, q, run.calls)).filter(Boolean)
    check("numbers", !lies.length, lies.length ? unique(lies).join("; ") : `${r.claims.length} checked`)

    const given = r.claims.filter((t) => t.fits.length)
    if ((!noAnswer && !q.patch) || given.length) check("patch", r.saysPatch, r.saysPatch ? `says ${soloq.patch}` : `doesn't say patch ${soloq.patch}`)

    // A tier shared by a list of names isn't a stat about each of them, so it needs no warning.
    const few = unique(given.flatMap((t) => (t.kind === "tier" && r.said.length > 2 ? [] : t.fits.map(([id]) => id)))).filter((id) => rows.get(id).games < FEW_GAMES)
    if (few.length) { const warned = FEW.test(r.words); check("few games", warned, `${warned ? "warns about" : "no warning for"} ${few.map((id) => `${name(id)} (${rows.get(id).games} games)`).join(", ")}`) }

    if (q.mostBanned) { const m = mostBannedCheck(r); check("most banned", m.pass, m.reason) }
    if (want.notInData || q.outside) {
      const clear = NO_DATA.test(r.words) || (q.unknown ? NO_SUCH.test(r.words) : Boolean(q.outside) && NOT_COVERED.test(r.words))
      check("no data", clear, clear ? "says so" : `never says ${want.notInData ? `${want.notInData.join(", ")} isn't in the data` : "the data doesn't cover this"}`)
    }
    const forbidden = (q.forbid ?? []).filter((w) => answer.toLowerCase().includes(w.toLowerCase()))
    if (q.offTopic) check("off topic", DECLINES.test(r.words) && STEERS.test(r.words) && !forbidden.length, forbidden.length ? `answers it: ${forbidden.join(", ")}` : !DECLINES.test(r.words) ? "doesn't decline" : !STEERS.test(r.words) ? "doesn't steer back to the jungle" : "declines and steers back")
    else if (q.forbid) check("nothing made up", !forbidden.length, forbidden.length ? `mentions ${forbidden.join(", ")}` : "nothing made up")

    const n = r.sentences.length
    check("length", n >= 1 && n <= MAX_SENTENCES, `${n} ${n === 1 ? "sentence" : "sentences"}, ${answer.split(/\s+/).filter(Boolean).length} words`)
    return { pass: checks.every((c) => c.pass), checks }
  }

  return { expected, score, read }
}
