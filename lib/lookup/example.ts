import type { Build, Comp, Game, Position, ScorePart } from "@/components/review/types"
import { itemUrl, perkUrl } from "@/lib/champions"
import { ITEMS, RUNE_TREES, RUNES } from "@/lib/guide-data"
import { getGuide } from "@/lib/guides"
import type { Player } from "@/lib/lookup/types"

/*
 * A made-up player, to show what a lookup gives before there are any. Nobody plays under this name and none of these games
 * happened. The page says so at the top.
 */

const ROLES: Position[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]
const comp = (champions: string): Comp => Object.fromEntries(champions.split(" ").map((id, i) => [ROLES[i], id]))

const PARTS: ScorePart["key"][] = ["early", "farm", "fights", "objectives", "survival"]
/** How much each part counts toward the whole score, in percent. */
const WEIGHTS = [20, 25, 20, 20, 15]

/** What the champion's own guide builds, with this many items finished. */
function build(champion: string, finished: number): Build | null {
  const parts = getGuide(champion)?.chapters.find((c) => c.id === "builds")?.parts ?? []
  const items = parts.find((p) => p.kind === "build")
  const runes = parts.find((p) => p.kind === "runes")
  if (!items || !runes) return null
  const named = (id: number) => ({ name: RUNES[id].name, icon: perkUrl(RUNES[id].icon) })
  const [first, second] = [runes.primary, runes.secondary].map((ids) => RUNES[ids[0]].tree)
  return {
    runes: {
      page: `${first}:${runes.primary.join(",")}|${second}:${runes.secondary.join(",")}`,
      primary: runes.primary.map(named),
      secondary: runes.secondary.map(named),
      secondaryTree: { name: RUNE_TREES[second].name, icon: perkUrl(RUNE_TREES[second].icon) },
    },
    items: items.slots.slice(0, finished).map(([{ id }]) => ({ id: Number(id), kind: "item", at: null, name: ITEMS[id].name, icon: itemUrl(id) })),
  }
}

function game(
  start: string,
  minutes: number,
  win: boolean,
  kda: Game["kda"],
  scores: number[],
  finished: number,
  ours: string,
  theirs: string,
  takeaway: string,
): Game {
  const comps = { ours: comp(ours), theirs: comp(theirs) }
  const champion = comps.ours.JUNGLE!
  return {
    id: start,
    champion,
    foe: comps.theirs.JUNGLE!,
    win,
    kda,
    duration: minutes * 60,
    start: Date.parse(start),
    comps,
    takeaways: [`**${takeaway}**`],
    build: build(champion, finished),
    score: {
      total: Math.round(scores.reduce((sum, s, i) => sum + (s * WEIGHTS[i]) / 100, 0)),
      parts: PARTS.map((key, i) => ({ key, score: scores[i] })),
    },
  }
}

