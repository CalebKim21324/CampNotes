import Champions from "@/components/lookup/champions"
import Habits from "@/components/lookup/habits"
import PlayerHero from "@/components/lookup/hero"
import Days from "@/components/review/days"
import { Averages } from "@/components/review/game-card"
import type { Player } from "@/lib/lookup/types"

function Section({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl sm:text-[1.75rem]">{title}</h2>
      <p className="mb-8 mt-2.5 max-w-xl text-gray-500">{intro}</p>
      {children}
    </section>
  )
}

/** A player's page: what to change and what to keep, then the champions and the games behind it. `note` sits under the name. */
export default function Profile({ player, note }: { player: Player; note: React.ReactNode }) {
  const { habits, champions, games } = player
  return (
    <article>
      <PlayerHero player={player} />
      <div className="mt-6">{note}</div>
      <div className="mt-14 space-y-20 sm:mt-16 sm:space-y-24">
        {habits.better.length + habits.good.length > 0 && (
          <Section title="Habits" intro={`What keeps coming back in the last ${games.length} ranked jungle games.`}>
            <Habits habits={habits} />
          </Section>
        )}
        {champions.length > 0 && (
          <Section title="Champions" intro="Most played in the jungle this season.">
            <Champions champions={champions} />
          </Section>
        )}
        <Section title="Recent games" intro="Each one scored next to how Challenger junglers play.">
          <div className="space-y-10">
            <Averages games={games} />
            <Days games={games} heading="h3" />
          </div>
        </Section>
      </div>
    </article>
  )
}
