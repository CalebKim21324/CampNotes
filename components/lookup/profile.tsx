import Champions from "@/components/lookup/champions"
import Habits from "@/components/lookup/habits"
import PlayerHero from "@/components/lookup/hero"
import Days from "@/components/review/days"
import { Averages } from "@/components/review/game-card"
import { habitsIntro } from "@/lib/lookup/habits"
import { playerPath } from "@/lib/lookup/id"
import type { Player } from "@/lib/lookup/types"

function Section({ title, intro, children }: { title: string; intro: string; children?: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl sm:text-[1.75rem]">{title}</h2>
      <p className="mt-2.5 max-w-xl text-gray-500">{intro}</p>
      {children && <div className="mt-8">{children}</div>}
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
  return (
    <article>
      <PlayerHero player={player} />
      <div className="mt-6">{note}</div>
      <div className="mt-14 space-y-20 sm:mt-16 sm:space-y-24">
        <Section title="Recent games" intro="Scored next to how Challenger junglers play. Open one for its full review.">
          <div className="space-y-10">
            <Averages games={games} />
            <Days games={games} hrefOf={(g) => `${page}/${g.id}`} heading="h3" />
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
