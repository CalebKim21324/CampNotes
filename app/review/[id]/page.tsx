import type { Metadata } from "next"
import { notFound } from "next/navigation"

import GameReview, { gameTitle } from "@/components/review/game-review"
import { getReview } from "@/lib/reviews"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const review = await getReview((await params).id)
  return { title: review ? gameTitle(review) : "Game review" }
}

export default async function ReviewPage({ params }: Props) {
  const review = await getReview((await params).id)
  if (!review) notFound()
  return <GameReview review={review} back={{ href: "/review", label: "All reviews" }} />
}
