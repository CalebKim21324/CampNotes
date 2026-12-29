import Link from "next/link"

import Gold from "@/components/gold"
import { HomeGuides } from "@/components/guide-cards"
import HomeFundamentals from "@/components/home/fundamentals"
import STier from "@/components/home/s-tier"
import LookupField from "@/components/lookup/field"
import { PageTransition } from "@/components/motion"
import PlayersToWatch from "@/components/players-to-watch"
import RankEmblem, { rankName } from "@/components/rank-emblem"
import RisingStar from "@/components/rising-star"
import TierGap, { GapKey, type Gap } from "@/components/tier-gap"
import Updated from "@/components/updated"
import { archetypeOf } from "@/lib/archetypes"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { guidesLine } from "@/lib/guides"
import { examplePath } from "@/lib/lookup/made-up"
import { peak } from "@/lib/owner"
import { getSlice } from "@/lib/pro"
import { getRising } from "@/lib/rising"
import { getSoloq, SOLOQ_REFRESH, soloq } from "@/lib/soloq"
import { TIERS } from "@/lib/tiers"
import { cn } from "@/lib/utils"

/** Champions whose solo queue and pro tiers are furthest apart. */
function biggestGaps(): Gap[] {
  return getSlice("all")
    .champions.flatMap((c) => {
      const solo = getSoloq(c.id)
      if (!c.tier || !solo) return []
      const distance = Math.abs(TIERS.indexOf(c.tier) - TIERS.indexOf(solo.tier))
      return distance > 1 ? [{ id: c.id, name: c.name, slug: c.slug, soloq: solo.tier, pro: c.tier, distance, games: c.games }] : []
    })
    .sort((a, b) => b.distance - a.distance || b.games - a.games)
    .slice(0, 6)
    // The ones pros rate higher stand together, before the ones solo queue does.
    .sort((a, b) => Number(TIERS.indexOf(a.pro) > TIERS.indexOf(a.soloq)) - Number(TIERS.indexOf(b.pro) > TIERS.indexOf(b.soloq)))
}

/** The way from a section to the page it's a taste of. */
const more =
  "press inline-flex h-12 shrink-0 items-center rounded-lg border bg-paper/60 px-6 text-sm font-medium text-gray-900 backdrop-blur transition-colors hover:bg-gray-100"

/** A section's title with a line under it, and what goes beside them on wide screens. */
function Head({ title, text, children }: { title: React.ReactNode; text: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-6 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className={heading}>{title}</h2>
        <p className="mt-3 max-w-xl text-gray-600">{text}</p>
      </div>
      {children}
    </div>
  )
}
const heading = "text-2xl leading-tight sm:text-[1.75rem]"

/** The homepage under its hero. */
export default function HomePage({ hero }: { hero: React.ReactNode }) {
  const pro = getSlice("worlds")
  const top = (soloq ?? pro).champions
    .filter((c) => c.tier === "S")
    .slice(0, 6)
    .map(({ id, name, slug, winRate, pickRate, banRate }) => ({ id, name, slug, winRate, pickRate, banRate, archetype: archetypeOf(id) }))
  const gaps = biggestGaps()
  const rising = getRising()

  return (
    <PageTransition>
      <div className="bleed space-y-20 sm:space-y-28">
        {hero}

        <section>
          <STier champions={top}>
            <h2 className={heading}>
              <Gold>S tier</Gold> {soloq ? "right now" : "at Worlds 2026"}
            </h2>
            <p className="mt-3 text-gray-600">
              {soloq
                ? `The strongest junglers in ${soloq.region} solo queue, ${soloq.rank}, on patch ${soloq.patch}.`
                : `The junglers pros fought over most, across ${pro.games} games.`}
            </p>
            {soloq && <Updated at={soloq.updated} every={SOLOQ_REFRESH} className="mt-3" />}
            <Link href="/tierlist" className={cn(more, "mt-6")}>
              See the full tier list
            </Link>
          </STier>
        </section>

        {rising && (
          <section className="wide">
            <Head title="Rising star" text={rising.intro} />
            <RisingStar rising={rising} />
          </section>
        )}

        {gaps.length > 0 && (
          <section className="wide grid items-center gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
            <div>
              <h2 className={heading}>Where pros and solo queue disagree</h2>
              <p className="mt-3 max-w-xl text-gray-600">The junglers whose tier changes most between the two.</p>
              <GapKey className="mt-6" />
              <Link href="/tierlist/pro" className={cn(more, "mt-7")}>
                See the pro tier list
              </Link>
            </div>
            <TierGap gaps={gaps} />
          </section>
        )}

        <section className="wide">
          <Head
            title={
              <>
                <Gold>Guides</Gold> from someone who plays them
              </>
            }
            text={guidesLine()}
          >
            <p className="flex items-center gap-3 text-gray-600">
              <RankEmblem tier={peak.tier} alt="" className="-my-4 w-24" />
              <span className="leading-snug">
                My peak
                <span className="block font-display text-lg font-semibold tracking-tight text-gray-900">
                  {rankName(peak.tier)}, {peak.lp} LP
                </span>
              </span>
            </p>
          </Head>
          <HomeGuides />
        </section>

        <section className="wide">
          <Head
            title={
              <>
                Jungle <Gold>fundamentals</Gold>
              </>
            }
            text="What to get right every game, whichever champion you play."
          >
            <Link href="/fundamentals" className={cn(more, "self-start sm:self-auto")}>
              Read the fundamentals
            </Link>
          </Head>
          <HomeFundamentals />
        </section>

        <section className="wide">
          <div className="rounded-2xl border bg-paper/70 px-6 py-9 sm:px-10">
            <div
              className={cn(
                "grid grid-cols-1 items-center gap-x-10 gap-y-7",
                ON_THIS_COMPUTER ? "lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.05fr)]" : "sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[auto_minmax(0,1fr)_auto]",
              )}
            >
              <RankEmblem tier="CHALLENGER" alt="" className="-my-8 w-44 max-lg:hidden" />
              <div>
                <h2 className="text-xl sm:text-2xl">Go back over your own games</h2>
                <p className="mt-3 max-w-md text-gray-600">
                  Look yourself up: each jungle game scored next to how Challenger junglers play, with what to do next time.
                  {!ON_THIS_COMPUTER && " It isn't open yet, because Riot has to approve Camp Notes first."}
                </p>
              </div>
              {ON_THIS_COMPUTER ? (
                <LookupField />
              ) : (
                <Link href={examplePath} className={cn(more, "justify-self-start")}>
                  See an example
                </Link>
              )}
            </div>
          </div>
        </section>

        <section>
          <PlayersToWatch>
            <h2 className={heading}>
              <Gold>Best junglers</Gold> to learn from
            </h2>
            <p className="mt-3 text-gray-600">Pros and streamers worth watching, and what they&apos;ve won.</p>
          </PlayersToWatch>
          <p className="wide mt-6 text-xs text-gray-500">
            Pro headshots by the LCK and Riot Games, others from Leaguepedia and the streamers&apos; own channels. Titles from Leaguepedia.
          </p>
        </section>
      </div>
    </PageTransition>
  )
}
