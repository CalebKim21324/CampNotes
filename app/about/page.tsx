import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

import { PageTransition } from "@/components/motion"
import RankEmblem, { RANK_TIERS, rankName } from "@/components/rank-emblem"
import { championSlug, getChampion, itemUrl, portraitUrl, profileIconUrl } from "@/lib/champions"
import { pets } from "@/lib/fundamentals"
import { writtenGuides } from "@/lib/guides"
import { climbedOn, masteryOf, OPGG_URL, owner, PORTFOLIO_URL } from "@/lib/owner"
import { soloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "About",
  description:
    "Who makes Camp Notes and why: a Master jungler on NA, and the guides, fundamentals and tier lists he built for junglers climbing to Master.",
}

/*
 * Laid out like the strongest about pages: a one-line statement of who and why, the person with proof beside it, the
 * story, what the product is, and a clear next step. The climb is the one bold piece; everything else stays quiet.
 * Flat only: no gradients, no shadows, corners slightly rounded.
 */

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

const button = "press inline-flex h-12 items-center rounded-lg px-7 text-sm font-medium"
const primary = cn(button, "bg-gray-900 text-paper transition-opacity hover:opacity-85")
const secondary = cn(button, "border border-gray-300 text-gray-900 transition-colors hover:bg-gray-100")
const link = "underline decoration-gray-300 underline-offset-4 transition-colors hover:text-brushink hover:decoration-brush"

/** A section: its heading in a narrow column on the left, the content beside it, and room for full-width pieces. */
function Section({ title, intro, children, wide }: { title: string; intro?: string; children?: React.ReactNode; wide?: React.ReactNode }) {
  return (
    <section className="border-t pt-10 sm:pt-12">
      <div className="grid gap-x-12 gap-y-4 md:grid-cols-[220px_minmax(0,1fr)]">
        <h2 className="text-3xl leading-tight sm:text-[2.125rem]">{title}</h2>
        <div className="min-w-0">
          {intro && <p className="max-w-xl text-lg leading-relaxed text-gray-600">{intro}</p>}
          {children}
        </div>
      </div>
      {wide}
    </section>
  )
}

/**
 * What the card shows instead of a photo (Caleb would rather not show his face): a hidden pick, Broken Covenant Riven's
 * loading art (his favorite skin) darkened to a silhouette and washed in Master purple. Made once from the Data Dragon
 * art with PIL: grayscale, contrast 1.6, brightness 0.55, colorized from #08060e through #2e1c46 to #965ac8. The plain
 * skin is the other option: { src: loadingUrl("Riven", 55), alt: "Broken Covenant Riven", caption: "Broken Covenant
 * Riven, my favorite skin" }.
 */
const CARD: { src: string; alt: string; caption?: string } = { src: "/frames/hidden-pick.jpg", alt: "A hidden pick: a champion in silhouette" }

/**
 * A loading-screen card: the CARD art in the Master border from League's loading screen (game files, via
 * CommunityDragon). The art sits inside the border's opening, measured on the 440 x 748 frame: 20px in at the sides,
 * 14px at the top, 8px at the bottom, so its edges hide under the border while the crest and corner pieces overlap
 * it, as they do in game. The loading art's own shape (308 x 560) matches the opening.
 */
function LoadingCard({ className }: { className?: string }) {
  return (
    <figure className={className}>
      <div className="relative aspect-[440/748]">
        <span className="absolute inset-x-[4.55%] bottom-[1.07%] top-[1.87%] overflow-hidden rounded-[3%/1.8%] bg-gray-100">
          <Image
            src={CARD.src}
            alt={CARD.alt}
            fill
            priority
            sizes="(min-width: 768px) 280px, 200px"
            className="object-cover"
          />
        </span>
        <Image src="/frames/master.png" alt="" fill priority sizes="(min-width: 768px) 280px, 200px" className="pointer-events-none select-none" />
      </div>
      {CARD.caption && <figcaption className="mt-3 text-center text-sm text-gray-500">{CARD.caption}</figcaption>}
    </figure>
  )
}

