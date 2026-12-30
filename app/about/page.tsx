import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import ItemIcon from "@/components/item-icon"
import Logo from "@/components/logo"
import { PageTransition, SplashArt } from "@/components/motion"
import Portrait from "@/components/portrait"
import RankEmblem, { RANK_TIERS, rankName } from "@/components/rank-emblem"
import RoleIcon from "@/components/role-icon"
import { buttons, primary, secondary } from "@/lib/button"
import { championSlug, fullSplashUrl, getChampion, loadingUrl, profileIconUrl, splashUrl } from "@/lib/champions"
import { ASK_IS_OPEN } from "@/lib/drafts"
import { guideSkin, writtenGuides } from "@/lib/guides"
import { examplePath } from "@/lib/lookup/made-up"
import { pageMeta } from "@/lib/meta"
import { climbedOn, FAVORITE, masteryOf, OPGG_URL, owner, peak, PORTFOLIO_URL } from "@/lib/owner"
import { soloq } from "@/lib/soloq"
import { getSoloqBuild } from "@/lib/soloq-builds"
import { cn } from "@/lib/utils"

export const metadata: Metadata = pageMeta(
  "About",
  "I'm Caleb, a peak Master jungler on NA. What's on Camp Notes, why I built it, and who it's for.",
)

/*
 * What this site is and who writes it: Caleb beside a favorite skin, with a player card of their rank and roles, then what's on
 * the site, the climb, why jungle, and a clear next step. As wide and as full of the game's art as the homepage.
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

/** A section's title with a line under it. */
function Head({ title, text }: { title: string; text: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl leading-tight sm:text-[1.75rem]">{title}</h2>
      <p className="mt-2.5 leading-relaxed text-gray-600">{text}</p>
    </div>
  )
}

/** One fact on the player card: its picture, the fact, and what it is. */
function Fact({ picture, value, label, className }: { picture: React.ReactNode; value: React.ReactNode; label: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 bg-paper px-3.5 py-3 max-[380px]:gap-2.5 max-[380px]:px-2.5 sm:gap-4 sm:px-5 sm:py-4", className)}>
      <dt className="sr-only">{label}</dt>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center sm:h-12 sm:w-12">{picture}</span>
      <dd className="min-w-0 leading-tight">
        <span className="block truncate font-display text-base font-semibold tracking-tight text-gray-900 sm:text-lg">{value}</span>
        <span className="mt-0.5 block text-[13px] text-gray-500 sm:text-sm" aria-hidden>
          {/* Two of these share a phone's row, where "Secondary Role" is a word too long. */}
          {label.endsWith(" Role") ? (
            <>
              {label.slice(0, -5)}
              <span className="max-sm:hidden"> Role</span>
            </>
          ) : (
            label
          )}
        </span>
      </dd>
    </div>
  )
}

/** The facts that back the page up, like a player card in the client. The peak and not the current rank: see `peak`. */
function PlayerCard({ className }: { className?: string }) {
  return (
    <dl aria-label="Caleb's profile" className={cn("grid gap-px overflow-hidden rounded-xl border bg-gray-200 grid-cols-2 lg:grid-cols-4", className)}>
      {/* On phones the two roles share a row under the name and the rank. */}
      <Fact
        className="max-sm:col-span-2"
        picture={owner.profileIcon !== undefined && <Image src={profileIconUrl(owner.profileIcon)} alt="" width={112} height={112} className="h-full w-full rounded-lg" />}
        value={
          <a href={OPGG_URL} className="transition-colors hover:text-brushink">
            {owner.riotId}
          </a>
        }
        label={owner.region === "NA" ? "North America" : owner.region}
      />
      <Fact className="max-sm:col-span-2" picture={<RankEmblem tier={peak.tier} alt="" className="w-16 max-w-none sm:w-[4.25rem]" />} value={`${rankName(peak.tier)}, ${peak.lp} LP`} label="Peak Rank" />
      <Fact
        className="bg-[#fcf5e3] max-[350px]:col-span-2 dark:bg-[#17150c]"
        picture={
          <span className="flex h-full w-full items-center justify-center rounded-lg bg-[#c8aa6e]/15 text-[#8a6414] ring-1 ring-inset ring-[#c8aa6e]/60 dark:text-[#e6c883]">
            <RoleIcon role="jungle" className="h-8 w-8 sm:h-9 sm:w-9" />
          </span>
        }
        value="Jungle"
        label="Main Role"
      />
      <Fact
        className="max-[350px]:col-span-2"
        picture={
          <span className="flex h-full w-full items-center justify-center rounded-lg text-gray-500 ring-1 ring-inset ring-gray-300">
            <RoleIcon role="top" className="h-6 w-6 sm:h-7 sm:w-7" />
          </span>
        }
        value="Top"
        label="Secondary Role"
      />
    </dl>
  )
}

