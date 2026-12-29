import type { Game } from "@/components/review/types"
import type { Player } from "@/lib/lookup/types"

/*
 * The example everyone sees until lookups work: a player who doesn't exist, with games that were never played. The advice
 * is the site's own, from the fundamentals. Nothing here comes from a real account or from the study of Challenger games.
 */

export const examplePath = "/players/example"

const ROLES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"] as const
const comp = (...champions: string[]) => Object.fromEntries(ROLES.map((role, i) => [role, champions[i]]))
const PARTS = ["early", "farm", "fights", "objectives", "survival"] as const
const score = (total: number, ...parts: number[]) => ({ total, parts: PARTS.map((key, i) => ({ key, score: parts[i] })) })
/** One evening's games, the last one first. */
const at = (hour: number, minute: number) => Date.UTC(2026, 11, 28, hour + 5, minute)

const games: Game[] = [
  {
    id: "example-6",
    champion: "Vi", foe: "LeeSin", win: true, kda: [6, 3, 12], duration: 28 * 60 + 14, start: at(22, 41),
    comps: { ours: comp("Ornn", "Vi", "Ahri", "Jinx", "Thresh"), theirs: comp("Renekton", "LeeSin", "Syndra", "Kaisa", "Nautilus") },
    takeaways: ["**Clear on the way to a gank**, so a lane that isn't ready doesn't cost you any farm."],
    score: score(59, 58, 41, 71, 66, 55),
  },
  {
    id: "example-5",
    champion: "Amumu", foe: "Graves", win: false, kda: [2, 6, 7], duration: 31 * 60 + 40, start: at(21, 58),
    comps: { ours: comp("Malphite", "Amumu", "Orianna", "Caitlyn", "Lulu"), theirs: comp("Camille", "Graves", "Viktor", "Ezreal", "Karma") },
    takeaways: ["**Wait for the wave to bounce back.** Both bot lane ganks went in while it was at their tower."],
    score: score(29, 22, 34, 39, 30, 18),
  },
  {
    id: "example-4",
    champion: "Viego", foe: "Nocturne", win: true, kda: [11, 2, 6], duration: 26 * 60 + 5, start: at(21, 20),
    comps: { ours: comp("Shen", "Viego", "Lissandra", "Ashe", "Leona"), theirs: comp("Gwen", "Nocturne", "Zed", "Lucian", "Nami") },
    takeaways: ["**Set up for the second crab again.** You were there first, and had your ultimate before their jungler did."],
    score: score(64, 70, 49, 68, 61, 72),
  },
  {
    id: "example-3",
    champion: "Vi", foe: "Viego", win: true, kda: [9, 4, 8], duration: 25 * 60 + 2, start: at(20, 47),
    comps: { ours: comp("Gnar", "Vi", "Syndra", "Kaisa", "Rell"), theirs: comp("Sett", "Viego", "Yone", "Jhin", "Braum") },
    takeaways: ["**Hold Smite when Drake is about to spawn.** You used it on a camp 20 seconds before."],
    score: score(51, 61, 47, 64, 33, 45),
  },
  {
    id: "example-2",
    champion: "Viego", foe: "JarvanIV", win: false, kda: [5, 7, 4], duration: 33 * 60 + 51, start: at(20, 4),
    comps: { ours: comp("Jax", "Viego", "Akali", "Xayah", "Rakan"), theirs: comp("Aatrox", "JarvanIV", "Galio", "Jinx", "Lulu") },
    takeaways: ["**Know where their jungler is before you invade.** Two of your deaths were in their jungle, with no lane able to help."],
    score: score(35, 30, 44, 36, 41, 21),
  },
  {
    id: "example-1",
    champion: "Vi", foe: "Amumu", win: false, kda: [3, 5, 9], duration: 29 * 60 + 33, start: at(19, 25),
    comps: { ours: comp("Garen", "Vi", "Veigar", "Ezreal", "Karma"), theirs: comp("Mordekaiser", "Amumu", "Ahri", "MissFortune", "Leona") },
    takeaways: ["**Recall before Drake spawns, not during it.** You got back when it was already gone."],
    score: score(41, 40, 38, 47, 35, 42),
  },
]

export const madeUp: Player = {
  // Riot allows 5 characters in a tag, so nobody can be called this.
  id: { name: "Jungle Main", tag: "EXAMPLE" },
  region: "na",
  rank: { tier: "DIAMOND", division: "II", lp: 45, wins: 164, losses: 151 },
  updated: "2026-12-29T00:00:00Z",
  games,
  champions: [
    { id: "Vi", games: 3, wins: 2, kda: 47 / 12, csPerMinute: 5.6 },
    { id: "Viego", games: 2, wins: 1, kda: 26 / 9, csPerMinute: 6.1 },
    { id: "Amumu", games: 1, wins: 0, kda: 9 / 6, csPerMinute: 5.2 },
  ],
  habits: {
    games: games.length,
    better: [
      {
        title: "Slow to the bigger Smite",
        evidence: "Your Smite reached **1,000 damage** at **6:40** on average. The goal is **5:30**, right before the second crab.",
        instead: "**Put farm first.** Help a lane when you're already passing it.",
        read: { href: "/fundamentals#smite", label: "1,000 Smite by 5:30" },
      },
      {
        title: "Ganks into a pushed wave",
        evidence: "**5 of 9** early ganks went in while the wave was at their tower, and none of those got a kill.",
        instead: "Go when **the wave is on your side**. At their tower, wait for it to bounce back.",
        read: { href: "/fundamentals#ganking", label: "Gank where the wave helps you" },
      },
    ],
    good: [
      {
        title: "First to the second crab",
        evidence: "You took it in **4 of 6** games, and hit level 6 before their jungler in all four.",
        read: { href: "/fundamentals#second-crab", label: "Win the second crab" },
      },
    ],
  },
}
