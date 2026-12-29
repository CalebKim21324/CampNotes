import type { VoiceChampion, VoiceData } from "@/lib/voice/types"

/*
 * Works out which champion a name means. Names reach the tools through speech recognition, so they come split
 * ("woo kong"), misspelled ("belle vest") or as a nickname ("J4"). An exact name or nickname always wins. Anything
 * else is only accepted when one champion is clearly the closest: hearing the wrong champion's numbers is worse than
 * being asked to repeat the name.
 */

export type NameMatch =
  | { kind: "listed"; champion: VoiceChampion }
  | { kind: "other"; name: string }
  | { kind: "unknown"; close: string[] }

/**
 * What players call them, and what speech recognition writes when it's too far off to be worked out ("the ego").
 * Some one-word spellings that could be worked out ("zack") are here so they're also spotted inside a longer phrase.
 * Unlisted champions are in here too, so their nicknames are never taken for a jungler's.
 */
const NICKNAMES: Record<string, string> = {
  "Aatrox": "eight rocks",
  "Amumu": "mumu",
  "Bel'Veth": "bel, belle vest",
  "Briar": "bryer",
  "Cho'Gath": "cho, chogas",
  "Dr. Mundo": "mundo, doctor mundo, mondo",
  "Ekko": "echo",
  "Elise": "a lease",
  "Evelynn": "eve",
  "Fiddlesticks": "fiddle, fiddles, fid",
  "Gragas": "grag",
  "Graves": "gray vs",
  "Hecarim": "hec, heca",
  "Ivern": "i burn",
  "Jarvan IV": "j4, jarvan, jarvin, javan",
  "Jax": "jacks",
  "Karthus": "karth",
  "Kayn": "cain, kane, cane, rhaast",
  "Kha'Zix": "kha, k6, cars 6, car zix",
  "Lee Sin": "lee, leeson, leason",
  "Lillia": "lily",
  "Malphite": "malph",
  "Master Yi": "yi",
  "Nidalee": "nid, nida",
  "Nocturne": "noc, noct",
  "Nunu & Willump": "nunu, willump, new new, noo noo",
  "Pantheon": "panth",
  "Qiyana": "chiana, shiana",
  "Quinn": "queen",
  "Rek'Sai": "rek, reck sigh, wreck sigh, rex eye",
  "Sejuani": "sej, sedge",
  "Shyvana": "shyv",
  "Skarner": "skarn",
  "Taliyah": "tali",
  "Teemo": "timo",
  "Udyr": "oo deer, you deer",
  "Vi": "vie, vye, vy",
  "Viego": "the ego, diego",
  "Volibear": "voli, volley",
  "Warwick": "ww",
  "Wukong": "wu, monkey king, monkey",
  "Xin Zhao": "xin, zhao, shin zhao, sin jow",
  "Zac": "zach, zack, zak",
  "Zyra": "zaira",

  "Alistar": "ali",
  "Aurelion Sol": "asol, aurelion",
  "Blitzcrank": "blitz",
  "Caitlyn": "cait",
  "Cassiopeia": "cass",
  "Ezreal": "ez",
  "Gangplank": "gp",
  "Heimerdinger": "heimer, donger",
  "Kassadin": "kass",
  "Katarina": "kat, kata",
  "Kog'Maw": "kog",
  "LeBlanc": "lb",
  "Lissandra": "liss",
  "Lux": "lucks",
  "Malzahar": "malz",
  "Maokai": "mao",
  "Miss Fortune": "mf",
  "Mordekaiser": "morde",
  "Morgana": "morg",
  "Nautilus": "naut",
  "Orianna": "ori",
  "Renata Glasc": "renata",
  "Renekton": "renek, croc",
  "Seraphine": "sera",
  "Tahm Kench": "tk, tahm",
  "Tristana": "trist",
  "Tryndamere": "trynd",
  "Twisted Fate": "tf",
  "Vladimir": "vlad",
  "Yasuo": "yas",
}

/** How far off a name may be, from 0 (the same) to 1, and how much further the next champion has to be. */
const MAX_DISTANCE = 0.3
const MIN_LEAD = 0.1
/** Close enough to offer as "did you mean". */
const CLOSE = 0.45
/** Added when the first sounds differ, which keeps Gekko from being Ekko and a lion from being Sion. */
const OTHER_START = 0.15

