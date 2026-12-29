import type { Review } from "@/components/review/types"
import type { PlayerChampion } from "@/lib/lookup/types"

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0)

type Played = Pick<Review, "champion" | "win" | "kda" | "duration" | "curve">

/** The champions in these games, the most played first, and the one that won more when that's even. */
export function championsOf(games: Played[]): PlayerChampion[] {
  return [...Map.groupBy(games, (g) => g.champion)]
    .map(([id, played]) => {
      const [kills, deaths, assists] = [0, 1, 2].map((i) => sum(played.map((g) => g.kda[i])))
      return {
        id,
        games: played.length,
        wins: played.filter((g) => g.win).length,
        kda: (kills + assists) / Math.max(1, deaths),
        csPerMinute: sum(played.map((g) => g.curve.at(-1)?.cs ?? 0)) / (sum(played.map((g) => g.duration)) / 60),
      }
    })
    .sort((a, b) => b.games - a.games || b.wins - a.wins)
}
