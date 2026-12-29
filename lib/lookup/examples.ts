import type { Game } from "@/components/review/types"

/**
 * Up to three games that show how far scores can be apart. First the newest with a recording, since its review has the most
 * in it, then the best and the worst of the others, the newer one when two are as good or as bad.
 */
export function examplesOf(games: Game[]): Game[] {
  const lead = games.find((g) => g.video) ?? games[0]
  const others = games.filter((g) => g !== lead && g.score).sort((a, b) => b.score!.total - a.score!.total)
  const worst = others.find((g) => g.score!.total === others.at(-1)!.score!.total)
  return [...new Set([lead, others[0], worst])].filter((g) => g !== undefined)
}
