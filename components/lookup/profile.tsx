import Champions from "@/components/lookup/champions"
import Habits from "@/components/lookup/habits"
import PlayerHero from "@/components/lookup/hero"
import Days from "@/components/review/days"
import GameCard, { Averages } from "@/components/review/game-card"
import { habitsIntro } from "@/lib/lookup/habits"
import { playerPath } from "@/lib/lookup/id"
import { madeUp } from "@/lib/lookup/made-up"
import type { Player } from "@/lib/lookup/types"

function Section({ title, intro, children }: { title: string; intro: string; children?: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl sm:text-2xl">{title}</h2>
      <p className="mt-2.5 max-w-xl text-gray-500">{intro}</p>
      {children && <div className="mt-6 sm:mt-8">{children}</div>}
    </section>
  )
}

/**
 * A player's page. The games come first, since going back over them is what it's for: each opens its full review. Then
 * the champions, and last what the games add up to. `note` sits under the name.
 */
export default function Profile({ player, note }: { player: Player; note: React.ReactNode }) {
  const { games, champions, habits } = player
  const page = playerPath(player.region, player.id)
  const invented = player === madeUp
  return (
    <article>
      <PlayerHero player={player} />
      <div className="mt-6">{note}</div>
      <div className="mt-10 space-y-14 sm:mt-14 sm:space-y-20">
        <Section
          title="Recent games"
          intro={`Scored next to how Challenger junglers play. ${invented ? "In a real lookup, each one opens its full review." : "Open one for its full review."}`}
        >
          <div className="space-y-6 sm:space-y-8">
            <Averages games={games} />
            {invented ? (
              // Not under their days: these were never played.
              <ul className="space-y-2">
                {games.map((g) => (
                  <li key={g.id}>
                    <GameCard game={g} />
                  </li>
                ))}
              </ul>
            ) : (
              <Days games={games} hrefOf={(g) => `${page}/${g.id}`} heading="h3" />
            )}
          </div>
        </Section>
        {champions.length > 0 && (
          <Section title="Champions" intro={games.length === 1 ? "From the game above." : `From the ${games.length} games above.`}>
            <Champions champions={champions} />
          </Section>
        )}
        {habits.games > 0 && (
          <Section title="Habits" intro={habitsIntro(habits)}>
            {habits.better.length + habits.good.length + (habits.compared?.length ?? 0) > 0 && <Habits habits={habits} />}
          </Section>
        )}
      </div>
    </article>
  )
}
