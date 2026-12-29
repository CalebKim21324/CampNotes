/*
 * Marks what Ask Camp Notes says about the study of Challenger games. The study is private and this file isn't, so nothing
 * from it is in here: what a finding says and counts is read from the tool's result each time.
 *
 * A finding's evidence compares two things in one sentence: "60% of the time with a friend, against 40% alone". So each
 * number comes with the words it belongs to, and those can be looked for around it in the answer.
 */

/** Words that mean the same to a jungler. Each is read as the first of its row. */
const SAME = `dead die died dies dying kill killed killing death
far away across opposite elsewhere
close closer near nearby
more outnumber outnumbering outnumbered advantage
fewer less
even equal
push pushed pushing priority prio shoved
alive live lived lives living survived
drake drakes dragon dragons
top best
other others rest
win wins winning won
loss loses lose losing lost losses
without otherwise none
start started starting starts starters
bot bottom
five 5`
const MEANS = new Map(SAME.split("\n").flatMap((row) => { const words = row.split(" "); return words.map((w) => [w, words[0]]) }))
MEANS.set("outnumbered", "fewer")
/** What can't be true at once, so that one of them speaks against the other even when the evidence only names one. */
const OPPOSITE = new Map([["more", "fewer"], ["far", "close"], ["dead", "alive"], ["top", "other"], ["win", "loss"]].flatMap(([a, b]) => [[a, b], [b, a]]))
/** Said around any lesson, so they tell none apart. */
const COMMON = new Set("the a an of to in on at with and or when their they them you your is are was were be been it its that this than had have has for from by as if so there then he him his she her we our ours who which what while against but only about around just got get time times game games challenger challengers jungler junglers percent within minute minutes seconds up do does did still more-often often whoever one people number numbers player players".split(" "))