/** The facts that back the page up, like a player profile. Rank and peak only: no current LP. */
function Profile({ className }: { className?: string }) {
  const rank = owner.rank
  const rows: [string, React.ReactNode][] = [
    [
      "Riot ID",
      <span key="id" className="inline-flex items-center gap-2">
        {owner.profileIcon !== undefined && (
          <Image src={profileIconUrl(owner.profileIcon)} alt="" width={24} height={24} className="h-6 w-6 rounded-[4px] border" />
        )}
        <a href={OPGG_URL} className={link}>
          {owner.riotId}
        </a>
      </span>,
    ],
    ...(rank
      ? ([
          [
            "Rank",
            <span key="rank" className="inline-flex items-center gap-1.5">
              <RankEmblem tier={rank.tier} alt="" className="-my-2 w-8" />
              {rankName(rank.tier)}
              {rank.division && ` ${rank.division}`}
            </span>,
          ],
        ] as [string, React.ReactNode][])
      : []),
    ["Peak", `${owner.peakLp} LP`],
    ["Server", owner.region === "NA" ? "North America" : owner.region],
    ["Role", "Jungle only"],
    [
      "Portfolio",
      <a key="site" href={PORTFOLIO_URL} className={link}>
        kimcaleb.com
      </a>,
    ],
  ]
  return (
    <dl aria-label="Caleb's profile" className={cn("divide-y border-y text-sm", className)}>
        {rows.map(([term, value]) => (
          <div key={term} className="flex min-h-11 items-center justify-between gap-4 py-2">
            <dt className="text-gray-500">{term}</dt>
            <dd className="text-right font-medium text-gray-900">{value}</dd>
          </div>
        ))}
    </dl>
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
              // The top step is solid: near-black in light mode, deep green in dark mode.
              s.goal ? "bg-gray-900 text-paper dark:bg-brush/45 dark:text-gray-900" : "border-t-2 border-brush/60 text-gray-900",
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
  )
}

