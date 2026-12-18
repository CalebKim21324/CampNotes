import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { PageTransition, SplashArt } from "@/components/motion"
import RankEmblem, { RANK_TIERS, rankName } from "@/components/rank-emblem"
import { championSlug, getChampion } from "@/lib/champions"
import { climbedOn, OPGG_URL, owner, PORTFOLIO_URL } from "@/lib/owner"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "About",
  description: "Who writes Camp Notes and who it's for: jungle tier lists and champion guides by a Master jungler.",
}

/**
 * Caleb's climb, from his portfolio. Step heights rise with the rank; Emerald is twice as wide because he spent
 * two years there. `tint` is the step's green, stronger as it climbs.
 */
const CLIMB = [
  { tier: "BRONZE", when: "2022", note: "Where I started", height: 84, tint: 0.12 },
  { tier: "GOLD", when: "2022", height: 128, tint: 0.18 },
  { tier: "EMERALD", when: "2023 to 2024", note: "Two years on the plateau", height: 172, tint: 0.26, wide: true },
  { tier: "DIAMOND", when: "2025", height: 216, tint: 0.36 },
  { tier: "MASTER", when: "2025 to now", note: `Peak ${owner.peakLp} LP`, height: 264, goal: true },
]

const masteryPoints = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : `${Math.round(n / 1e3)}K`)
const longDate = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" })

const button = "press inline-flex h-12 items-center rounded-lg px-7 text-sm font-medium"

/** A dark banner like the champion pages': who Caleb is, his rank with its emblem, and his photo. */
function Banner() {
  const rank = owner.rank
  const games = rank ? rank.wins + rank.losses : 0
  const winRate = rank && games ? Math.round((rank.wins / games) * 100) : 0
  return (
    <div className="relative -mt-28 sm:-mt-32">
      <div
        className="absolute left-1/2 top-0 h-full w-screen -translate-x-1/2 overflow-hidden rounded-b-xl bg-[#090c0a] dark:rounded-none dark:bg-transparent"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(55%_70%_at_78%_38%,rgb(118_178_86/0.2),transparent_72%)]" />
      </div>
      <header className="dark relative grid items-end gap-10 pb-12 pt-32 sm:pb-16 sm:pt-40 md:grid-cols-[minmax(0,1fr)_260px] md:gap-14 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div>
          <h1 className="settle text-5xl leading-[1.02] tracking-tighter sm:text-7xl">Hi, I&apos;m Caleb.</h1>
          <p className="settle mt-5 max-w-lg text-lg leading-relaxed text-gray-700 [--d:90ms]">
            I&apos;m a Master jungler on NA, and I made Camp Notes to help other junglers climb: tier lists built on real
            games, and guides for the champions I play.
          </p>

          {rank && (
            <div className="settle mt-8 flex items-center gap-4 sm:gap-5 [--d:150ms]">
              <RankEmblem tier={rank.tier} alt="" className="-my-3 -ml-2 w-28 shrink-0 drop-shadow-[0_12px_28px_rgb(0_0_0/0.55)] sm:w-36" />
              <div>
                <p className="font-display text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                  {rankName(rank.tier)}
                  {rank.division && ` ${rank.division}`} <span className="tabular-nums">{rank.lp} LP</span>
                </p>
                <p className="mt-1.5 text-sm tabular-nums text-gray-700">
                  Peak {owner.peakLp} LP. {rank.wins}W {rank.losses}L this season, {winRate}% won.
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  {owner.riotId}, {owner.region} solo queue. Updated {longDate(owner.updated)}.
                </p>
              </div>
            </div>
          )}

          <div className="settle mt-8 flex flex-wrap gap-3 [--d:200ms]">
            <a href={OPGG_URL} className={cn(button, "bg-gray-900 text-paper hover:opacity-85")}>
              OP.GG profile
            </a>
            <a href={PORTFOLIO_URL} className={cn(button, "border border-gray-300 text-gray-900 hover:bg-gray-100")}>
              Portfolio
            </a>
          </div>
        </div>

        {/* Framed like the champion cards on the guides page. */}
        <div className="settle w-44 max-md:order-first sm:w-52 md:w-full [--d:60ms]">
          <span className="block rounded-xl border-2 border-brush/60 p-1.5">
            <span className="relative block aspect-[4/5] overflow-hidden rounded-md border border-brush/40 bg-gray-100">
              <Image src="/caleb.jpg" alt="Caleb Kim" fill priority sizes="(min-width: 768px) 290px, 208px" className="object-cover object-[58%_40%]" />
            </span>
          </span>
        </div>
      </header>
    </div>
  )
}

