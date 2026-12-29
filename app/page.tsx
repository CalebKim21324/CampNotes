import type { Metadata } from "next"
import Link from "next/link"

import { FundamentalsPreview } from "@/components/fundamentals"
import GuideCards from "@/components/guide-cards"
import JungleMap from "@/components/jungle-map"
import { PageTransition } from "@/components/motion"
import OneTrickCall from "@/components/one-trick-call"
import PlayersToWatch from "@/components/players-to-watch"
import RisingStar from "@/components/rising-star"
import STierRow from "@/components/s-tier-row"
import TierGap, { type Gap } from "@/components/tier-gap"
import Title from "@/components/title/eye"
import Updated from "@/components/updated"
import { guidesLine } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"
import { getSlice } from "@/lib/pro"
import { getRising } from "@/lib/rising"
import { getSoloq, SOLOQ_REFRESH, soloq } from "@/lib/soloq"
import { TIERS } from "@/lib/tiers"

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
}

export const metadata: Metadata = {
  ...pageMeta("Jungle tier lists and champion guides", "Jungle tier lists built on real games, and champion guides from a jungler who climbed to Master."),
  title: { absolute: "Camp Notes" },
}

export default function Home() {
  const pro = getSlice("worlds")
  const top = (soloq ?? pro).champions.filter((c) => c.tier === "S").slice(0, 5)
  const gaps = biggestGaps()
  const rising = getRising()

  return (
    <PageTransition>
      <div className="space-y-24 sm:space-y-36">
        <section className="grid items-center gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-10 lg:-mr-10">
          <div>
            <h1>
              <span className="sr-only">Camp Notes</span>
              <Title className="w-64 sm:w-72 lg:w-[23rem]" />
            </h1>
            <p className="settle mt-8 max-w-sm text-base leading-relaxed text-gray-600 [--d:90ms]">
              Jungle tier lists built on real games, and champion guides from a jungler who climbed to Master.
            </p>
            <div className="settle mt-8 flex flex-wrap gap-3 [--d:170ms]">
              <Link
                href="/tierlist"
                className="press flex h-12 items-center rounded-lg bg-gray-900 px-7 text-sm font-medium text-paper transition-opacity hover:opacity-85"
              >
                See the tier list
              </Link>
              <Link
                href="/guides"
                className="press flex h-12 items-center rounded-lg border bg-paper/60 px-7 text-sm font-medium text-gray-900 backdrop-blur transition-colors hover:bg-gray-100"
              >
                Browse guides
              </Link>
            </div>
          </div>
          <div className="settle [--d:130ms]">
            <JungleMap />
          </div>
        </section>

        <section>
          <h2 className="text-2xl sm:text-[1.75rem]">{soloq ? "S tier right now" : "S tier at Worlds 2026"}</h2>
          <div className="mb-9 mt-3">
            <p className="max-w-xl text-gray-500">
              {soloq
                ? `The strongest junglers in ${soloq.region} solo queue, ${soloq.rank}, on patch ${soloq.patch}.`
                : `The junglers pros fought over most, across ${pro.games} games.`}
            </p>
            {soloq && <Updated at={soloq.updated} every={SOLOQ_REFRESH} className="mt-3" />}
          </div>
          <STierRow champions={top} />
        </section>

        {/* Right after the tier list, in the same order as the two buttons above. */}
        <section>
          <h2 className="text-2xl sm:text-[1.75rem]">Guides from someone who plays them</h2>
          <p className="mb-10 mt-3 max-w-xl text-gray-500">
            {guidesLine()}
          </p>
          <GuideCards />
          <OneTrickCall />
        </section>

        {rising && (
          <section>
            <h2 className="text-2xl sm:text-[1.75rem]">Rising star</h2>
            <p className="mb-9 mt-3 max-w-xl text-gray-500">
              {rising.intro}
            </p>
            <RisingStar rising={rising} />
          </section>
        )}

        {gaps.length > 0 && (
          <section>
            <h2 className="text-2xl sm:text-[1.75rem]">Where pros and solo queue disagree</h2>
            <p className="mb-9 mt-3 max-w-xl text-gray-500">
              The junglers whose tier changes most between the two.
            </p>
            <TierGap gaps={gaps} />
          </section>
        )}

        <section>
          <h2 className="text-2xl sm:text-[1.75rem]">Jungle fundamentals</h2>
          <p className="mb-10 mt-3 max-w-xl text-gray-500">What to get right every game, whichever champion you play.</p>
          <FundamentalsPreview />
          <Link
            href="/fundamentals"
            className="press mt-8 inline-flex h-12 items-center rounded-lg border bg-paper/60 px-7 text-sm font-medium text-gray-900 backdrop-blur transition-colors hover:bg-gray-100"
          >
            Read the fundamentals
          </Link>
        </section>

        <section>
          <h2 className="text-2xl sm:text-[1.75rem]">Best junglers to learn from</h2>
          <p className="mb-9 mt-3 max-w-xl text-gray-500">Pros and streamers worth watching, with the champions they play most.</p>
          <PlayersToWatch />
        </section>
      </div>
    </PageTransition>
  )
}
