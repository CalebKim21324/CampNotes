import type { Metadata } from "next"
import Link from "next/link"

import { PageTransition } from "@/components/motion"
import TierBoard, { type BoardSlice } from "@/components/tier-board"
import { getChampion } from "@/lib/champions"
import { about, day } from "@/lib/format"
import { getGuide } from "@/lib/guides"
import { getSlice, updated, type SliceKey } from "@/lib/pro"
import { soloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ queue: string }> }

const queues = [
  { slug: "soloq", label: "Solo queue" },
  { slug: "pro", label: "Pro play" },
]

export const dynamicParams = false
export const generateStaticParams = () => queues.map((q) => ({ queue: q.slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pro = (await params).queue === "pro"
  return {
    title: pro ? "Pro play jungle tier list" : "Solo queue jungle tier list",
    description: pro
      ? "Jungle champions ranked by pick, ban and win rates from Worlds 2026 and the major leagues."
      : "Jungle champions ranked from ranked solo queue games in North America.",
  }
}

const shared = (id: string) => ({ role: getChampion(id).tags[0], hasGuide: Boolean(getGuide(id)) })

/** Only what the board renders, so the client bundle doesn't carry the full data. */
function proSlice(key: SliceKey): BoardSlice {
  const s = getSlice(key)
  const patches = s.patches.length === 1 ? `patch ${s.patches[0]}` : `patches ${s.patches[0]} to ${s.patches.at(-1)}`
  return {
    key,
    label: s.label,
    caption: `${s.games} pro games from ${day(s.from)} to ${day(s.to)}, on ${patches}.`,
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
    caption: `${soloq.region}, ${soloq.rank}, patch ${soloq.patch}. From ${about(soloq.games)} ranked games.`,
    champions: soloq.champions.map(({ id, name, slug, tier, games, winRate, pickRate, banRate, presence }) => ({
      id, name, slug, tier, games, winRate, pickRate, banRate, presence,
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
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-6">
          <h1 className="text-4xl sm:text-6xl">Jungle tier list</h1>
          <nav aria-label="Queue" className="inline-flex rounded-lg border bg-paper/70 p-1 backdrop-blur">
            {queues.map((q) => (
              <Link
                key={q.slug}
                href={`/tierlist/${q.slug}`}
                aria-current={q.slug === queue ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center rounded px-5 text-sm transition-colors",
                  q.slug === queue ? "bg-brushink font-medium text-paper" : "text-gray-600 hover:text-gray-900",
                )}
              >
                {q.label}
              </Link>
            ))}
          </nav>
        </div>

        {queue === "pro" && <TierBoard key="pro" slices={[proSlice("worlds"), proSlice("all")]} decimals={0} />}
        {queue === "soloq" && solo && <TierBoard key="soloq" slices={[solo]} decimals={1} />}
        {queue === "soloq" && !solo && (
          <div className="mt-20 max-w-md">
            <h2 className="text-2xl">Solo queue isn&apos;t live yet</h2>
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
          <details className="mt-10 max-w-2xl text-sm leading-relaxed text-gray-600">
            <summary className="cursor-pointer font-medium text-gray-900">How tiers are decided</summary>
            {queue === "soloq" && soloq ? (
              <>
                <p className="mt-3">
                  Solo queue stats come from {soloq.region} ranked games, sampled from the{" "}
                  <a className={link} href={soloq.source}>
                    Riot API
                  </a>{" "}
                  several times a day. A game counts when at least half its players are Emerald or above, and a champion
                  is listed once 0.5% of games have it in the jungle.
                </p>
                <p className="mt-3">
                  The rating is modeled on LOL.PS&apos;s PS Score: win rate leads, popularity adds a little and bans
                  barely count, with small samples pulled toward 50%. Tiers come from how far a champion&apos;s rating sits above
                  or below the average listed jungler. Last updated {day(soloq.updated)}, {soloq.updated.slice(0, 4)}.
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
                  Data covers Worlds and the top leagues in every region. Last updated {day(updated)}, {updated.slice(0, 4)}.
                </p>
              </>
            )}
          </details>
        )}
      </>
    </PageTransition>
  )
}
