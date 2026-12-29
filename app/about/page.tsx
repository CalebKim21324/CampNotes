import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { PageTransition, SplashArt } from "@/components/motion"
import Portrait from "@/components/portrait"
import RankEmblem, { RANK_TIERS, rankName } from "@/components/rank-emblem"
import RoleIcon from "@/components/role-icon"
import { championSlug, fullSplashUrl, getChampion, loadingUrl, profileIconUrl, splashUrl } from "@/lib/champions"
import { guideSkin, writtenGuides } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"
import { climbedOn, FAVORITE, masteryOf, OPGG_URL, owner, peak, PORTFOLIO_URL } from "@/lib/owner"
import { soloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

export const metadata: Metadata = pageMeta(
  "About me",
  "I'm Caleb, a peak Master jungler on NA. Why I built Camp Notes, and who it's for.",
)

/*
 * Who writes this and why to trust him: Caleb in front of his favorite skin, with his rank and roles like a player card, then
 * the climb, why jungle, what's on the site, and a clear next step. As wide and as full of the game's art as the homepage.
 */

/**
 * Caleb's climb, from his portfolio. Step heights rise with the rank; Emerald is twice as wide because he spent
 * two years there. `color` is the rank's own, from its emblem.
 */
const CLIMB = [
  { tier: "BRONZE", when: "2022", note: "Where I started", height: 84, color: "176 116 84" },
  { tier: "GOLD", when: "2022", height: 128, color: "222 172 82" },
  { tier: "EMERALD", when: "2023 to 2024", note: "Two years on the plateau", height: 172, color: "46 184 116", wide: true },
  { tier: "DIAMOND", when: "2025", height: 216, color: "104 136 240" },
  { tier: "MASTER", when: "2025", note: `Peak ${peak.lp} LP`, height: 264, color: "186 92 246", goal: true },
]

const button = "press inline-flex h-12 items-center rounded-lg px-7 text-sm font-medium"
const primary = cn(button, "bg-gray-900 text-paper transition-opacity hover:opacity-85")
const secondary = cn(button, "border bg-paper/60 text-gray-900 backdrop-blur transition-colors hover:bg-gray-100")

/** A section's title with a line under it. */
function Head({ title, text }: { title: string; text: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl leading-tight sm:text-[1.75rem]">{title}</h2>
      <p className="mt-3 leading-relaxed text-gray-600">{text}</p>
    </div>
  )
}

/** One fact on the player card: its picture, the fact, and what it is. */
function Fact({ picture, value, label, className }: { picture: React.ReactNode; value: React.ReactNode; label: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-4 bg-[#0d110f]/85 px-4 py-4 backdrop-blur-sm sm:px-5 lg:py-5", className)}>
      <dt className="sr-only">{label}</dt>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center sm:h-14 sm:w-14">{picture}</span>
      <dd className="min-w-0 leading-tight">
        <span className="block truncate font-display text-lg font-semibold tracking-tight text-gray-900">{value}</span>
        <span className="mt-1 block text-sm text-gray-500" aria-hidden>
          {label}
        </span>
      </dd>
    </div>
  )
}

/** The facts that back the page up, like a player card in the client. The peak and not the current rank: see `peak`. */
function PlayerCard({ className }: { className?: string }) {
  return (
    <dl aria-label="Caleb's profile" className={cn("grid gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4", className)}>
      <Fact
        picture={owner.profileIcon !== undefined && <Image src={profileIconUrl(owner.profileIcon)} alt="" width={112} height={112} className="h-full w-full rounded-lg" />}
        value={
          <a href={OPGG_URL} className="transition-colors hover:text-brushink">
            {owner.riotId}
          </a>
        }
        label={owner.region === "NA" ? "North America" : owner.region}
      />
      <Fact picture={<RankEmblem tier={peak.tier} alt="" className="w-[4.75rem] max-w-none" />} value={`${rankName(peak.tier)}, ${peak.lp} LP`} label="Peak Rank" />
      <Fact
        className="bg-[#17150c]/90"
        picture={
          <span className="flex h-full w-full items-center justify-center rounded-lg bg-[#c8aa6e]/15 text-[#e6c883] ring-1 ring-inset ring-[#c8aa6e]/60">
            <RoleIcon role="jungle" className="h-9 w-9 sm:h-10 sm:w-10" />
          </span>
        }
        value="Jungle"
        label="Main Role"
      />
      <Fact
        picture={
          <span className="flex h-full w-full items-center justify-center rounded-lg text-gray-500 ring-1 ring-inset ring-white/15">
            <RoleIcon role="top" className="h-7 w-7 sm:h-8 sm:w-8" />
          </span>
        }
        value="Top"
        label="Secondary Role"
      />
    </dl>
  )
}

/** Caleb's opening: his favorite skin fills the right of the page, the way the S tier's champions do on the homepage. */
function Opening() {
  return (
    <header className="dark relative isolate mx-auto w-[calc(100%-2.5rem)] max-w-[80rem] overflow-hidden rounded-2xl bg-[#0b0e0c] text-ink dark:w-full dark:max-w-none dark:overflow-visible dark:rounded-none dark:bg-transparent">
      <div className="relative mx-auto flex max-w-[76rem] flex-col justify-between gap-12 px-5 pb-6 pt-72 sm:px-8 md:min-h-[600px] md:pb-8 md:pt-14">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 -z-10 h-80 [mask-image:linear-gradient(#000_45%,transparent)] md:-right-[3%] md:left-[44%] lg:left-[26%] md:h-full md:[mask-composite:intersect] md:[mask-image:linear-gradient(to_right,transparent,#000_42%,#000_84%,transparent),linear-gradient(to_top,transparent_4%,#000_44%,#000_88%,transparent)]"
        >
          <Image src={splashUrl(FAVORITE.champion, FAVORITE.skin)} alt="" fill priority sizes="1280px" className="object-cover object-[50%_18%]" />
        </div>
        <div className="md:pt-8">
          <h1 className="settle text-[2rem] leading-tight sm:text-[2.75rem]">About me</h1>
          <p className="settle mt-5 max-w-sm text-base lg:max-w-md leading-relaxed text-gray-600 [--d:90ms]">
            I&apos;m Caleb. I play jungle on NA, where I climbed to Master. Camp Notes is where I share what helped me: guides to the champions I play, the
            fundamentals that matter on any champion, and tier lists built on real games.
          </p>
          <div className="settle mt-8 flex flex-wrap gap-3 [--d:150ms]">
            <Link href="/guides" className={primary}>
              Browse guides
            </Link>
            <a href={OPGG_URL} className={secondary}>
              OP.GG
            </a>
            <a href={PORTFOLIO_URL} className={secondary}>
              Portfolio
            </a>
          </div>
        </div>
        <div className="settle [--d:220ms]">
          <p className="mb-3 text-right text-xs text-gray-700 [text-shadow:0_1px_6px_rgb(0_0_0/0.8)]">{FAVORITE.name}, my favorite skin</p>
          <PlayerCard />
        </div>
      </div>
    </header>
  )
}

/** The climb as a staircase: each step a rank, its emblem standing on it. */
function Stairs() {
  return (
    // Five even steps on phones; from sm up, Emerald takes two columns for its two years.
    <ol className="stairs mt-12 grid grid-cols-5 items-end gap-1.5 sm:grid-cols-6 sm:gap-3">
      {CLIMB.map((s, i) => (
        <li key={s.tier} className={cn("flex flex-col items-center", s.wide && "sm:col-span-2")} style={{ "--i": i } as React.CSSProperties}>
          <RankEmblem tier={s.tier} alt="" className="stair-emblem mb-1 w-full max-w-[124px]" />
          <div
            className={cn(
              "stair-step flex h-[calc(var(--h)*0.62)] w-full flex-col justify-end rounded-t-[6px] px-1.5 pb-2.5 sm:h-[var(--h)] sm:px-4 sm:pb-4",
              "border-t-2 border-[rgb(var(--rank))] text-gray-900",
              // The top step is the brightest.
              s.goal ? "bg-gradient-to-b from-[rgb(var(--rank)/0.55)] to-[rgb(var(--rank)/0.2)]" : "bg-gradient-to-b from-[rgb(var(--rank)/0.32)] to-[rgb(var(--rank)/0.1)]",
            )}
            style={{ "--h": `${s.height}px`, "--rank": s.color } as React.CSSProperties}
          >
            <span className="font-display text-[12px] font-semibold tracking-tight sm:text-xl">{rankName(s.tier)}</span>
            <span className={cn("text-[10px] leading-tight tabular-nums sm:text-sm", "text-gray-700")}>
              {s.when}
            </span>
            {s.note && (
              <span className={cn("mt-1 hidden text-xs leading-snug sm:block", "text-gray-700")}>
                {s.note}
              </span>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}

/** The three champions the climb was on, each linking to its guide. */
function ClimbedOn() {
  return (
    <ul className="mt-3 grid gap-3 sm:grid-cols-3 lg:gap-4" aria-label="The champions I climbed on">
      {climbedOn.map((c) => {
        const mastery = masteryOf(c.id)
        return (
          <li key={c.id}>
            <Link href={`/guides/${championSlug(c.id)}`} className="group relative flex h-40 items-end overflow-hidden rounded-xl bg-[#0b100d] p-5 text-white sm:h-48">
              {/* Wukong's centered art cuts through his helmet, so his is the whole painting. */}
              {c.id === "MonkeyKing" ? (
                <SplashArt src={fullSplashUrl(c.id, guideSkin(c.id))} position="50% 0" still sizes="1215px" />
              ) : (
                <SplashArt id={c.id} skin={guideSkin(c.id)} sizes="(min-width: 640px) 760px, 100vw" className="object-[50%_20%]" />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <span className="relative leading-tight">
                <span className="block font-display text-xl font-semibold tracking-tight">{getChampion(c.id).name}</span>
                <span className="mt-1 block text-sm text-white/80">
                  {c.role}
                  {mastery && `, ${mastery} mastery`}
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** What the site has, each part with a look at the real thing. */
function Offers() {
  const guides = writtenGuides()
  const top = soloq ? soloq.champions.filter((c) => c.tier === "S").slice(0, 6) : []
  const fan = ["Gwen", "Aatrox", "Viego"]
  const offers = [
    {
      href: "/guides",
      title: "Champion guides",
      text: `${guides.length} champions I play, each from first clear to teamfights.`,
      picture: (
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,#2a3b4a,#0d1215_72%)]">
          {fan.map((id, i) => (
            <span
              key={id}
              className="absolute left-1/2 top-7 h-60 w-32 overflow-hidden rounded-lg shadow-[0_18px_40px_rgb(0_0_0/0.55)] ring-1 ring-white/20 transition-[rotate,translate] duration-500 ease-out [rotate:calc(var(--n)*9deg)] [translate:calc(-50%+var(--n)*88px)_calc(var(--n)*var(--n)*14px)] group-hover:[rotate:calc(var(--n)*12deg)] group-hover:[translate:calc(-50%+var(--n)*100px)_calc(var(--n)*var(--n)*18px)] motion-reduce:transition-none"
              style={{ "--n": i - 1, zIndex: i === 1 ? 1 : 0 } as React.CSSProperties}
            >
              <Image src={loadingUrl(id, guideSkin(id))} alt="" fill sizes="260px" className="object-cover object-top" />
            </span>
          ))}
        </span>
      ),
    },
    {
      href: "/fundamentals",
      title: "Jungle fundamentals",
      text: "Your pet, your first six minutes, and how to read the map.",
      picture: <SplashArt src="/tips/gank.webp" still position="50% 30%" sizes="760px" />,
    },
    {
      href: "/tierlist",
      title: "Tier lists",
      text: soloq
        ? `${soloq.games.toLocaleString("en-US")} solo queue games on patch ${soloq.patch}, and pro play from Worlds.`
        : "Pro play from Worlds and the major leagues.",
      picture: (
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,#4a3a12,#14110a_72%)]">
          <span className="absolute inset-x-0 top-9 mx-auto grid w-[212px] grid-cols-3 gap-2.5">
            {top.map((c) => (
              <Portrait key={c.id} id={c.id} size={64} />
            ))}
          </span>
        </span>
      ),
    },
  ]
  return (
    <ul className="mt-9 grid gap-3 md:grid-cols-3 lg:gap-4">
      {offers.map((o) => (
        <li key={o.href}>
          <Link href={o.href} className="group relative flex h-80 items-end overflow-hidden rounded-xl bg-[#0b100d] p-5 text-white lg:p-6">
            {o.picture}
            <span className="absolute inset-0 z-10 bg-gradient-to-t from-black via-black/70 via-30% to-transparent to-65%" />
            <span className="relative z-10">
              <span className="block font-display text-xl font-semibold tracking-tight">{o.title}</span>
              <span className="mt-1.5 block text-sm leading-relaxed text-white/80">{o.text}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

/** How the site is made: the rules every page follows. */
const PRINCIPLES = [
  { title: "Real games, not opinions", text: "Tiers come from ranked and pro games. I don't move a champion up because I like playing it." },
  { title: "Only champions I play", text: "Every guide is for a champion in my own pool, written or checked by me." },
  { title: "Short and visual", text: "Icons, maps and a few highlighted words, so you can read it between games." },
]

/** Iron to Diamond is who the site is for; Master is where it's headed. */
function RankStrip() {
  const tiers = RANK_TIERS.slice(0, 8)
  return (
    <ol className="grid grid-cols-4 items-end gap-x-2 gap-y-6 sm:grid-cols-8">
      {tiers.map((t, i) => {
        const goal = i === tiers.length - 1
        return (
          <li key={t} className="flex flex-col items-center">
            <RankEmblem tier={t} alt="" className={cn("w-full max-w-[120px]", !goal && "opacity-85")} />
            <span className={cn("mt-1.5 text-sm", goal ? "font-semibold text-gray-900" : "text-gray-500")}>{rankName(t)}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function AboutPage() {
  return (
    <PageTransition>
      <article className="bleed space-y-20 sm:space-y-28">
        <Opening />

        <section className="wide">
          <Head
            title="Bronze to Master"
            text="I started ranked in 2022 and played jungle, mostly Wukong. Gold came the same year, then two years stuck in Emerald. Diamond and Master both came in 2025."
          />
          <Stairs />
          <ClimbedOn />
        </section>

        <section className="wide">
          <div className="relative flex min-h-[340px] items-end overflow-hidden rounded-2xl bg-[#0b0e12] text-white md:min-h-[400px] md:items-center">
            <SplashArt src="/monsters/elder.webp" still position="50% 70%" sizes="1500px" className="max-md:!h-[62%] md:!left-[26%] md:!w-[80%]" />
            <span className="absolute inset-0 bg-gradient-to-t from-[#0b0e12] via-[#0b0e12] via-40% to-transparent md:bg-gradient-to-r md:from-35% md:via-[#0b0e12]/60 md:via-55% md:to-80%" />
            <div className="relative max-w-lg p-6 pt-52 sm:p-10 sm:pt-60 md:pt-10">
              <h2 className="flex items-center gap-3 text-base font-semibold text-[#e6c883]">
                <RoleIcon role="jungle" className="h-6 w-6" />
                Why jungle
              </h2>
              <p className="mt-4 font-display text-2xl font-semibold leading-snug tracking-tight sm:text-[1.75rem]">
                Jungle is the most impactful role in the game. With macro alone, you control how the game goes.
              </p>
              <p className="mt-4 leading-relaxed text-white/75">Most of the time, anyway. When a lane loses too hard, there&apos;s only so much one jungler can do.</p>
            </div>
          </div>
        </section>

        <section className="wide">
          <Head title="What's on Camp Notes" text="The site I wish I'd had during those two years in Emerald." />
          <Offers />
          <dl className="mt-10 grid gap-x-10 gap-y-7 md:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title}>
                <dt className="font-display text-lg font-semibold leading-snug tracking-tight text-gray-900">{p.title}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-gray-600">{p.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="wide">
          <Head
            title="Who it's for"
            text="Any jungler from Iron to Diamond who wants to reach Master, whether you just started jungling or you've been stuck in one rank for a while. Already Master or above? You'll know most of this."
          />
          <div className="mt-9">
            <RankStrip />
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/fundamentals" className={primary}>
              Start with the fundamentals
            </Link>
            <Link href="/tierlist" className={secondary}>
              See the tier list
            </Link>
          </div>
        </section>
      </article>
    </PageTransition>
  )
}
