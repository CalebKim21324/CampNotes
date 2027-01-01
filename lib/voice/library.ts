import { championSlug, getChampion } from "@/lib/champions"
import { getDdragon, type Ddragon } from "@/lib/ddragon"
import {
  crabOptions,
  firstCamp,
  mapRules,
  opening,
  pets,
  rules,
  smiteStages,
  type ChampionGroup,
  type MapRule,
  type Start,
} from "@/lib/fundamentals"
import { ITEMS, RUNE_TREES, RUNES, SHARDS, SPELLS, type Key } from "@/lib/guide-data"
import { writtenGuides, type Part } from "@/lib/guides"
import { soloq } from "@/lib/soloq"
import { getSoloqBuild, parseRunes, type Choice } from "@/lib/soloq-builds"
import { readLessons } from "@/lib/voice/lessons"
import type { Build, BuildChoice, Lessons, Library, Passage } from "@/lib/voice/types"

/*
 * Builds, guides and fundamentals as Ask Camp Notes reads them. The site shows these with icons, maps and highlights,
 * so here each is written out in plain sentences: the author's own words, and only the few it takes to join them up.
 * Server only: it reads the data files. Drafts never get in, not even in previews, since an answer can't mark them.
 */

const count = (n: string, unit: string) => (Number(n) ? [`${Number(n)} ${unit}${Number(n) === 1 ? "" : "s"}`] : [])
/** "5:00 after they die" is a wait, and gets read as 5:00 on the clock, so waits are written out. */
const waits = (text: string) =>
  text.replace(/\b(\d+):(\d\d) after\b/g, (_, m: string, s: string) => `${[...count(m, "minute"), ...count(s, "second")].join(" ")} after`)
