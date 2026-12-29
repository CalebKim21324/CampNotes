import { dayOf, daysAgo } from "@/components/review/format"
import GameCard, { averageScore } from "@/components/review/game-card"
import type { Game } from "@/components/review/types"

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

interface Props {
  games: Game[]
  /** The page about one game, if there is one. */
  hrefOf?: (game: Game) => string
  /** One level under the heading above the list. */
  heading?: "h2" | "h3"
}

/** A day's games with how the day went, since a bad run is easier to see across a sitting than in one game. */
function Day({ day, games, hrefOf, heading: Heading = "h2" }: { day: string } & Props) {
  const wins = games.filter((r) => r.win).length
  const score = averageScore(games)
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-0.5 text-sm tabular-nums text-gray-600">
        <Heading className="text-lg leading-snug">{dayOf(games[0].start).label}</Heading>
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
            <GameCard game={r} href={hrefOf?.(r)} />
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Games under the day they were played, in the order they come. */
export default function Days({ games, ...props }: Props) {
  const days = Map.groupBy(games, (r) => dayOf(r.start).key)
  return [...days].map(([day, list]) => <Day key={day} day={day} games={list} {...props} />)
}
