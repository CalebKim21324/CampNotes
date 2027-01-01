import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import ChampionHero from "@/components/champion-hero"
import JsonLd, { trail } from "@/components/json-ld"
import ItemIcon from "@/components/item-icon"
import { PageTransition } from "@/components/motion"
import Portrait from "@/components/portrait"
import ProBuild from "@/components/pro-build"
import SoloqBuild from "@/components/soloq-build"
import TierLetter from "@/components/tier-letter"
import { buttons, primary, secondary } from "@/lib/button"
import { championBySlug, championSlug, getChampion } from "@/lib/champions"
import { getGuide } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"
import { getSlice, recentGames } from "@/lib/pro"
import { roster } from "@/lib/roster"
import { getSoloq, soloq } from "@/lib/soloq"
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
  const atWorlds = worlds.champions.find((s) => s.id === c.id)

  // Solo queue leads. A champion pros played too little to rank gets no numbers here: a win rate from one game misleads.
  const top =
    solo && soloq
      ? { tier: solo.tier, line: `in ${soloq.region} solo queue`, stats: solo }
      : pro!.tier
        ? { tier: pro!.tier, line: `in pro play ${major.label.toLowerCase()}`, stats: pro }
        : { tier: null, stats: null, line: `Played in ${pro!.games} pro ${pro!.games === 1 ? "game" : "games"} ${major.label.toLowerCase()}` }

  // Solo queue next to pro play. Each row's name is on two lines, so the table fits a phone without squeezing it into four.
  const rows = [
    ...(soloq ? [{ label: "Solo queue", detail: `Patch ${soloq.patch}`, stats: solo && { ...solo, kda: null } }] : []),
    ...(atWorlds ? [{ label: "Pro play", detail: worlds.label, stats: atWorlds }] : []),
    { label: "Pro play", detail: major.label, stats: pro },
  ]

  return (
    <PageTransition id={c.id}>
      <>
        <JsonLd data={[trail(["Jungle tier list", solo ? "/tierlist/soloq" : "/tierlist/pro"], [c.name, `/champions/${championSlug(c.id)}`])]} />
        <ChampionHero id={c.id} name={c.name}>
          <p className="mt-1 text-sm text-gray-700 sm:mt-2 sm:text-lg">
            {top.tier && (
              <>
                <TierLetter tier={top.tier} className="mr-1 text-xl leading-none sm:text-2xl sm:leading-none" /> tier{" "}
              </>
            )}
            {top.line}
          </p>
          {top.stats && <TopStats s={top.stats} />}
          {guide && (
            <Link href={`/guides/${championSlug(c.id)}`} className={cn(primary, "mt-3 self-start max-sm:w-full sm:mt-6")}>
              See the {c.name} guide
            </Link>
          )}
        </ChampionHero>

        <SoloqBuild championId={c.id} name={c.name} />

        {pro && (
          <>
            <section className="mt-8 sm:mt-16">
              <h2 className="text-xl sm:text-2xl">{soloq ? "Solo queue vs pro play" : "Pro play"}</h2>
              <div className="mt-3 overflow-x-auto rounded-xl sm:mt-6 border bg-paper/70 px-4 backdrop-blur-[2px] sm:px-8">
                <table className="w-full text-left tabular-nums sm:min-w-[600px]">
                  <thead>
                    <tr className="border-b text-sm text-gray-500">
                      {["Where", "Tier", "Win rate", "Games", "Picked", "Banned", "KDA"].map((h, i) => (
                        <th key={h} scope="col" className={cn("py-2.5 pr-3 font-normal sm:py-4 sm:pr-4", i >= PHONE_COLUMNS && "max-sm:hidden")}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {rows.map(({ label, detail, stats }) => (
                      <tr key={`${label} ${detail}`}>
                        <th scope="row" className="py-2.5 pr-3 text-sm font-medium text-gray-900 sm:py-4 sm:pr-4">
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
            </section>

            <div className="mt-8 space-y-8 sm:mt-16 sm:space-y-16">
              <section>
                <h2 className="text-xl sm:text-2xl">Pro build</h2>
                <p className="mt-1 text-sm text-gray-500">
                  How often each item was finished, across {pro.games} {pro.games === 1 ? "game" : "games"}.
                </p>
                {pro.runes.length > 0 && (
                  <p className="mt-1 text-sm text-gray-500">
                    Keystone: {pro.runes.map((r) => `${r.name} (${Math.round((r.games / pro.games) * 100)}%)`).join(", ")}
                  </p>
                )}
                <ProBuild stats={pro} className="mt-6 grid gap-x-12 gap-y-4 space-y-0 md:grid-cols-2" />
              </section>
              <section>
                <h2 className="text-xl sm:text-2xl">Played most by</h2>
                <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] sm:gap-3">
                  {pro.players.map((p) => (
                    <li key={p.name} className="rounded-xl border bg-paper/70 px-3 py-2 sm:px-4 sm:py-3">
                      <span className="block truncate font-medium text-gray-900">{p.name}</span>
                      <span className="text-sm tabular-nums text-gray-500">
                        {p.games} {p.games === 1 ? "game" : "games"}, {Math.round((p.wins / p.games) * 100)}% WR
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="mt-8 sm:mt-16">
              <h2 className="text-xl sm:text-2xl">Latest pro games</h2>
              <ul className="mt-5 divide-y border-y">
                {games.map((g, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-5 gap-y-1.5 py-2.5 text-sm sm:gap-y-3 sm:py-4">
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

        <nav aria-label="Where to next" className={cn(buttons, "mt-10")}>
          {guide && (
            <Link href={`/guides/${championSlug(c.id)}`} className={primary}>
              See the {c.name} guide
            </Link>
          )}
          <Link href={solo ? "/tierlist/soloq" : "/tierlist/pro"} className={secondary}>
            Back to the tier list
          </Link>
        </nav>
      </>
    </PageTransition>
  )
}

/** The numbers behind the tier, under it in the hero. */
function TopStats({ s }: { s: Pick<RowStats, "winRate" | "pickRate" | "banRate" | "games"> }) {
  const stats = [
    { label: "Win rate", value: `${s.winRate.toFixed(1)}%` },
    { label: "Picked", value: `${s.pickRate.toFixed(1)}%` },
    { label: "Banned", value: `${s.banRate.toFixed(1)}%` },
    { label: "Games", value: s.games.toLocaleString("en-US") },
  ]
  return (
    <dl className="mt-3 flex gap-x-6 tabular-nums max-sm:justify-between max-sm:rounded-xl max-sm:border max-sm:bg-paper/60 max-sm:px-3.5 max-sm:py-2 sm:mt-5 sm:gap-x-10">
      {stats.map(({ label, value }) => (
        <div key={label}>
          <dt className="text-xs text-gray-600 sm:text-sm">{label}</dt>
          <dd className="font-display text-base font-semibold text-gray-900 sm:mt-0.5 sm:text-xl">{value}</dd>
        </div>
      ))}
    </dl>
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
    s.kda?.toFixed(1) ?? "–",
  ]
  return (
    <>
      <td
        className={cn(
          "py-2.5 pr-3 sm:py-4 sm:pr-4",
          !s.tier && "text-sm text-gray-500",
        )}
      >
        {s.tier ? (
          <TierLetter tier={s.tier} className="text-2xl leading-none" />
        ) : (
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
        <td key={i} className={cn("py-2.5 pr-3 text-gray-900 max-sm:text-sm sm:py-4 sm:pr-4", i + 2 >= PHONE_COLUMNS && "max-sm:hidden")}>
          {v}
        </td>
      ))}
    </>
  )
}
