import type { Metadata } from "next"
import Link from "next/link"

import { PageTransition } from "@/components/motion"
import TierBoard, { type BoardSlice } from "@/components/tier-board"
import TierQueue, { queues } from "@/components/tier-queue"
import Updated from "@/components/updated"
import { archetypeOf } from "@/lib/archetypes"
import { day } from "@/lib/format"
import { getGuide } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"
import { getSlice, updated, type SliceKey } from "@/lib/pro"
import { SOLOQ_REFRESH, soloq } from "@/lib/soloq"

type Props = { params: Promise<{ queue: string }> }

export const dynamicParams = false
export const generateStaticParams = () => queues.map((q) => ({ queue: q.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pro = (await params).queue === "pro"
  return pageMeta(
    pro ? "Pro play jungle tier list" : "Solo queue jungle tier list",
    pro
      ? "Jungle champions ranked by pick, ban and win rates from Worlds 2026 and the major leagues."
      : "Jungle champions ranked from ranked solo queue games in North America.",
  )
}

const shared = (id: string) => ({ archetype: archetypeOf(id), hasGuide: Boolean(getGuide(id)) })

/** Only what the board renders, so the client bundle doesn't carry the full data. */
function proSlice(key: SliceKey): BoardSlice {
  const s = getSlice(key)
  const patches = s.patches.length === 1 ? `patch ${s.patches[0]}` : `patches ${s.patches[0]} to ${s.patches.at(-1)}`
  return {
    key,
    label: s.label,
    caption: `${s.games} pro games, ${day(s.from)} to ${day(s.to)}, ${patches}.`,
    champions: s.champions.flatMap((c) =>
      c.tier
        ? {
            id: c.id,
            name: c.name,
            slug: c.slug,
            tier: c.tier,
            games: c.games,
            winRate: c.winRate,
            pickRate: c.pickRate,
            banRate: c.banRate,
            presence: c.presence,
            items: c.items.slice(0, 3).map(({ id, name }) => ({ id, name })),
            ...shared(c.id),
          }
        : [],
    ),
  }
}

const soloqSlice = (): BoardSlice | null =>
  soloq && {
    key: "soloq",
    label: "Solo queue",
    lastPatch: soloq.lastPatch,
    caption: `${soloq.games.toLocaleString("en-US")} games in ${soloq.region}, ${soloq.rank}, patch ${soloq.patch}.`,
    champions: soloq.champions.map(({ id, name, slug, tier, lastTier, games, winRate, pickRate, banRate, presence }) => ({
      id, name, slug, tier, lastTier, games, winRate, pickRate, banRate, presence,
      ...shared(id),
    })),
  }

const link = "underline underline-offset-2 hover:text-gray-900"

export default async function TierListPage({ params }: Props) {
  const { queue } = await params
  const solo = soloqSlice()

  return (
    <PageTransition id={queue}>
      <>
        <h1 className="text-[1.625rem] sm:text-[2rem]">Jungle tier list</h1>
        {queue === "soloq" && soloq && <Updated at={soloq.updated} every={SOLOQ_REFRESH} className="mt-2.5 sm:mt-3.5" />}
        {queue === "pro" && <Updated at={updated} className="mt-2.5 sm:mt-3.5" />}

        {queue === "pro" && (
          <TierBoard key="pro" slices={[proSlice("worlds"), proSlice("all")]} decimals={0} queue={<TierQueue queue={queue} />} />
        )}
        {queue === "soloq" && solo && <TierBoard key="soloq" slices={[solo]} decimals={1} queue={<TierQueue queue={queue} />} />}
        {queue === "soloq" && !solo && (
          <div className="mt-8 max-w-md">
            <TierQueue queue={queue} />
            <h2 className="mt-16 text-2xl">Solo queue isn&apos;t live yet</h2>
            <p className="mt-3 leading-relaxed text-gray-600">Until it is, the pro play list is the one to use.</p>
            <Link
              href="/tierlist/pro"
              className="mt-6 inline-flex h-10 items-center rounded-lg border px-5 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
            >
              See pro play
            </Link>
          </div>
        )}

        {(queue === "pro" || soloq) && (
          <details className="mt-7 max-w-2xl text-sm leading-relaxed text-gray-600 sm:mt-9">
            <summary className="cursor-pointer py-2 font-medium text-gray-900">How tiers are decided</summary>
            {queue === "soloq" && soloq ? (
              <>
                <p className="mt-3">
                  Solo queue stats come from {soloq.region} ranked games, sampled from the{" "}
                  <a className={link} href={soloq.source}>
                    Riot API
                  </a>{" "}
                  around the clock, with new games every {SOLOQ_REFRESH}. A game counts when at least half its players are Emerald or above, and a champion
                  is listed once 0.5% of games have it in the jungle.
                  {soloq.from && soloq.to && ` The games on this page were played from ${day(soloq.from)} to ${day(soloq.to)}.`}
                </p>
                <p className="mt-3">
                  The rating is modeled on LOL.PS&apos;s PS Score: win rate leads, popularity adds a little and bans
                  barely count, with small samples pulled toward 50%. Tiers come from how far a champion&apos;s rating sits above
                  or below the average listed jungler.
                </p>
              </>
            ) : (
              <>
                <p className="mt-3">
                  Pros show what they fear in draft, so the rating starts from how often a champion was picked jungle or
                  banned. Win rate then moves it up or down, with small samples pulled toward 50% so a few games can&apos;t
                  swing it. Champions need at least 3 jungle games, and have to be played jungle at least a quarter of the
                  time.
                </p>
                <p className="mt-3">
                  Data covers Worlds and the top leagues in every region.
                </p>
              </>
            )}
            <p className="mt-3">
              The green border around a champion shows how often it&apos;s picked or banned. It closes all the way around at 100% of games.
            </p>
          </details>
        )}
      </>
    </PageTransition>
  )
}
