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
import TierGap, { type Gap } from "@/components/tier-gap"
import Updated from "@/components/updated"
import { archetypeOf } from "@/lib/archetypes"
import { secondary } from "@/lib/button"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { guidesLine } from "@/lib/guides"
import { examplePath } from "@/lib/lookup/made-up"
import { peak } from "@/lib/owner"
import { getSlice } from "@/lib/pro"
import { getRising } from "@/lib/rising"
import { getSoloq, SOLOQ_REFRESH, soloq } from "@/lib/soloq"
import { TIERS } from "@/lib/tiers"
import { cn } from "@/lib/utils"

/** Junglers whose solo queue and pro tiers are furthest apart: the ones pros rate higher, and the ones solo queue does. */
function biggestGaps(): { pros: Gap[]; solo: Gap[] } {
  const all = getSlice("all")
    .champions.flatMap((c) => {
      const s = getSoloq(c.id)
      if (!c.tier || !s) return []
      // Above 0 when pros rate them higher
      const lead = TIERS.indexOf(s.tier) - TIERS.indexOf(c.tier)
      return lead ? [{ id: c.id, name: c.name, slug: c.slug, soloq: s.tier, pro: c.tier, drafted: c.presence, wins: s.winRate, lead, games: c.games }] : []
    })
    .sort((a, b) => Math.abs(b.lead) - Math.abs(a.lead) || b.games - a.games)
  return { pros: all.filter((c) => c.lead > 0).slice(0, 3), solo: all.filter((c) => c.lead < 0).slice(0, 3) }
}

/** A section's title with a line under it, and what goes beside them on wide screens. */
function Head({ title, text, children }: { title: React.ReactNode; text: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className={heading}>{title}</h2>
        <p className="mt-2.5 max-w-xl text-gray-600">{text}</p>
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
  const { pros, solo } = biggestGaps()
  const rising = getRising()

  return (
    <PageTransition>
      <div className="bleed space-y-16 sm:space-y-24">
        {hero}

        <section>
          <STier
            champions={top}
            more={
              <Link href="/tierlist" className={secondary}>
                See the full tier list
              </Link>
            }
          >
            <h2 className={heading}>
              <Gold>S tier</Gold> {soloq ? "right now" : "at Worlds 2026"}
            </h2>
            <p className="mt-2.5 text-gray-600">
              {soloq
                ? `The strongest junglers in ${soloq.region} solo queue, ${soloq.rank}, on patch ${soloq.patch}.`
                : `The junglers pros fought over most, across ${pro.games} games.`}
            </p>
            {soloq && <Updated at={soloq.updated} every={SOLOQ_REFRESH} className="mt-3" />}
          </STier>
        </section>

        {rising && (
          <section className="wide">
            <Head title="Rising star" text={rising.intro} />
            <RisingStar rising={rising} />
          </section>
        )}

        {soloq && pros.length > 0 && solo.length > 0 && (
          <section className="wide">
            <Head
              title={
                <>
                  Where pros and solo queue <Gold>disagree</Gold>
                </>
              }
              text="A top pick for pros can be a weak one in your games, and the other way around."
            >
              <Link href="/tierlist/pro" className={cn(secondary, "max-sm:hidden")}>
                See the pro tier list
              </Link>
            </Head>
            <div className="grid gap-x-6 gap-y-8 lg:grid-cols-2">
              <TierGap title="Pros rate them higher" gaps={pros} pro />
              <TierGap title="Solo queue rates them higher" gaps={solo} />
            </div>
            <p className="mt-4 text-xs text-gray-500">
              {getSlice("all").games} pro games since patch {getSlice("all").patches[0]}. Solo queue in {soloq.region}, {soloq.rank}, on patch {soloq.patch}.
            </p>
            <Link href="/tierlist/pro" className={cn(secondary, "mt-5 sm:hidden")}>
              See the pro tier list
            </Link>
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
              <RankEmblem tier={peak.tier} alt="" className="-my-3 w-20" />
              <span className="text-sm leading-snug">
                My peak
                <span className="block font-display text-base font-semibold tracking-tight text-gray-900">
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
            <Link href="/fundamentals" className={cn(secondary, "max-sm:hidden")}>
              Read the fundamentals
            </Link>
          </Head>
          <HomeFundamentals />
          <Link href="/fundamentals" className={cn(secondary, "mt-5 sm:hidden")}>
            Read the fundamentals
          </Link>
        </section>

        <section className="wide">
          <div className="rounded-2xl border bg-paper/70 px-5 py-6 sm:px-9 sm:py-8">
            <div
              className={cn(
                "grid grid-cols-1 items-center gap-x-9 gap-y-6",
                ON_THIS_COMPUTER ? "lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.05fr)]" : "sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[auto_minmax(0,1fr)_auto]",
              )}
            >
              <RankEmblem tier="CHALLENGER" alt="" className="-my-8 w-36 max-lg:hidden" />
              <div>
                <h2 className="text-xl leading-snug sm:text-2xl">Go back over your own games</h2>
                <p className="mt-2 max-w-md text-gray-600">
                  Look yourself up: each jungle game scored next to how Challenger junglers play, with what to do next time.
                  {!ON_THIS_COMPUTER && " It isn't open yet, because Riot has to approve Camp Notes first."}
                </p>
              </div>
              {ON_THIS_COMPUTER ? (
                <LookupField />
              ) : (
                <Link href={examplePath} className={cn(secondary, "justify-self-start")}>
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
            <p className="mt-2.5 text-gray-600">Pros and streamers worth watching, and what they&apos;ve won.</p>
          </PlayersToWatch>
          <p className="wide mt-4 text-xs text-gray-500">
            Pro headshots by the LCK and Riot Games, others from Leaguepedia and the streamers&apos; own channels. Titles from Leaguepedia.
          </p>
        </section>
      </div>
    </PageTransition>
  )
}
