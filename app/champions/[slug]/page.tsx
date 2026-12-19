import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import ChampionHero from "@/components/champion-hero"
import ItemIcon from "@/components/item-icon"
import { PageTransition } from "@/components/motion"
import Portrait from "@/components/portrait"
import ProBuild from "@/components/pro-build"
import SoloqBuild from "@/components/soloq-build"
import Updated from "@/components/updated"
import { championBySlug, championSlug, getChampion } from "@/lib/champions"
import { getGuide } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"
import { getSlice, recentGames } from "@/lib/pro"
import { roster } from "@/lib/roster"
import { getSoloq, SOLOQ_REFRESH, soloq } from "@/lib/soloq"
import type { Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => roster.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = championBySlug((await params).slug)
  return pageMeta(
    `${c?.name} jungle stats and build`,
    `${c?.name} jungle in solo queue and pro play: tier, win rate, build and recent games.`,
  )
}

export default async function ChampionPage({ params }: Props) {
  const c = championBySlug((await params).slug)
  if (!c) notFound()
  const worlds = getSlice("worlds")
  const major = getSlice("all")
  const pro = major.champions.find((s) => s.id === c.id)
  const solo = getSoloq(c.id)
  if (!pro && !solo) notFound()
  const games = recentGames(c.id)
  const guide = getGuide(c.id)

  // Each row's name on two lines, so the table fits a phone without squeezing it into four.
  const rows = [
    ...(soloq ? [{ label: "Solo queue", detail: `Patch ${soloq.patch}`, stats: solo && { ...solo, kda: null } }] : []),
    { label: "Pro play", detail: worlds.label, stats: worlds.champions.find((s) => s.id === c.id) },
    { label: "Pro play", detail: major.label, stats: pro },
  ]

  return (
    <PageTransition id={c.id}>
      <>
        <ChampionHero id={c.id} name={c.name}>
          <p className="mt-3 text-lg text-gray-700">
            {solo && soloq
              ? `${solo.tier} tier in ${soloq.region} solo queue`
              : `Picked or banned in ${Math.round(pro!.presence)}% of pro games ${major.label.toLowerCase()}`}
          </p>
          {guide && (
            <Link
              href={`/guides/${championSlug(c.id)}`}
              className="press mt-6 inline-flex h-11 items-center self-start rounded-lg bg-gray-900 px-6 text-sm font-medium text-paper transition-opacity hover:opacity-85"
            >
              See the {c.name} guide
            </Link>
          )}
        </ChampionHero>

        <div className="overflow-x-auto rounded-xl border bg-paper/70 px-4 backdrop-blur-[2px] sm:px-8">
          <table className="w-full text-left tabular-nums sm:min-w-[600px]">
            <thead>
              <tr className="border-b text-sm text-gray-500">
                {["Where", "Tier", "Win rate", "Games", "Picked", "Banned", "KDA"].map((h, i) => (
                  <th key={h} scope="col" className={cn("py-4 pr-3 sm:pr-4 font-normal", i >= PHONE_COLUMNS && "max-sm:hidden")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(({ label, detail, stats }) => (
                <tr key={`${label} ${detail}`}>
                  <th scope="row" className="py-4 pr-3 sm:pr-4 text-sm font-medium text-gray-900">
                    {label}
                    <span className="block text-xs font-normal text-gray-500">{detail}</span>
                  </th>
                  {stats ? (
                    <StatCells s={stats} />
                  ) : (
                    <td colSpan={6} className="text-sm text-gray-500">
                      Not enough jungle games
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {soloq && <Updated at={soloq.updated} label="Solo queue updated" every={SOLOQ_REFRESH} className="mt-4" />}

        <SoloqBuild championId={c.id} name={c.name} />

        {pro && (
          <>
            <div className="mt-16 grid gap-14 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] md:gap-16">
              <section>
                <h2 className="text-2xl">Pro build</h2>
                <p className="mt-1 text-sm text-gray-500">
                  How often each item was finished, across {pro.games} {pro.games === 1 ? "game" : "games"}.
                </p>
                <ProBuild stats={pro} className="mt-6" />
              </section>
              <section>
                <h2 className="text-2xl">Played most by</h2>
                <ul className="mt-5 divide-y">
                  {pro.players.map((p) => (
                    <li key={p.name} className="flex items-baseline justify-between gap-4 py-3">
                      <span className="font-medium text-gray-900">{p.name}</span>
                      <span className="text-sm tabular-nums text-gray-500">
                        {p.games} {p.games === 1 ? "game" : "games"}, {Math.round((p.wins / p.games) * 100)}% WR
                      </span>
                    </li>
                  ))}
                </ul>
                {pro.runes.length > 0 && (
                  <p className="mt-6 text-sm text-gray-500">
                    Keystone: {pro.runes.map((r) => `${r.name} (${Math.round((r.games / pro.games) * 100)}%)`).join(", ")}
                  </p>
                )}
              </section>
            </div>

            <section className="mt-16">
              <h2 className="text-2xl">Latest pro games</h2>
              <ul className="mt-5 divide-y border-y">
                {games.map((g, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-5 gap-y-3 py-4 text-sm">
                    <span className={cn("w-10 font-medium", g.win ? "text-brushink" : "text-gray-500")}>
                      {g.win ? "Won" : "Lost"}
                    </span>
                    <span className="min-w-[9rem] flex-1">
                      <span className="block font-medium text-gray-900">{g.player}</span>
                      <span className="text-gray-500">
                        {g.team} vs {g.vs}
                      </span>
                    </span>
                    {g.enemy && (
                      <span className="flex w-36 items-center gap-2 text-gray-600">
                        <Portrait id={g.enemy} size={28} />
                        <span className="truncate">into {getChampion(g.enemy).name}</span>
                      </span>
                    )}
                    <span className="w-16 tabular-nums text-gray-600">{g.kda}</span>
                    <span className="flex w-[148px] gap-1">
                      {g.items.slice(0, 5).map((item) => (
                        <ItemIcon key={item.id} id={item.id} name={item.name} size={26} />
                      ))}
                    </span>
                    <span className="w-full text-gray-500 lg:w-44">{g.event}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </>
    </PageTransition>
  )
}

/** Phones show the first five columns (to Picked), so the table fits without scrolling sideways. */
const PHONE_COLUMNS = 5

interface RowStats {
  tier: Tier | null
  winRate: number
  games: number
  pickRate: number
  banRate: number
  kda: number | null
}

function StatCells({ s }: { s: RowStats }) {
  const cells = [
    `${s.winRate.toFixed(1)}%`,
    s.games.toLocaleString("en-US"),
    `${s.pickRate.toFixed(1)}%`,
    `${s.banRate.toFixed(1)}%`,
    s.kda?.toFixed(1) ?? "",
  ]
  return (
    <>
      <td
        className={cn(
          "py-4 pr-3 sm:pr-4",
          s.tier ? "font-display text-xl font-semibold" : "text-sm text-gray-500",
          s.tier === "S" && "text-brushink",
        )}
      >
        {s.tier ?? (
          <>
            {/* A dash on phones leaves the row names room; screen readers still hear "Unranked". */}
            <span aria-hidden="true" className="sm:hidden">
              –
            </span>
            <span className="max-sm:sr-only">Unranked</span>
          </>
        )}
      </td>
      {cells.map((v, i) => (
        <td key={i} className={cn("py-4 pr-3 sm:pr-4 text-gray-900", i + 2 >= PHONE_COLUMNS && "max-sm:hidden")}>
          {v}
        </td>
      ))}
    </>
  )
}