/** Iron to Diamond is who the site is for; Master is where it's headed. The emblems grow as they climb. */
function WhoItsFor() {
  const tiers = RANK_TIERS.slice(0, 8)
  return (
    <section>
      <h2 className="text-3xl sm:text-4xl">Who it&apos;s for</h2>
      <p className="mt-3 max-w-xl text-gray-500">
        Any jungler who wants to climb to Master: whether you just started jungling, or you&apos;re somewhere between
        Platinum and Diamond.
      </p>
      <div className="mt-10 grid grid-cols-8 items-end gap-x-1 sm:gap-x-3">
        {tiers.map((t, i) => {
          const goal = i === tiers.length - 1
          return (
            <div key={t} className="relative flex flex-col items-center">
              {goal && (
                <span
                  className="absolute inset-x-0 top-1/3 aspect-square -translate-y-1/2 bg-[radial-gradient(closest-side,rgb(var(--brush)/0.3),transparent)]"
                  aria-hidden="true"
                />
              )}
              <RankEmblem tier={t} className="relative w-full" />
              <span className={cn("mt-2 hidden text-sm sm:block", goal ? "font-semibold text-gray-900" : "text-gray-500")}>
                {rankName(t)}
              </span>
            </div>
          )
        })}
        <span className="col-span-7 mt-4 flex items-center gap-3 text-xs text-gray-500 sm:text-sm">
          <span className="h-px flex-1 bg-gray-300" />
          <span className="whitespace-nowrap">Who Camp Notes is for</span>
          <span className="h-px flex-1 bg-gray-300" />
        </span>
        <span className="mt-4 whitespace-nowrap text-center text-xs font-semibold text-gray-900 sm:text-sm">The goal</span>
      </div>
      <p className="mt-10 max-w-xl text-sm leading-relaxed text-gray-500">
        Already Master or higher? It can still help, but you probably know most of it already.
      </p>
    </section>
  )
}

/** The climb as a staircase: each step a rank, its emblem standing on it. */
function Climb() {
  return (
    <section>
      <h2 className="text-3xl sm:text-4xl">Bronze to Master</h2>
      <p className="mt-3 max-w-xl text-gray-500">
        I started ranked in 2022 and climbed to Master in about three years, strictly as a jungler, mostly on Wukong.
        For now I&apos;m focused on holding Master.
      </p>
      {/* Five even steps on phones; from sm up, Emerald takes two columns for its two years. */}
      <ol className="stairs mt-12 grid grid-cols-5 items-end gap-1.5 sm:grid-cols-6 sm:gap-3">
        {CLIMB.map((s, i) => (
          <li
            key={s.tier}
            className={cn("flex flex-col items-center", s.wide && "sm:col-span-2")}
            style={{ "--i": i } as React.CSSProperties}
          >
            <RankEmblem tier={s.tier} alt="" className="stair-emblem mb-1 w-full max-w-[132px]" />
            <div
              className={cn(
                "stair-step flex h-[calc(var(--h)*0.62)] w-full flex-col justify-end rounded-t-[6px] px-1.5 pb-2.5 sm:h-[var(--h)] sm:px-4 sm:pb-4",
                // The top step is solid: near-black in light mode, deep green in dark mode.
                s.goal
                  ? "bg-gray-900 text-paper dark:bg-brush/45 dark:text-gray-900"
                  : "text-gray-900 shadow-[inset_0_2px_0_rgb(var(--brush)/0.55)]",
              )}
              style={{ "--h": `${s.height}px`, background: s.goal ? undefined : `rgb(var(--brush) / ${s.tint})` } as React.CSSProperties}
            >
              <span className="font-display text-[12px] font-bold tracking-tight sm:text-xl">{rankName(s.tier)}</span>
              <span className={cn("text-[10px] leading-tight tabular-nums sm:text-sm", s.goal ? "text-paper/75 dark:text-gray-700" : "text-gray-600")}>
                {s.when}
              </span>
              {s.note && (
                <span className={cn("mt-1 hidden text-xs leading-snug sm:block", s.goal ? "text-paper/75 dark:text-gray-700" : "text-gray-600")}>
                  {s.note}
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default function AboutPage() {
  return (
    <PageTransition>
      <article>
        <Banner />
        <div className="mt-20 space-y-24 sm:mt-28 sm:space-y-32">
          <WhoItsFor />

          <section>
            <h2 className="text-3xl sm:text-4xl">Why jungle</h2>
            <blockquote className="mt-8 max-w-3xl border-l-2 border-brush pl-6 sm:pl-8">
              <p className="font-display text-2xl font-bold leading-snug tracking-tight text-gray-900 sm:text-4xl sm:leading-tight">
                Jungle is the most impactful role in the game. With macro alone, you control how the game goes.
              </p>
              <p className="mt-5 max-w-xl leading-relaxed text-gray-600">
                Most of the time, anyway. When a lane loses too hard, there&apos;s only so much one jungler can do.
              </p>
            </blockquote>
          </section>

          <Climb />

          <section>
            <h2 className="text-3xl sm:text-4xl">Climbed on</h2>
            <p className="mb-10 mt-3 max-w-xl text-gray-500">The champions that got me to Master.</p>
            <ul className="grid gap-9 sm:grid-cols-3 sm:gap-6">
              {climbedOn.map((c) => {
                const mastery = owner.champions.find((m) => m.id === c.id)
                return (
                  <li key={c.id}>
                    <Link href={`/guides/${championSlug(c.id)}`} className="group block">
                      <span className="relative block aspect-[3/2] overflow-hidden rounded-xl bg-rift-deep">
                        <SplashArt id={c.id} sizes="(min-width: 640px) 320px, 100vw" className="object-[50%_20%]" />
                      </span>
                      <span className="mt-4 flex items-baseline justify-between gap-3">
                        <span className="font-display text-xl font-bold tracking-tight text-gray-900">{getChampion(c.id).name}</span>
                        <span className="text-sm text-gray-500">{c.role}</span>
                      </span>
                      {mastery && (
                        <span className="mt-1 block text-sm tabular-nums text-gray-500">
                          {masteryPoints(mastery.points)} mastery points
                        </span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </article>
    </PageTransition>
  )
}
