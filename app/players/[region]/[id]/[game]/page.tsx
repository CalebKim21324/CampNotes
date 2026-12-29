import { cache } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import GameReview, { gameTitle } from "@/components/review/game-review"
import { isRegion, playerPath, riotIdFromPath, riotIdText } from "@/lib/lookup/id"
import { lookUpGame } from "@/lib/lookup/lookup"

type Props = PageProps<"/players/[region]/[id]/[game]">

const load = cache(async (region: string, player: string, game: string) => {
  const id = riotIdFromPath(player)
  const review = isRegion(region) && id ? await lookUpGame(region, id, game) : null
  return review && id && isRegion(region) ? { review, back: { href: playerPath(region, id), label: riotIdText(id) } } : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { region, id, game } = await params
  const found = await load(region, id, game)
  return { title: found ? gameTitle(found.review) : "Game review" }
}

/** One of a player's games in full. */
export default async function PlayerGamePage({ params }: Props) {
  const { region, id, game } = await params
  const found = await load(region, id, game)
  if (!found) notFound()
  return <GameReview {...found} />
}
