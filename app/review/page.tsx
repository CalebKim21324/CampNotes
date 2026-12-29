import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getReviews } from "@/app/review/store"
import { PageTransition } from "@/components/motion"
import Days from "@/components/review/days"
import { Averages } from "@/components/review/game-card"

export const metadata: Metadata = { title: "Game reviews" }

/** Every reviewed game. Only in `pnpm dev`: see store.ts. */
export default async function ReviewsPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  const reviews = await getReviews()
  return (
    <PageTransition>
      <h1 className="text-[2rem] sm:text-[2.5rem]">Game reviews</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">
        Your ranked games next to how Challenger junglers play them. Only on this computer.
      </p>
      {reviews.length > 0 ? (
        <div className="mt-10 space-y-10">
          <Averages games={reviews} />
          <Days games={reviews} hrefOf={(r) => `/review/${r.id}`} />
        </div>
      ) : (
        <div className="mt-10 max-w-xl rounded-xl border-2 border-dashed border-gray-300 p-6">
          <p className="font-medium text-gray-900">No reviews yet</p>
          <p className="mt-1.5 leading-relaxed text-gray-600">
            Run <code className="rounded bg-gray-100 px-1.5 py-0.5 text-[0.9em] text-gray-900">pnpm coach:review</code> after a game, then
            come back here.
          </p>
        </div>
      )}
    </PageTransition>
  )
}