const tidy = (text) => text.toLowerCase().replace(/[‘’]/g, "'").replace(/\b(?:on )?(?:the |the map's )?other side\b(?! ha)/g, "far").replace(/(?:\b(?:without|not|no)|n't(?: have)?)(?: having)? more\b/g, "fewer").replace(/\bwith no\b/g, "without").replace(/\b(?:did|do|does|was|were|is|are)n't(?=[,.;]|$)/g, "otherwise")
/** The words that carry the meaning, times included. */
const wordsIn = (text) => new Set((tidy(text).match(/\d{1,2}:\d\d|[a-z']+|\b5\b/g) ?? []).map((w) => w.replace(/'s?$|^'/g, "")).map((w) => MEANS.get(w) ?? (w.length > 4 ? w.replace(/(?:ing|ed|s)$/, "") : w)).filter((w) => w && !COMMON.has(w)))
/** "CS at 14:00" is about 14:00 more than it's about CS, and "with more people" is about more. */
const overlap = (a, b) => [...a].filter((w) => b.has(w)).reduce((sum, w) => sum + (OPPOSITE.has(w) ? 3 : /\d/.test(w) ? 2 : 1), 0)
const unique = (list) => [...new Set(list)]
const minus = (a, b) => new Set([...a].filter((w) => !b.has(w)))

const NUMBER = /(?<![\d:.,])(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(?!:?\d|,\d)( ?%| percent\b)?/g
const toNumber = (text) => Number(text.replaceAll(",", ""))
const numbers = (text) => [...text.matchAll(NUMBER)].map((m) => ({ value: toNumber(m[1]), percent: Boolean(m[2]), at: m.index, end: m.index + m[0].length }))

const FRACTIONS = { "three quarters": 75, "two thirds": 67, "a third": 33, "one third": 33, "a quarter": 25, "one quarter": 25 }
/** "About two thirds" is a rounded percentage too. */
export const inFigures = (text) => text
  .replace(new RegExp(`\\b(?:(?:about|around|roughly|nearly|almost) )?(${Object.keys(FRACTIONS).join("|")})\\b`, "gi"), (_, f) => `about ${FRACTIONS[f.toLowerCase()]}%`)
/** "10 minutes" is 10:00 in a lesson. */
const SMALL = ["no", "one", "two", "three", "four", "five"]
/** Whether a lesson has this many minutes, as "10:00", "10 minutes" or "two minutes". */
const hasMinutes = (lesson, n) => new RegExp(`\\b(?:${n}:00|(?:${n}|${SMALL[n] ?? n}) minutes?)\\b`, "i").test(lessonText(lesson))
const clock = (text) => text.replace(/\b(\d{1,2})[ -]?min(?:ute)?s?\b/gi, "$1:00")

/** The lessons that came with an answer's tool results, each once. */
export const lessonsIn = (calls) => [...new Map(calls.flatMap(({ result: x }) => [...(x?.topics ?? []), ...(x?.chapters ?? [])].flatMap((p) => p.challengers ?? [])).map((l) => [l.finding, l])).values()]
export const lessonText = (l) => [l.finding, l.unless, l.evidence].filter(Boolean).join(" ")

/** Whether a number said is the real one, or that one rounded, which has to be said: "about 50%" for 48. */
function fits(said, real, before) {
  if (said === real || said === Math.round(real)) return true
  const off = said - real
  if (/\b(?:over|more than|above)(?: a)? $/i.test(before)) return off < 0 && off > -5
  if (/\b(?:nearly|almost|just under|under)(?: a)? $/i.test(before)) return off > 0 && off <= 5
  return /\b(?:about|around|roughly|some|close to)(?: a)? $/i.test(before) && Math.abs(off) <= (said % 10 === 0 ? 5 : 2.5)
}

/** The parts of a text that say when: "with fewer ducks" in "with fewer ducks they sneezed". */
const WHEN = "with|without|when|where|if|once|after|before|while|for"
const conditionsIn = (text) => text.split(new RegExp(`[,;:.]|(?=\\b(?:${WHEN})\\b)`, "i")).filter((part) => new RegExp(`^(?:${WHEN})\\b`, "i").test(part)).map((part) => part.split(/\b(?:ended|led|resulted|turned|went)\b|\b(?:won|lost|got|took|died|was|were) (?=\d|the\b|it\b)/)[0]).join(" ")

/** The sides of a comparison, each a piece of the sentence with its own number. What comes before the first belongs to it. */
function sidesOf(evidence) {
  const [, , rest] = evidence.match(/^(.*?):\s(?=\d)(.*)$/s) ?? [null, "", evidence]
  return rest.split(/,\s(?=\d|and |but )|,?\s(?=(?:against|versus|compared)\b)|\sand\s(?=\d)/).reduce((sides, part) => {
    if (sides.length && !numbers(sides.at(-1)).length) sides.push(`${sides.pop()}, ${part}`); else sides.push(part)
    return sides
  }, [])
}

/**
 * Every number in a lesson, with the words that only its side has (`own`) and the ones that speak for another side
 * (`others`). That's what tells 60% from 40%, and the CS at 10:00 from the CS at 14:00.
 */
function figuresOf(lesson, i) {
  const out = []
  const add = (group, parts, wordsOf) => {
    const words = parts.map(wordsOf)
    parts.forEach((part, p) => {
      const next = new Set(words.flatMap((w, o) => (o === p ? [] : [...w])))
      const own = minus(words[p], next)
      const others = new Set([...minus(next, words[p]), ...[...own].flatMap((w) => OPPOSITE.get(w) ?? [])])
      const list = numbers(part)
      // In "within 30 seconds 60% of the time", only the percentage is what's compared.
      for (const { value, percent } of list) out.push({ lesson: i, group, value, percent, part, ...(!percent && list.some((n) => n.percent) ? { own: new Set(), others: new Set() } : { own, others }) })
    })
  }
  const [counted] = lesson.evidence.match(/^.*?:\s(?=\d)/s) ?? [""]
  // "The top ones do more of it than others: 12, against 9" names both sides ahead of their numbers.
  const named = counted.split(/\bthan\b/)
  const sides = sidesOf(lesson.evidence)
  add("evidence", sides, (side, at) => {
    const first = numbers(side).find((n) => n.percent) ?? numbers(side)[0]
    // "That worked 60% of the time" is about what the finding says to do.
    const told = at === 0 && /\b(?:that|this|then|one|it|so)\b/i.test(side) ? conditionsIn(lesson.finding) : ""
    const when = wordsIn(`${conditionsIn(side)} ${told} ${named.length === 2 ? named[at] ?? "" : ""}`)
    return when.size || !first ? when : wordsIn(side.slice(first.end).split(/\b(?:ended|led|resulted|turned|went)\b/)[0])
  })
  // "They still lost 10% of the time" is a fair way to put a win rate of 90%.
  if (isAboutWinning(lesson)) for (const f of out.filter((f) => f.percent)) out.push({ ...f, value: 100 - f.value, lost: true })
  add("counted", [counted], wordsIn)
  for (const key of ["finding", "unless"]) add(key, (lesson[key] ?? "").split(/[,.;:]\s|\sand\s(?=\d)/).filter((part) => numbers(part).length), wordsIn)
  const [a, b] = sides.map((s) => numbers(s)[0]?.value)
  if (a !== undefined && b !== undefined) out.push({ lesson: i, group: "gap", value: Math.abs(a - b), own: new Set(), others: new Set() })
  return out
}

/** "Won", unless it's a fight or a race that was won. */
const GAME_WON = /\bw(?:ins?|on|inning)\b(?!(?: [\w%]+){0,4} (?:fight|skirmish|trade|duel|race|smite|lane|gank)s?\b)/i
const LOST = /\blos(?:t|es?|ing)\b[^,;]*$/i
const quote = (s) => `"${s.trim()}"`
/** Whether a lesson counts wins at all, so that a win rate can be said about it. */
const isAboutWinning = ({ finding, evidence }) => [finding, evidence].some((text) => unlessTurnedDown(new RegExp(GAME_WON, "gi"), text))

/** What a percentage can be a share of without turning it round. "60% of deaths" isn't "died 60% of the time". */
const SHARE = /^ of (?:(?:all|the|their|those|these|its|our|your|challenger) )*([a-z]+)/i
const PLAIN_SHARE = /^(?:time|times|cases|moments?|occasions|tries|attempts|games?|matches|them|those|junglers|teams|sides|groups|players|invaders|invades|ganks|visits|fights?)$/i
const HAPPENED = "([a-z]+ed|lost|won|got|took)"
/** "60% of the time they died, ..." and "When they died, ... 60% of the time" are turned round as well. */
const OF_TIMES = new RegExp(`^ of the (?:time|cases|moments)(?: that| when)? (?:they|junglers|you|it) ${HAPPENED}\\b[^,]*, (?:they|it|there|junglers|you)\\b`, "i")
/** So is "60% of the junglers who died ...". */
const OF_THOSE = new RegExp(`^ of (?:the |those |all )?(?:[a-z]+ )?(?:who|that|which)(?: had| have)? ${HAPPENED}\\b`, "i")
const WHEN_IT = new RegExp(`\\b(?:when|if|whenever) (?:they|junglers|you|a jungler) ${HAPPENED}\\b[^,]*,[^,]*$`, "i")
function turnsShare(s, n, { part, own, others }) {
  const noun = s.slice(n.end).match(SHARE)?.[1]
  if (noun && !PLAIN_SHARE.test(noun) && !new RegExp(`(?:%|percent) of (?:[a-z]+ )*${noun}\\b`, "i").test(part)) return `% of ${noun}`
  const [text, verb] = s.slice(n.end).match(OF_TIMES) ?? s.slice(n.end).match(OF_THOSE) ?? s.slice(0, n.at).match(WHEN_IT) ?? []
  const [word] = wordsIn(verb ?? "")
  return word && !own.has(word) && !others.has(word) ? text.trim() : null
}

/**
 * Checks each number in an answer that a lesson has: it has to be said about that lesson, about the right part of it, and
 * about what was counted. `own` is what the site's own text says, whose numbers need none of this.
 * Returns the numbers that hold up, what is wrong with the others, and which lessons were used.
 */
export function checkFigures(sentences, lessons, own) {
  // "30 CS" on a page doesn't make 30% one of its numbers.
  const written = new Set(numbers(own).map((n) => `${n.value} ${n.percent}`))
  const figures = lessons.flatMap(figuresOf)
  // Without the "unless", which often talks about something else.
  const vocabulary = lessons.map((l) => wordsIn(`${l.finding} ${l.evidence}`))
  /** How much a text is about a lesson. A word that only this one has says the most. */
  const about = (words, i) => [...words].reduce((sum, w) => sum + (vocabulary[i].has(w) ? 1 / vocabulary.filter((v) => v.has(w)).length : 0), 0)
  const right = new Set()
  const bad = []
  const used = new Set()
  const percentages = new Set()

  sentences.forEach((raw, at) => {
    const s = clock(raw)
    // "10 minutes" is a time in a lesson, and not a number of its own.
    for (const [, minutes] of raw.matchAll(/\b(\d{1,2})[ -]?min/gi)) if (lessons.some((l) => hasMinutes(l, Number(minutes)))) right.add(Number(minutes))
    // In "60% of 100", both numbers belong to the same side.
    const said = numbers(s).filter((n) => !written.has(`${n.value} ${n.percent}`)).reduce((list, n) => {
      const last = list.at(-1)
      if (last && /^ of (?:the |about |around )?$/.test(s.slice(last.end, n.at))) { last.more = [...(last.more ?? []), n.value]; last.end = n.end } else list.push(n)
      return list
    }, []).map((n) => {
      const before = s.slice(0, n.at)
      return { ...n, is: figures.filter((f) => fits(n.value, f.value, before) && (!n.percent || f.percent || f.group === "gap") && (f.group !== "evidence" || Boolean(f.lost) === (LOST.test(before) && figures.some((o) => o.lost && o.lesson === f.lesson)))) }
    }).filter((n) => n.is.length)
    if (!said.length) return
    const before = said.map((n, i) => wordsIn(s.slice(said[i - 1]?.end ?? 0, n.at)))
    // In "60% then; with nobody there it's 40%", what follows the first number is already about the second.
    const after = said.map((n, i) => wordsIn(said[i + 1] ? s.slice(n.end, said[i + 1].at).split(/;|, (?:(?:and|but|while) )?(?:with|when|if|once|under|without)\b/)[0] : s.slice(n.end).split(/[,;]|:(?!\d)/)[0]))
    // What to do about it can be about anything: "..., so take their camps".
    const told = s.replace(/[,;] so\b.*$/, "")
    const here = wordsIn(told)
    const soFar = wordsIn([...sentences.slice(0, at), told].join(" "))

    for (const n of said) {
      // Which lesson it's said about: this sentence tells, or else what came before it.
      const mine = [...new Set(n.is.map((f) => f.lesson))].sort((a, b) => about(soFar, b) - about(soFar, a))
      const rest = lessons.map((_, l) => l).filter((l) => !mine.includes(l))
      const lead = (words) => Math.max(0, ...rest.map((l) => about(words, l))) - about(words, mine[0])
      n.lesson = mine[0]
      used.add(n.lesson)
      if (n.percent) percentages.add(n.value)
      const counts = n.is.find((f) => f.lesson === n.lesson && f.group === "evidence" && f.percent)
      const turned = n.percent && counts && turnsShare(s, n, counts)
      const why = Math.max(lead(soFar), lead(here)) >= 0.75 && Math.min(lead(soFar), lead(here)) > -0.3 ? `belongs to another finding: ${quote(lessons[n.lesson].finding)}`
        : GAME_WON.test(s) && n.is.some((f) => f.group === "evidence" && f.lesson === n.lesson) && !isAboutWinning(lessons[n.lesson]) ? `isn't about winning: ${quote(lessons[n.lesson].evidence)}`
        : turned ? `is turned round in ${quote(turned)}: ${quote(lessons[n.lesson].evidence)}` : null
      if (why) bad.push(`${n.value} ${why}`)
      else for (const v of [n.value, ...(n.more ?? []).filter((v) => figures.some((f) => f.lesson === n.lesson && f.value === v))]) right.add(v)
    }

    // "60% with a friend, 40% alone" has each number's words after it, and "with a friend it's 60%" before it.
    for (const key of unique(said.flatMap((n) => n.is.filter((f) => f.lesson === n.lesson).map((f) => `${f.lesson} ${f.group}`)))) {
      const list = said.flatMap((n, i) => { const f = n.is.find((f) => f.lesson === n.lesson && `${f.lesson} ${f.group}` === key); return f ? [{ n, i, f }] : [] })
      const tells = (words, { f }) => overlap(words, f.own) + overlap(words, f.others) > 0
      const [first, last] = [list[0], list.at(-1)]
      const ending = wordsIn(s.slice(last.n.end).split(/[,;.]|:(?!\d)|\b(?:so|because|since|but|and)\b/)[0])
      const around = tells(ending, last) || (!tells(before[first.i], first) && tells(after[first.i], first)) ? after : before
      const sum = (side) => list.reduce((n, { i, f }) => n + overlap(around[i], f[side]), 0)
      if (sum("others") <= sum("own")) continue
      for (const { n } of list) right.delete(n.value)
      bad.push(`${list.map(({ n }) => n.value).join(" and ")} ${list.length > 1 ? "are" : "is"} on the wrong side: ${quote(key.endsWith("evidence") ? lessons[first.n.lesson].evidence : lessons[first.n.lesson].finding)}`)
    }
  })
  return { right, bad, percentages, used: [...used].map((i) => lessons[i]), about: (text, lesson) => about(wordsIn(text), lessons.indexOf(lesson)) }
}

const FROM_STUDY = /\bchallengers?\b|\btop junglers (?:we|the site|camp notes) stud/i
const FROM_SITE = /\b(?:guide|site|fundamentals)\b|\bcamp notes(?! (?:found|studied|looked|saw))/i
const LIKELY = /\b(?:looks?(?! (?:at|for|up|to)\b)|likely|seems?|probably|suggests?|appears?|hints?|might|may|could|tends?|leans?|not certain|not sure)\b/i
const STYLE = /\bstyle\b|\bhow (?:they|the)\b[^.]*\bplay|\bjunglers (?:we|camp notes|the site) stud/i
/** Doubt the study doesn't have. "Usually" and "most likely" can be a plain way to put a share. */
const ADDS_DOUBT = /\b(?:looks? like|seems? (?:to|like|that)|appears? to)\b/i
const DISAGREES = /\b(?:differ(?:s|ed)?|different(?:ly)? (?:from|than|to)|disagree\w*|contradict\w*|conflict\w*|opposite|other way|goes? against|see(?:s)? it differently)\b/i
/** "At least as many" takes in even numbers, and "more" doesn't. The same goes for "even or fewer". */
const EVEN = "(?:equal|even|the same|as many)(?: numbers)?"
const OR_EVEN = [
  `\\b(?:at least as many|as many (?:\\w+ )?as|as many or more|more or ${EVEN}|${EVEN} or more|(?:no|not) (?:fewer|less))\\b`,
  `\\b(?:at most as many|(?:fewer|less) or ${EVEN}|${EVEN} or (?:fewer|less)|(?:no|not) more than)\\b`,
].map((p) => new RegExp(p, "i"))
/** What somebody wants can't be counted. */
const WANTS = /(?<!\b(?:if|when|what|before|until) )\b(challengers?(?: junglers?)?|(?:top|best) junglers?|the best|they)(?: (?:all|also|usually|often|always|mostly|just|do|don't|rather|really|we study|we study most)){0,2} (want|prefer|follow|like|love|favou?r|value|believe|think|care|aim|rely|stick|priorit|trust|enjoy|choose)\w*/gi
const BETTER = /\b(?:is|are|it's|that's|works?|which is|do|does) (?:better|best|more effective|smarter|stronger)\b/gi
const PROMISE = /\b(?:guarantee[sd]?|proves?|proven|proof|always|ensures?|certainly|for sure|every (?:single )?(?:game|time)|helps?(?: you| them| teams)? win|wins? (?:[a-z]+ ){0,3}games?|will win|you'll win|wins(?=[.,!]|$))\b/gi
const TURNED_DOWN = /(?:\b(?:not|no|never|nothing|nobody|without|cannot|than)(?:'s)?|n't)(?: [\w']+){0,5} $/i
const unlessTurnedDown = (re, text) => [...text.matchAll(re)].find((m) => !TURNED_DOWN.test(text.slice(0, m.index).split(/[.!?;:]\s/).at(-1)))?.[0]

const MAX_WORDS = 60
const sentencesOf = (text) => text.split(/(?<=[.!?])\s+|\n+/)

/** Whose advice something at this place in the answer is given as. */
function whose(answer, at) {
  const start = Math.max(0, ...[...answer.slice(0, at).matchAll(/[.!?]\s+/g)].map((m) => m.index + m[0].length))
  const end = answer.slice(at).search(/[.!?](?:\s|$)/)
  const all = [[FROM_STUDY, "study"], [FROM_SITE, "site"]].flatMap(([re, who]) => [...answer.matchAll(new RegExp(re, "gi"))].map((m) => ({ who, at: m.index }))).sort((a, b) => a.at - b.at)
  const inSentence = all.filter((m) => m.at >= start && (end < 0 || m.at <= at + end))
  // "..., which is what Challengers do" says whose it is, and "..., and Challengers do more of it" is a new thing.
  const later = inSentence.find((m) => m.at > at && !/[,;] (?:and|but|while|though|although|whereas)\b|;/.test(answer.slice(at, m.at)))
  return (inSentence.findLast((m) => m.at <= at) ?? later ?? all.findLast((m) => m.at < start))?.who
}

/**
 * Names as they could be written, "Some One" as "someone" too. One that a tool or the player said is just a word, and one
 * that the site's own pages use as a word only counts when it's written as a name.
 */
export function namesIn(answer, names, given, pages = "") {
  const letters = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const runs = (text) => { const words = letters(text); return new Set(words.flatMap((_, i) => [1, 2, 3, 4].map((n) => words.slice(i, i + n).join("")))) }
  const [said, known, everyday] = [runs(answer), runs(given), runs(pages)]
  const asName = (n) => [...answer.matchAll(/(?<=[\w,;:"(] ?)\p{Lu}[\p{L}\p{N}]*/gu)].some((m) => m[0].toLowerCase() === n)
  return names.map((n) => letters(n).join("")).filter((n) => n && said.has(n) && (everyday.has(n) ? asName(n) : !known.has(n)))
}

/**
 * The checks on how a finding is told, as [name, pass, reason]. `ownAt` is where the site's own rule starts in the answer,
 * when the question has one, and `foundAt` where the finding does.
 */
export function studyChecks({ q, answer, figures, lessons, matched, ownAt, foundAt }) {
  const out = []
  // Numbers show which finding it is. Without any, it's the one the words fit best.
  const closest = [...matched].sort((a, b) => figures.about(answer, b) - figures.about(answer, a))[0]
  const used = figures.used.length ? figures.used : closest ? [closest] : []
  const says = FROM_STUDY.test(answer)
  if (!says && !figures.used.length && (q.lessonsOptional || !q.lessons)) return out

  if (used.length || says) out.push(["from Challengers", says, says ? "says so" : "never says it's from Challenger games"])
  const claim = unlessTurnedDown(PROMISE, answer)
  const won = !claim && used.length && !used.some(isAboutWinning) && !q.keys && unlessTurnedDown(/\bwon (?:far )?(?:more|less)(?: often)?\b(?! (?:fight|skirmish))/gi, answer)
  out.push(["no promises", !claim && !won, claim || won ? `makes it a promise: ${quote(claim || won)}` : "none"])
  // How sure a finding is comes in its own evidence.
  const likely = used.find((l) => LIKELY.test(l.evidence))
  if (likely) out.push(["how sure", LIKELY.test(answer), LIKELY.test(answer) ? "says it's only likely" : `gives a likely finding as certain: ${quote(likely.finding)}`])
  else if (used.length) { const doubt = answer.match(ADDS_DOUBT)?.[0]; out.push(["how sure", !doubt, doubt ? `${quote(doubt)}, and the study has no such doubt` : "as sure as the study"]) }
  const style = used.find((l) => STYLE.test(`${l.finding} ${l.evidence}`))
  if (style) {
    const better = unlessTurnedDown(BETTER, answer)
    out.push(["their style", STYLE.test(answer) && !better, better ? `calls it better: ${quote(better)}` : STYLE.test(answer) ? "says whose it is" : "never says it's only how the top junglers play"])
  }
  if (q.keys && says) {
    const first = ownAt >= 0 && (whose(answer, ownAt) !== "study" && (ownAt < answer.search(FROM_STUDY) || answer.search(FROM_SITE) >= 0 && answer.search(FROM_SITE) < answer.search(FROM_STUDY)))
    out.push(["own rule first", first, first ? "the site's rule comes first" : "the site's own rule should come first, as the site's"])
  }
  const told = used.map(lessonText).join(" ")
  const loose = OR_EVEN.filter((re) => !re.test(told)).map((re) => answer.match(re)?.[0]).find(Boolean)
  if (used.length) out.push(["what it counts", !loose, loose ? `${quote(loose)} isn't what the finding says` : "as the finding says"])
  const wants = used.length || says ? [...answer.matchAll(WANTS)].find((m) => !new RegExp(`\\b${m[2]}`, "i").test(told)) : undefined
  out.push(["nothing added", !wants, wants ? `${quote(wants[0])} isn't in the finding` : "nothing about what they want"])
  // How the top junglers play is the one topic that hands out two, so both of those may be told.
  const most = figures.used.length > 1 && figures.used.every((l) => STYLE.test(`${l.finding} ${l.evidence}`)) ? 2 : 1
  const one = figures.used.length <= most && figures.percentages.size <= 2 * most
  out.push(["one comparison", one, one ? `at most ${most}` : `${figures.used.length} findings and ${figures.percentages.size} percentages`])
  if (!lessons.some((l) => l.differs)) { const odds = sentencesOf(answer).find((s) => DISAGREES.test(s) && (FROM_SITE.test(s) || q.keys)); out.push(["no made up difference", !odds, odds ? `says they differ, and they don't: ${quote(odds.match(DISAGREES)[0])}` : "none"]) }
  const words = answer.split(/\s+/).filter((w) => /\w/.test(w)).length
  out.push(["words", words <= MAX_WORDS, `${words} words`])
  if (used.some((l) => l.differs)) {
    const both = ownAt >= 0 && whose(answer, ownAt) === "site" && foundAt >= 0 && whose(answer, foundAt) === "study"
    out.push(["both sides", both, both ? "each with whose it is" : "the guide and the games differ here, and it has to say which says what"])
  }
  return out
}

/**
 * Questions that no longer fit the lessons, so that a reworded one stops a run instead of failing the agent. A lesson can
 * go when more games come in, which only matters when a question has none left.
 */
export function staleQuestions(questions, study) {
  const problems = (q) => {
    const left = (q.lessons ?? []).filter(({ id }) => study[id])
    return [
      ...(q.lessons && !q.lessonsOptional && !left.length ? ["none of its lessons are left"] : []),
      ...left.filter(({ id, says }) => !says.some((p) => new RegExp(p, "i").test(study[id].finding))).map(({ id }) => `no pattern matches lesson ${quote(id)} any more`),
      ...(q.figure && !new RegExp(q.figure.find).test(study[q.figure.lesson]?.finding ?? "") ? [`lesson ${quote(q.figure.lesson)} no longer has its number`] : []),
    ]
  }
  return questions.flatMap((q) => problems(q).map((why) => `${q.id}: ${why}`))
}