/** The opening: the text on the page with a favorite skin framed beside it, the way the S tier's champions are on the homepage. */
function Opening() {
  return (
    <header className="wide">
      <div className="flex flex-col gap-6 md:grid md:grid-cols-[minmax(0,1fr)_58%] md:items-center md:gap-8">
        <figure className="relative h-56 overflow-hidden rounded-2xl sm:h-72 md:order-last md:h-[400px]">
          <Image src={splashUrl(FAVORITE.champion, FAVORITE.skin)} alt="" fill priority sizes="1280px" className="object-cover object-[50%_18%]" />
          <span aria-hidden className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/70 to-transparent to-30% ring-1 ring-inset ring-white/10" />
          <figcaption className="absolute bottom-3 right-4 text-xs text-white/85">{FAVORITE.name}, my favorite skin</figcaption>
        </figure>
        <div>
          <h1 className="settle text-[2rem] leading-tight tracking-tighter sm:text-[2.5rem]">About</h1>
          <p className="settle mt-3 max-w-sm text-base sm:mt-4 md:max-w-[21rem] lg:max-w-md leading-relaxed text-gray-600 [--d:90ms]">
            I&apos;m Caleb. I play jungle on NA, where I climbed to Master. Camp Notes is where I share what helped me: guides to the champions I play and the
            fundamentals that matter on any champion, next to tier lists and builds from real games.{ASK_IS_OPEN && " Got a question? You can ask it here too."}
          </p>
          <div className={cn(buttons, "settle mt-6 [--d:150ms] sm:mt-7")}>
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
      </div>
      <PlayerCard className="settle mt-6 [--d:220ms] md:mt-5" />
    </header>
  )
}