/** The three champions the climb was on, each linking to its guide. */
function ClimbedOn() {
  return (
    <div className="mt-10">
      <p className="text-sm text-gray-500">Climbed on</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-3">
        {climbedOn.map((c) => {
          const mastery = masteryOf(c.id)
          return (
            <li key={c.id}>
              <Link
                href={`/guides/${championSlug(c.id)}`}
                className="group flex items-center gap-3 rounded-lg border p-2.5 transition-colors hover:border-brush/70"
              >
                <Image src={portraitUrl(c.id)} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-[5px] border" />
                <span className="min-w-0 leading-tight">
                  <span className="block font-display text-lg font-bold tracking-tight text-gray-900">{getChampion(c.id).name}</span>
                  <span className="mt-0.5 block text-sm text-gray-500">
                    {c.role}
                    {mastery && `, ${mastery} mastery`}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** One square icon in a product row. */
function Icon({ src, name }: { src: string; name: string }) {
  return (
    <span className="block h-8 w-8 shrink-0 overflow-hidden rounded-[5px] border bg-gray-100" title={name}>
      <Image src={src} alt={name} width={32} height={32} className="block scale-[1.12]" />
    </span>
  )
}

/** What's on the site, each part with a peek at its real content. */
function Offers() {
  const guides = writtenGuides()
  const top = soloq ? [...soloq.champions].sort((a, b) => a.rank - b.rank).slice(0, 5) : []
  const rows = [
    {
      href: "/guides",
      title: "Champion guides",
      text: `${guides.length} champions I play, each from first clear to teamfights: runes and items, matchups, and the mistakes to avoid.`,
      icons: guides.map((g) => ({ src: portraitUrl(g.championId), name: getChampion(g.championId).name })),
    },
    {
      href: "/fundamentals",
      title: "Jungle fundamentals",
      text: "What to get right every game, on any champion: your pet, your first six minutes, and reading the map.",
      icons: pets.map((p) => ({ src: itemUrl(p.itemId), name: p.name })),
    },
    {
      href: "/tierlist",
      title: "Tier lists",
      text: soloq
        ? `Every jungler ranked from real games: ${soloq.games.toLocaleString("en-US")} solo queue games in ${soloq.region} on patch ${soloq.patch}, and pro play from Worlds and the major leagues.`
        : "Every jungler ranked from real games: pro play from Worlds and the major leagues, with solo queue on the way.",
      icons: top.map((c) => ({ src: portraitUrl(c.id), name: c.name })),
    },
  ]
  return (
    <ul className="mt-8 divide-y border-y">
      {rows.map((r) => (
        <li key={r.href}>
          <Link href={r.href} className="group grid gap-x-8 gap-y-4 py-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <span>
              <span className="block font-display text-xl font-bold tracking-tight text-gray-900 transition-colors group-hover:text-brushink">
                {r.title}
              </span>
              <span className="mt-1.5 block max-w-lg leading-relaxed text-gray-600">{r.text}</span>
            </span>
            {r.icons.length > 0 && (
              <span className="flex flex-wrap gap-1 lg:max-w-[320px] lg:justify-end">
                {r.icons.map((icon) => (
                  <Icon key={icon.src} {...icon} />
                ))}
              </span>
            )}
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
    <ol className="mt-8 grid max-w-xl grid-cols-8 items-end gap-x-1 sm:gap-x-2">
      {tiers.map((t, i) => {
        const goal = i === tiers.length - 1
        return (
          <li key={t} className="flex flex-col items-center">
            <RankEmblem tier={t} className={cn("w-full", !goal && "opacity-80")} />
            <span className={cn("mt-1.5 hidden text-xs sm:block", goal ? "font-semibold text-gray-900" : "text-gray-500")}>{rankName(t)}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function AboutPage() {
  return (
    <PageTransition>
      <article>
        <header className="grid gap-10 pb-16 sm:pb-20 md:grid-cols-[minmax(0,1fr)_250px] md:gap-16 lg:grid-cols-[minmax(0,1fr)_280px]">
          <LoadingCard className="settle w-[200px] max-md:order-first sm:w-[220px] md:w-full [--d:60ms]" />
          <div className="md:order-first md:self-center">
            <h1 className="settle text-5xl leading-[1.02] tracking-tighter sm:text-[4rem]">About me</h1>
            <p className="settle mt-6 max-w-xl text-lg leading-relaxed text-gray-600 [--d:90ms]">
              I&apos;m Caleb. I play jungle on NA, where I climbed to Master. Camp Notes is where I share what helped me:
              guides to the champions I play, the fundamentals that matter on any champion, and tier lists built on real
              games.
            </p>
            <div className="settle mt-9 flex flex-wrap gap-3 [--d:150ms]">
              <Link href="/guides" className={primary}>
                Browse guides
              </Link>
              <a href={OPGG_URL} className={secondary}>
                OP.GG profile
              </a>
            </div>
            <Profile className="settle mt-10 max-w-md [--d:200ms]" />
          </div>
        </header>

        <div className="space-y-20 sm:space-y-28">
          <Section
            title="Bronze to Master"
            intro="I started ranked in 2022 and played only jungle, mostly Wukong. Gold came the same year, then two years stuck in Emerald. Diamond and Master both came in 2025, and now I'm focused on holding Master."
            wide={
              <>
                <Stairs />
                <ClimbedOn />
              </>
            }
          />

          <Section title="Why jungle">
            <blockquote>
              <p className="max-w-3xl font-display text-2xl font-bold leading-snug tracking-tight text-gray-900 sm:text-[2.125rem] sm:leading-tight">
                Jungle is the most impactful role in the game. With macro alone, you control how the game goes.
              </p>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-gray-600">
                Most of the time, anyway. When a lane loses too hard, there&apos;s only so much one jungler can do.
              </p>
            </blockquote>
          </Section>

          <Section title="What's on Camp Notes" intro="The site I wish I'd had during those two years in Emerald.">
            <Offers />
            <dl className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-3">
              {PRINCIPLES.map((p) => (
                <div key={p.title}>
                  <dt className="font-display text-lg font-bold leading-snug tracking-tight text-gray-900">{p.title}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-gray-600">{p.text}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section
            title="Who it's for"
            intro="Any jungler from Iron to Diamond who wants to reach Master, whether you just started jungling or you've been stuck in one rank for a while."
          >
            <RankStrip />
            <p className="mt-8 max-w-xl leading-relaxed text-gray-600">
              Already Master or higher? It can still help, but you probably know most of it already.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/fundamentals" className={primary}>
                Start with the fundamentals
              </Link>
              <Link href="/tierlist" className={secondary}>
                See the tier list
              </Link>
            </div>
            <p className="mt-8 text-sm text-gray-500">
              More about me at{" "}
              <a href={PORTFOLIO_URL} className={link}>
                kimcaleb.com
              </a>
              .
            </p>
          </Section>
        </div>
      </article>
    </PageTransition>
  )
}