/** Without ** marks and link addresses. */
const plain = (text: string) => waits(text.replaceAll("**", "").replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1"))
/** Plain, and ending like a sentence, so the next one can follow. */
const sentence = (text: string) => plain(text).trim().replace(/(?<![.!?])$/, ".")
const sentences = (list: string[]) => list.map(sentence).join(" ")
const listOf = (names: string[], last = "and") =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${last} ${names.at(-1)}`
const championNames = (ids: string[]) => listOf(ids.map((id) => getChampion(id).name))

/* Builds */

/** The most picked choices of a kind, as many as asked for. One with a name Data Dragon doesn't have is left out. */
function choices(options: Choice[] | undefined, count: number, names: (key: string) => (string | undefined)[]) {
  const named = (options ?? []).slice(0, count).flatMap(({ key, games, pick, winRate }): BuildChoice[] => {
    const found = names(key)
    return found.every((n) => n !== undefined) ? [{ names: found, pick_rate: pick, win_rate: winRate, games }] : []
  })
  return named.length ? named : undefined
}

/** The same choices the champion's page leads with (components/soloq-build.tsx). */
function buildOf(id: string, dd: Ddragon): Build | null {
  const kinds = getSoloqBuild(id)
  if (!kinds) return null
  const item = (key: string) => dd.items[key]?.name
  const items = (key: string) => key.split(",").map(item)
  const build: Build = {
    runes: choices(kinds.runes?.options, 2, (key) => {
      const { primary, secondary } = parseRunes(key)
      return [...primary.perks, ...(secondary?.perks ?? [])].map((perk) => dd.perks[perk]?.name)
    }),
    first_item: choices(kinds.first?.options, 3, items),
    core_items: choices(kinds.core?.options, 3, items),
    boots: choices(kinds.boots?.options, 2, items),
    starting_items: choices(kinds.starts?.options, 1, (key) => {
      const bought = key.split(",")
      return [...new Set(bought)].map((one) => {
        const n = bought.filter((other) => other === one).length
        return item(one) && (n > 1 ? `${n} ${item(one)}` : item(one))
      })
    }),
    skill_order: choices(kinds.skills?.options, 2, (key) => [...key]),
    summoner_spells: choices(kinds.spells?.options, 2, (key) => key.split(",").map((id) => dd.summoners[id]?.name)),
  }
  return Object.values(build).some(Boolean) ? build : null
}

/* Guides */

/** The camps in the order components/jungle-map.tsx numbers them on the map. */
const ROUTES: Record<Extract<Part, { kind: "clear" }>["start"], string[]> = {
  blue: ["Blue", "Gromp", "Wolves", "Raptors", "Red", "Krugs"],
  red: ["Red", "Krugs", "Raptors", "Wolves", "Gromp", "Blue"],
  raptors: ["Raptors", "Krugs", "Red", "Wolves", "Gromp", "Blue"],
}

/** Abilities as "Q (Crushing Blow)", with the name only the first time. */
function abilities(championId: string, keys: (Key | "Auto")[]) {
  const seen = new Set<string>()
  return keys.map((key) => {
    const name = key !== "Auto" && !seen.has(key) && SPELLS[championId]?.[key].name
    seen.add(key)
    return name ? `${key} (${name})` : key
  })
}

function partText(part: Part, championId: string): string {
  const item = (id: string) => ITEMS[id].name
  switch (part.kind) {
    case "points":
      return sentences(part.items)
    case "clear":
      return `Route: ${ROUTES[part.start].join(", ")}, then scuttle. ${sentence(part.caption)}`
    case "steps":
      return sentence(part.steps.join(", then "))
    case "combo":
      return `Combo: ${abilities(championId, part.keys).join(", ")}.`
    case "swap": {
      const [from, to] = [ITEMS[part.from], ITEMS[part.to]]
      const gold = (n: number) => `${n.toLocaleString("en-US")} gold`
      return `${to.name} (${gold(to.gold)}) instead of ${from.name} (${gold(from.gold)}).`
    }
    case "build": {
      const order = part.slots.map((slot) => listOf(slot.map((s) => item(s.id)), "or")).join(", then ")
      const when = part.slots.flat().flatMap((s) => (s.when ? [sentence(`${item(s.id)}: ${s.when}`)] : []))
      const then = part.then ? [sentence(`${part.then.label} ${listOf(part.then.ids.map(item))}`)] : []
      return [`Items: ${order}.`, ...when, ...then].join(" ")
    }
    case "runes": {
      const tree = (ids: number[]) => `${RUNE_TREES[RUNES[ids[0]].tree].name} with ${listOf(ids.map((id) => RUNES[id].name))}`
      return `Runes: ${tree(part.primary)}, then ${tree(part.secondary)}. Shards: ${listOf(part.shards.map((s) => SHARDS[s].name))}.`
    }
    case "skills": {
      const levels = part.levels ? ` Level by level: ${[...part.levels].join(", ")}.` : ""
      return `Skill order: max ${abilities(championId, part.max).join(", then ")}.${levels}`
    }
    case "champions":
      return `${plain(part.label)}: ${championNames(part.ids)}.`
    case "calls":
      return [`Go: ${part.go}`, `Ignore: ${part.ignore}`, `Be careful: ${part.careful}`].map(sentence).join(" ")
    case "clip":
      return ""
  }
}

/* Fundamentals */

const group = ({ label, text, ids, buys = [] }: ChampionGroup) =>
  [
    sentence(`${label}: ${text}`),
    `${championNames(ids)}.`,
    ...buys.map((b) => `${b.name} on ${championNames(b.champions)}.`),
  ].join(" ")

const startText = (s: Start) =>
  [
    `${s.name}${s.standard ? " (the default)" : ""}: ${s.camp}.`,
    ...s.routes.map((r) => `${r.when ? `${sentence(r.when)} ` : ""}Route: ${r.steps.join(", ")}.`),
    `Good: ${sentences(s.good)}`,
    `Bad: ${sentences(s.bad)}`,
    ...(s.danger ? [`Danger: ${sentences(s.danger)}`] : []),
  ].join(" ")

function firstCampText() {
  const { starts, who, risk, scenario } = firstCamp
  return [
    ...starts.map(startText),
    `Who starts raptors. ${who.map(group).join(" ")}`,
    [
      `A real game: ${sentence(scenario.title)}`,
      sentence(scenario.setup),
      ...scenario.clock.map((e) => sentence(`${e.time}, ${e.title}: ${e.text}`)),
      `What do you do? Go back to raptors: ${sentence(scenario.stay)}`,
      `Gank bot, best case: ${sentence(scenario.best)}`,
      `Worst case: ${sentence(scenario.worst)}`,
      sentence(scenario.lesson),
    ].join(" "),
    [sentence(risk.title), sentence(risk.summary), ...risk.groups.map(group), sentences(risk.points), sentence(risk.fix)].join(" "),
  ].join("\n")
}

const timersOf = (timers: [string, string][]) => sentences(timers.map(([what, time]) => `${what}: ${time}`))

/** When things spawn, wherever the fundamentals say so: the first minutes, then Baron. */
const timers = () =>
  [
    ...opening.map((m) => sentence(`${m.time}, ${m.title}: ${m.detail}`)),
    ...mapRules.flatMap((r) => (r.kind === "plan" && r.timers && !r.draft ? [`${r.id === "baron" ? "Baron Nashor" : r.title}. ${timersOf(r.timers)}`] : [])),
  ].join(" ")

function mapRuleText(rule: MapRule): string {
  switch (rule.kind) {
    case "ward":
      return sentences(rule.points)
    case "waves":
      return `Gank: ${sentence(rule.gank)} Skip: ${sentence(rule.skip)} ${sentences(rule.tips)}`
    case "checks":
      return `${sentences(rule.checks.map((c) => `${c.title}: ${c.text}`))} ${sentence(rule.timer.text)}`
    case "plan":
      return `${rule.timers ? `${timersOf(rule.timers)} ` : ""}Do: ${sentences(rule.steps)} Avoid: ${sentences(rule.avoid)}`
    case "trade":
      return `They take: ${sentence(rule.theirs)} You take: ${sentence(rule.yours)} ${sentences(rule.points)}`
    case "smite":
      return `Press it last: ${sentence(rule.last)} Hold it: ${sentence(rule.hold)} Spend it: ${sentence(rule.spend)}`
  }
}

/** What stands above the pets on /fundamentals. It's written on the page itself, not in lib/fundamentals.ts. */
const PETS_INTRO =
  "All three clear the same and upgrade your Smite the same. What differs is the **bonus once your pet is fully grown**, so pick the one that **fits your champion**."

function fundamentals(): Passage[] {
  /** What a rule's section shows besides its text. */
  const extra: Partial<Record<string, string[]>> = {
    "second-crab": [
      `The opening: ${sentences(opening.map((m) => `${m.time}, ${m.title}: ${m.detail}`))}`,
      `Your three plays. ${sentences(crabOptions.map((o) => `${o.title}: ${o.when}`))}`,
    ],
    smite: smiteStages.map(
      (s) => `${s.name}: ${s.damage.toLocaleString("en-US")} damage, ${s.treats ? `${s.treats} treats` : "from the start"}.`,
    ),
  }
  const sections = [
    {
      id: "pets",
      title: "Pick your pet",
      summary: PETS_INTRO,
      text: pets.map((p) => `${p.name}: ${sentences([p.perk, p.effect, `Good for: ${p.goodFor}`])}`).join("\n"),
    },
    ...[firstCamp].filter((s) => !s.draft).map((s) => ({ ...s, text: firstCampText() })),
    ...rules.map(({ id, title, body: [summary, ...body], more = [] }) => ({
      id,
      title,
      summary,
      text: [sentences([...body, ...more]), ...(extra[id] ?? [])].join("\n"),
    })),
    ...mapRules.filter((r) => !r.draft).map((r) => ({ ...r, text: mapRuleText(r) })),
  ]
  return sections.map(({ id, title, summary, text }) => ({ id, title, summary: sentence(summary), text, href: `/fundamentals#${id}` }))
}

/** The library with names from Data Dragon, or without builds when it couldn't be reached. */
export function makeLibrary(dd: Ddragon | null, lessons?: Lessons): Library {
  const listed = soloq?.champions ?? []
  return {
    builds: Object.fromEntries(
      listed.flatMap((c) => {
        const build = dd && buildOf(c.id, dd)
        return build ? [[c.name, build]] : []
      }),
    ),
    guides: Object.fromEntries(
      writtenGuides().map(({ championId, chapters }) => [
        getChampion(championId).name,
        chapters.flatMap(({ id, title, summary, parts = [] }): Passage[] =>
          summary
            ? [{
                id,
                title,
                summary: sentence(summary),
                text: parts.map((part) => partText(part, championId)).filter(Boolean).join("\n"),
                href: `/guides/${championSlug(championId)}#${id}`,
              }]
            : [],
        ),
      ]),
    ),
    fundamentals: fundamentals(),
    timers: timers(),
    ...(lessons && { lessons }),
  }
}

export const getLibrary = async (): Promise<Library> => makeLibrary(await getDdragon(), readLessons())