/** Words people put around a name. */
const FILLER = /\b(the|a|an|champion|champ|character|jungler?|jgl?|please)\b/g

/** Lower case letters and single spaces: "Kha'Zix" becomes "khazix", and "Jarvan IV" and "Jarvan 4th" both "jarvan four". */
const words = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’]s\b/g, "")
    .replace(/['’.]/g, "")
    .replace(/4th|4|\biv\b|\bfourth\b/g, " four ")
    .replace(/6/g, " six ")
    .replace(/[^a-z]+/g, " ")
    .trim()

const squash = (name: string) => words(name).replaceAll(" ", "")
const withoutFiller = (name: string) => words(name).replace(FILLER, "").replaceAll(" ", "")

/** Roughly how a squashed name sounds, so "zinjao" meets "xinzhao". Vowels fall into two groups, front and back. */
const sound = (key: string) =>
  key
    .replace(/ph/g, "f")
    .replace(/gh/g, "")
    .replace(/zh/g, "j")
    .replace(/[cs]h/g, "C")
    .replace(/c(?=[eiy])|z|^x/g, "s")
    .replace(/x/g, "ks")
    .replace(/[cq]/g, "k")
    .replace(/(.)h/g, "$1")
    .replace(/e(?=s?$)/, "")
    .replace(/[eiy]/g, "i")
    .replace(/[aou]/g, "a")
    .replace(/(.)\1+/g, "$1")

/** Letters to add, drop or change to get from one to the other, as a share of the longer one. */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length] / Math.max(a.length, b.length, 1)
}

/** Half spelling, half sound: spelling alone misses "zin jao", sound alone can't tell short names apart. */
function apart(a: string, b: string) {
  const [soundA, soundB] = [sound(a), sound(b)]
  const start = (s: string) => s.slice(0, 1).replace("i", "a")
  return (distance(a, b) + distance(soundA, soundB)) / 2 + (start(soundA) === start(soundB) ? 0 : OTHER_START)
}

export function createNameMatcher(data: VoiceData) {
  const known = [
    ...data.champions.map((champion) => ({ name: champion.name, champion })),
    ...data.others.map((name) => ({ name, champion: undefined })),
  ].map((c) => ({ ...c, key: squash(c.name) }))
  type Known = (typeof known)[number]

  const exact = new Map<string, Known>()
  for (const c of known) for (const nickname of NICKNAMES[c.name]?.split(", ") ?? []) exact.set(squash(nickname), c)
  // Full names go in last, so a nickname can never hide one.
  for (const c of known) exact.set(c.key, c)

  const found = ({ name, champion }: Known): NameMatch =>
    champion ? { kind: "listed", champion } : { kind: "other", name }

  return (asked: string): NameMatch => {
    // As heard first: "the ego" is Viego, but without its filler it's only an ego.
    const heard = [squash(asked), withoutFiller(asked)].filter(Boolean)
    for (const key of heard) {
      const c = exact.get(key)
      if (c) return found(c)
    }
    if (!withoutFiller(asked)) return { kind: "unknown", close: [] }

    // Nicknames only count when they're exact: too many words are one letter away from "kha" or "lee".
    const ranked = known
      .map((c) => ({ c, d: Math.min(...heard.map((key) => apart(key, c.key))) }))
      .sort((a, b) => a.d - b.d)
    // Champions named inside a longer phrase ("top Darius", "Vi or Zac") are offered first. When there are two, nobody is
    // picked, or "Jarvan IV or Vi" would be Jarvan. One can be chance: "nita lee" is Nidalee, not Lee Sin.
    const named = words(asked).split(" ").flatMap((word) => exact.get(word) ?? [])
    const [best, second] = ranked
    const clear = best && best.d <= MAX_DISTANCE && (!second || second.d - best.d >= MIN_LEAD)
    if (clear && new Set(named).size < 2) return found(best.c)

    const near = ranked.filter(({ d }) => d <= CLOSE).map(({ c }) => c)
    const close = new Set([...named, ...near].filter((c) => c.champion).map((c) => c.name))
    return { kind: "unknown", close: [...close].slice(0, 3) }
  }
}