/** The climb as a staircase: each step a rank, its emblem standing on it. */
function Stairs() {
  return (
    // Five even steps on phones; from sm up, Emerald takes two columns for its two years.
    <ol className="stairs mt-8 grid grid-cols-5 items-end gap-1.5 sm:mt-10 sm:grid-cols-6 sm:gap-3">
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
            <span className="font-display text-xs font-semibold tracking-tight sm:text-lg">{rankName(s.tier)}</span>
            <span className={cn("text-[11px] leading-tight tabular-nums sm:text-sm", "text-gray-700")}>
              {s.when}
            </span>
            {s.note && (
              <span className={cn("mt-1 hidden whitespace-nowrap text-xs leading-snug lg:block", "text-gray-700")}>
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
    <ul className="mt-3 grid gap-2.5 sm:grid-cols-3 sm:gap-3" aria-label="The champions I climbed on">
      {climbedOn.map((c) => {
        const mastery = masteryOf(c.id)
        return (
          <li key={c.id}>
            <Link href={`/guides/${championSlug(c.id)}`} className="group relative flex h-28 items-end overflow-hidden rounded-xl bg-[#0b100d] p-4 text-white sm:h-44 sm:p-5">
              {/* Wukong's centered art cuts through his helmet, so his is the whole painting. */}
              {c.id === "MonkeyKing" ? (
                <SplashArt src={fullSplashUrl(c.id, guideSkin(c.id))} position="50% 0" still sizes="1215px" />
              ) : (
                <SplashArt id={c.id} skin={guideSkin(c.id)} sizes="(min-width: 640px) 760px, 100vw" className="object-[50%_20%]" />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
              <span className="relative leading-tight">
                <span className="block font-display text-lg font-semibold tracking-tight sm:text-xl">{getChampion(c.id).name}</span>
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

const top = soloq ? soloq.champions.filter((c) => c.tier === "S").slice(0, 6) : []

/** A question to Ask Camp Notes and its answer, made from today's tier list so it's never out of date. */
function AskExample({ names, patch }: { names: string[]; patch: string }) {
  return (
    <span aria-hidden className="block w-full max-w-[25rem] text-sm leading-relaxed sm:text-[15px]">
      <span className="ml-auto block w-fit rounded-2xl rounded-br-md bg-gray-100 px-4 py-2.5 text-gray-900">Who should I play right now?</span>
      <span className="mt-4 flex gap-3">
        <Logo className="mt-0.5 h-5 w-5 shrink-0 text-gray-900" />
        <span className="text-gray-900">
          {names[0]} is the strongest jungler on patch {patch}, then {names[1]} and {names[2]}.
          <span className="mt-3 flex w-fit items-center gap-2 rounded-lg border bg-paper py-1.5 pl-2 pr-3 text-[13px] text-gray-600">
            <span className="flex gap-1">
              {top.slice(0, 3).map((c) => (
                <Portrait key={c.id} id={c.id} size={20} />
              ))}
            </span>
            Solo queue tier list
          </span>
        </span>
      </span>
    </span>
  )
}

/** What the site has, each part with a look at the real thing: Ask first, since it knows the rest. */
function Offers() {
  const guides = writtenGuides()
  const fan = ["Gwen", "Aatrox", "Viego"]
  const built = soloq?.champions.filter((c) => getSoloqBuild(c.id)?.core?.options[0]) ?? []
  const build = built[0] && { ...built[0], items: getSoloqBuild(built[0].id)!.core!.options[0].key.split(",").filter(Boolean) }
  const asks = ASK_IS_OPEN && top.length > 2
  const offers = [
    {
      href: "/tierlist",
      title: "Tier lists",
      text: soloq
        ? `${soloq.games.toLocaleString("en-US")} solo queue games on patch ${soloq.patch}, and pro play from Worlds.`
        : "Pro play from Worlds and the major leagues.",
      picture: (
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,#4a3a12,#14110a_72%)]">
          <span className="absolute inset-x-0 top-6 mx-auto grid w-[176px] grid-cols-3 gap-2 md:top-9">
            {top.map((c) => (
              <Portrait key={c.id} id={c.id} size={53} />
            ))}
          </span>
        </span>
      ),
    },
    {
      href: "/guides",
      title: "Champion guides",
      text: `${guides.length} champions I play, each from first clear to teamfights.`,
      picture: (
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,#2a3b4a,#0d1215_72%)]">
          {fan.map((id, i) => (
            <span
              key={id}
              className="absolute left-1/2 top-6 h-52 w-[6.75rem] md:h-56 md:w-28 overflow-hidden rounded-lg shadow-[0_18px_40px_rgb(0_0_0/0.55)] ring-1 ring-white/20 transition-[rotate,translate] duration-500 ease-out [rotate:calc(var(--n)*9deg)] [translate:calc(-50%+var(--n)*76px)_calc(var(--n)*var(--n)*14px)] group-hover:[rotate:calc(var(--n)*12deg)] group-hover:[translate:calc(-50%+var(--n)*88px)_calc(var(--n)*var(--n)*18px)] motion-reduce:transition-none"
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
      text: "Your pet, your first six minutes, reading the map, and when to start Baron.",
      picture: <SplashArt src="/monsters/baron.webp" still position="70% 30%" sizes="760px" />,
    },
    ...(build
      ? [
          {
            href: `/champions/${build.slug}`,
            title: "Champion builds",
            text: `Runes, items and skill orders for ${built.length} junglers, from real solo queue games.`,
            picture: (
              <>
                <SplashArt id={build.id} sizes="760px" className="object-[50%_20%]" />
                <span className="absolute right-4 top-4 z-10 flex gap-1.5">
                  {build.items.map((id) => (
                    <span key={id} className="rounded-[7px] ring-1 ring-white/35">
                      <ItemIcon id={id} name="" size={34} />
                    </span>
                  ))}
                </span>
              </>
            ),
          },
        ]
      : []),
  ]
  return (
    <ul className="mt-6 grid gap-2.5 sm:mt-8 sm:grid-cols-2 sm:gap-3 lg:grid-cols-6">
      {asks && (
        <li className="sm:col-span-2 lg:col-span-4">
          <Link
            href="/ask"
            className="group flex h-full flex-col gap-7 rounded-xl border bg-paper p-5 transition-colors hover:border-gray-400 sm:flex-row sm:items-center sm:justify-between sm:p-7 lg:min-h-72"
          >
            <span className="sm:max-w-[15rem]">
              <span className="block font-display text-lg font-semibold tracking-tight text-gray-900 sm:text-xl">Ask Camp Notes</span>
              <span className="mt-2 block text-sm leading-relaxed text-gray-600">
                Type a jungle question and get a short answer from the tier lists, builds and guides on this site, with a link to where it came from. It&apos;s
                written by Claude, an AI.
              </span>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-gray-900">
                Ask a question
                <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
              </span>
            </span>
            <AskExample names={top.map((c) => c.name)} patch={soloq!.patch} />
          </Link>
        </li>
      )}
      {offers.map((o, i) => (
        <li key={o.href} className={i || asks ? "lg:col-span-2" : "lg:col-span-6"}>
          <Link href={o.href} className="group relative flex h-60 items-end overflow-hidden rounded-xl bg-[#0b100d] p-4 text-white md:h-72 lg:p-5">
            {o.picture}
            <span className="absolute inset-0 z-10 bg-gradient-to-t from-black via-black/70 via-30% to-transparent to-65%" />
            <span className="relative z-10">
              <span className="block font-display text-lg font-semibold tracking-tight">{o.title}</span>
              <span className="mt-1 block text-sm leading-snug text-white/80">{o.text}</span>
            </span>
          </Link>
        </li>
      ))}
      <li className="sm:col-span-2 lg:col-span-6">
        <div className="flex flex-col gap-5 rounded-xl border bg-paper p-5 sm:flex-row sm:items-center sm:gap-7 sm:px-7">
          <RankEmblem tier="CHALLENGER" alt="" className="-my-5 w-28 shrink-0 max-sm:hidden" />
          <div className="flex-1">
            <h3 className="text-lg leading-snug sm:text-xl">Player lookup, coming next</h3>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-gray-600">
              Look yourself up and see each jungle game scored next to how Challenger junglers play. It isn&apos;t open yet, because Riot has to approve Camp Notes
              first.
            </p>
          </div>
          <Link href={examplePath} className={cn(secondary, "self-start sm:self-center")}>
            See an example
          </Link>
        </div>
      </li>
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
    <ol className="grid grid-cols-4 items-end gap-x-2 gap-y-4 sm:grid-cols-8">
      {tiers.map((t, i) => {
        const goal = i === tiers.length - 1
        return (
          <li key={t} className="flex flex-col items-center">
            <RankEmblem tier={t} alt="" className={cn("w-full max-w-[68px] sm:max-w-[104px]", !goal && "opacity-85")} />
            <span className={cn("mt-1 text-[13px] sm:text-sm", goal ? "font-semibold text-gray-900" : "text-gray-500")}>{rankName(t)}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function AboutPage() {
  return (
    <PageTransition>
      <article className="bleed space-y-14 sm:space-y-24">
        <Opening />

        <section className="wide">
          <Head title="What's on Camp Notes" text="The site I wish I'd had while I was stuck in Emerald." />
          <Offers />
          <dl className="mt-7 grid gap-x-10 gap-y-5 sm:mt-9 md:grid-cols-3">
            {PRINCIPLES.map((p) => (
              <div key={p.title}>
                <dt className="font-display text-base font-semibold leading-snug tracking-tight text-gray-900">{p.title}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-gray-600">{p.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="wide">
          <Head
            title="Bronze to Master"
            text="I started ranked in 2022 and played jungle, mostly Wukong. Gold came the same year, then two years stuck in Emerald. Diamond and Master both came in 2025."
          />
          <Stairs />
          <ClimbedOn />
        </section>

        <section className="wide">
          <div className="relative flex min-h-[320px] items-end overflow-hidden rounded-2xl bg-[#0b0e12] text-white md:min-h-[360px] md:items-center">
            <SplashArt src="/monsters/elder.webp" still position="50% 70%" sizes="1500px" className="max-md:!h-[62%] md:!left-[26%] md:!w-[80%]" />
            <span className="absolute inset-0 bg-gradient-to-t from-[#0b0e12] via-[#0b0e12] via-40% to-transparent md:bg-gradient-to-r md:from-35% md:via-[#0b0e12]/60 md:via-55% md:to-80%" />
            <div className="relative max-w-lg p-5 pt-44 sm:p-9 sm:pt-56 md:max-w-[26rem] md:pt-9 lg:max-w-lg">
              <h2 className="flex items-center gap-3 text-base font-semibold text-[#e6c883]">
                <RoleIcon role="jungle" className="h-6 w-6" />
                Why jungle
              </h2>
              <p className="mt-3 font-display text-xl font-semibold leading-snug tracking-tight sm:text-2xl sm:leading-snug">
                Jungle is the most impactful role in the game. With macro alone, you control how the game goes.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base sm:leading-relaxed">Most of the time, anyway. When a lane loses too hard, there&apos;s only so much one jungler can do.</p>
            </div>
          </div>
        </section>

        <section className="wide">
          <Head
            title="Who it's for"
            text="Any jungler from Iron to Diamond who wants to reach Master, whether you just started jungling or you've been stuck in one rank for a while. Already Master or above? You'll know most of this."
          />
          <div className="mt-7">
            <RankStrip />
          </div>
          <div className={cn(buttons, "mt-8")}>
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
