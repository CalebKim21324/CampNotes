import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { HomeGuides } from "@/components/guide-cards"
import Brush from "@/components/home/brush"
import HomeFundamentals from "@/components/home/fundamentals"
import Hero from "@/components/home/hero"
import STier from "@/components/home/s-tier"
import LookupField from "@/components/lookup/field"
import { PageTransition } from "@/components/motion"
import PlayersToWatch from "@/components/players-to-watch"
import RankEmblem, { rankName } from "@/components/rank-emblem"
import RisingStar from "@/components/rising-star"
import TierGap, { GapKey, type Gap } from "@/components/tier-gap"
import Updated from "@/components/updated"
import { archetypeOf } from "@/lib/archetypes"
import { SHOW_UNRELEASED } from "@/lib/drafts"
import { guidesLine } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"
import { peak } from "@/lib/owner"
import { getSlice } from "@/lib/pro"
import { getRising } from "@/lib/rising"
import { getSoloq, SOLOQ_REFRESH, soloq } from "@/lib/soloq"
import { TIERS } from "@/lib/tiers"
import { cn } from "@/lib/utils"
import night from "@/public/rift-night.webp"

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

export const metadata: Metadata = {
  ...pageMeta("Jungle tier lists and champion guides", "Jungle tier lists built on real games, plus guides and fundamentals from a jungler who climbed to Master."),
  title: { absolute: "Camp Notes" },
}

/** The way from a section to the page it's a taste of. */
const more =
  "press inline-flex h-12 shrink-0 items-center rounded-lg border bg-paper/60 px-6 text-sm font-medium text-gray-900 backdrop-blur transition-colors hover:bg-gray-100"

/** A section's title with a line under it, and what goes beside them on wide screens. */
function Head({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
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
const heading = "text-[1.75rem] leading-tight sm:text-4xl"

export default function Home() {
  const pro = getSlice("worlds")
  const top = (soloq ?? pro).champions
    .filter((c) => c.tier === "S")
    .slice(0, 6)
    .map(({ id, name, slug, winRate, pickRate, banRate }) => ({ id, name, slug, winRate, pickRate, banRate, archetype: archetypeOf(id) }))
  const gaps = biggestGaps()
  const rising = getRising()

  return (
    <PageTransition>
      {/* The scene and the S tier are one night, whichever theme is on. In light the page itself starts at the grass below them. */}
      <div className="bleed relative -mt-28 sm:-mt-32">
        <div className="dark bg-paper pb-24 text-ink dark:pb-4 sm:pb-36 dark:sm:pb-8">
          <Hero>
            <p className="settle mt-7 max-w-md text-base leading-relaxed text-white/85 [--d:90ms] sm:text-lg">
              Jungle tier lists built on real games, plus guides and fundamentals from a jungler who climbed to Master.
            </p>
            <div className="settle mt-8 flex flex-wrap justify-center gap-3 [--d:170ms]">
              <Link
                href="/tierlist"
                className="press flex h-12 items-center rounded-lg bg-white px-7 text-sm font-medium text-[#0b100d] transition-opacity hover:opacity-85"
              >
                See the tier list
              </Link>
              <Link
                href="/guides"
                className="press flex h-12 items-center rounded-lg border border-white/25 bg-black/35 px-7 text-sm font-medium text-white backdrop-blur-md transition-colors hover:bg-black/55"
              >
                Browse guides
              </Link>
            </div>
          </Hero>
          <section className="pt-10 sm:pt-12">
            <STier champions={top}>
              <h2 className={heading}>{soloq ? "S tier right now" : "S tier at Worlds 2026"}</h2>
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
        </div>
        <Brush className="dark:hidden" />
      </div>

      <div className="bleed space-y-24 pt-16 sm:space-y-32 sm:pt-24">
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
          <Head title="Guides from someone who plays them" text={guidesLine()}>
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
          <Head title="Jungle fundamentals" text="What to get right every game, whichever champion you play.">
            <Link href="/fundamentals" className={cn(more, "self-start sm:self-auto")}>
              Read the fundamentals
            </Link>
          </Head>
          <HomeFundamentals />
        </section>

        {SHOW_UNRELEASED && (
          <section className="wide">
            <div className="dark relative isolate overflow-hidden rounded-2xl bg-[#070c0d] px-6 py-9 text-ink sm:px-10 md:py-12">
              <Image src={night} alt="" sizes="1152px" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_72%] opacity-60" />
              <span className="absolute inset-0 -z-10 bg-gradient-to-r from-[#070c0d]/80 via-[#070c0d]/35 to-[#070c0d]/80" />
              <div className="grid grid-cols-1 items-center gap-x-10 gap-y-7 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.05fr)]">
                <RankEmblem tier="CHALLENGER" alt="" className="-my-8 w-44 max-lg:hidden" />
                <div>
                  <h2 className="text-2xl sm:text-[1.75rem]">Go back over your own games</h2>
                  <p className="mt-3 max-w-md text-gray-700">
                    Look yourself up: each jungle game scored next to how Challenger junglers play, with what to do next time.
                  </p>
                </div>
                <LookupField />
              </div>
            </div>
          </section>
        )}

        <section className="wide">
          <Head title="Best junglers to learn from" text="Pros and streamers worth watching, with the champions they play most." />
          <PlayersToWatch />
        </section>
      </div>
    </PageTransition>
  )
}
