import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { getReviews } from "@/app/review/store"
import { PageTransition } from "@/components/motion"
import { dayOf, daysAgo } from "@/components/review/format"
import GameCard, { Averages, averageScore } from "@/components/review/game-card"
import type { Review } from "@/components/review/types"

export const metadata: Metadata = { title: "Game reviews" }

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** A day's games with how the day went, since a bad run is easier to see across a sitting than in one game. */
function Day({ day, games }: { day: string; games: Review[] }) {
  const wins = games.filter((r) => r.win).length
  const score = averageScore(games)
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-sm tabular-nums text-gray-600">
        <h2 className="text-lg leading-snug">{dayOf(games[0].start).label}</h2>
        <p>{daysAgo(day)}</p>
        {/* A single game already says all this itself. */}
        {games.length > 1 && (
          <p>
            {count(wins, "win", "wins")}, {count(games.length - wins, "loss", "losses")}
          </p>
        )}
        {games.length > 1 && score !== null && <p>Average score {score}</p>}
      </div>
      <ul className="space-y-2">
        {games.map((r) => (
          <li key={r.id}>
            <GameCard game={r} href={`/review/${r.id}`} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Every reviewed game. Only in `pnpm dev`: see store.ts. */
export default async function ReviewsPage() {
  if (process.env.NODE_ENV !== "development") notFound()
  const reviews = await getReviews()
  const days = Map.groupBy(reviews, (r) => dayOf(r.start).key)
  return (
    <PageTransition>
      <h1 className="text-[2rem] sm:text-[2.5rem]">Game reviews</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">
        Your ranked games next to how Challenger junglers play them. Only on this computer.
      </p>
      {reviews.length > 0 ? (
        <div className="mt-10 space-y-10">
          <Averages games={reviews} />
          {[...days].map(([day, games]) => (
            <Day key={day} day={day} games={games} />
          ))}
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