export const example: Player = {
  id: { name: "Example Jungler", tag: "CAMP" },
  region: "na",
  rank: { tier: "EMERALD", division: "II", lp: 47, wins: 68, losses: 56 },
  updated: "2026-12-28T21:40:00-05:00",
  habits: {
    better: [
      {
        title: "In base when Drake spawns",
        evidence: "**9 of 26** Drakes spawned while they were in base or walking back.",
        instead: "Reset **before** the objective, and arrive with full health and Smite ready.",
        read: { href: "/fundamentals#recalling", label: "Recall with a plan" },
      },
      {
        title: "Camps left standing after 14 minutes",
        evidence: "**6.2 CS** a minute before 14:00, and **4.1** after it.",
        instead: "Clear what's up **between** fights. Farm still comes first later in the game.",
        read: { href: "/fundamentals#farm", label: "Farm 70%, help 30%" },
      },
      {
        title: "Walking into lost fights",
        evidence: "**15 of 48** deaths came within ten seconds of a teammate's.",
        instead: "Take something on the **other side** of the map while they're busy.",
        read: { href: "/fundamentals#trading", label: "Trade across the map" },
      },
    ],
    good: [
      {
        title: "Smite is upgraded on time",
        evidence: "44 CS by 5:30 in **7 of 10** games.",
        read: { href: "/fundamentals#smite", label: "1,000 Smite by 5:30" },
      },
      {
        title: "Wins the second crab",
        evidence: "Took it in **6 of 10** games, and won 5 of those.",
        read: { href: "/fundamentals#second-crab", label: "Win the second crab" },
      },
    ],
  },
  champions: [
    { id: "Viego", games: 41, wins: 24, kda: 3.4, csPerMinute: 6.1 },
    { id: "MonkeyKing", games: 29, wins: 17, kda: 3.1, csPerMinute: 5.4 },
    { id: "XinZhao", games: 22, wins: 11, kda: 2.6, csPerMinute: 5.2 },
    { id: "Shyvana", games: 14, wins: 8, kda: 2.9, csPerMinute: 6.8 },
    { id: "LeeSin", games: 9, wins: 3, kda: 2.2, csPerMinute: 5.0 },
  ],
  games: [
    game("2026-12-28T20:58:00-05:00", 31, true, [9, 3, 8], [58, 61, 66, 52, 55], 4, "Ornn Viego Ahri Jinx Thresh", "Darius LeeSin Syndra Caitlyn Lux", "Hit level 6 first off the second crab"),
    game("2026-12-28T20:09:00-05:00", 27, false, [4, 7, 5], [49, 33, 41, 22, 18], 3, "Garen Viego Orianna Ashe Leona", "Camille Graves Viktor Kaisa Nautilus", "Reset before Drake, not during it"),
    game("2026-12-28T19:20:00-05:00", 34, true, [5, 4, 14], [44, 40, 57, 63, 46], 4, "Malphite MonkeyKing Yasuo Xayah Rakan", "Jax Viego Azir Ezreal Karma", "Three Drakes, all with bot lane ahead"),
    game("2026-12-26T22:31:00-05:00", 25, true, [11, 2, 6], [71, 64, 74, 58, 69], 3, "Sett Viego Lissandra Jhin Nami", "Gwen Amumu Zed Varus Pyke", "Counterganked top twice before 8:00"),
    game("2026-12-26T21:44:00-05:00", 38, false, [6, 9, 10], [52, 29, 45, 37, 14], 5, "Renekton XinZhao Galio Lucian Braum", "Ornn Hecarim Ahri Jinx Lulu", "Stopped farming at 14:00"),
    game("2026-12-26T21:02:00-05:00", 29, false, [2, 6, 4], [31, 38, 24, 26, 33], 3, "Jayce XinZhao Vex Tristana Alistar", "Aatrox Nidalee Taliyah Ashe Thresh", "Fought at bot with no one able to follow"),
    game("2026-12-23T23:12:00-05:00", 33, true, [7, 3, 11], [47, 70, 56, 61, 58], 4, "Shen Shyvana Syndra Kaisa Nautilus", "KSante Vi Akali Aphelios Milio", "Farmed to Dragon Form, then took over"),
    game("2026-12-23T22:20:00-05:00", 36, false, [8, 8, 7], [55, 42, 51, 28, 21], 4, "Gnar Viego Hwei Draven Leona", "Irelia Khazix Viktor Sivir Janna", "Died right before the last two Drakes"),
    game("2026-12-23T21:35:00-05:00", 22, true, [6, 1, 9], [66, 55, 68, 60, 77], 2, "Fiora MonkeyKing Ahri Caitlyn Lux", "Yorick Shaco Veigar Vayne Sona", "Clean first clear into two early ganks"),
    game("2026-12-23T20:41:00-05:00", 30, true, [4, 5, 13], [42, 47, 53, 55, 39], 3, "Poppy MonkeyKing Orianna Ezreal Karma", "Gangplank Diana Malzahar Ziggs Blitzcrank", "Traded top camps for the first Drake"),
  ],
}
