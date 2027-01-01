import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import Gold from "@/components/gold"
import ItemIcon from "@/components/item-icon"
import LessonRoute from "@/components/lesson-route"
import Logo from "@/components/logo"
import LookupDemo from "@/components/lookup/demo"
import { PageTransition, SplashArt } from "@/components/motion"
import Portrait from "@/components/portrait"
import RankEmblem, { rankName } from "@/components/rank-emblem"
import TierLetter from "@/components/tier-letter"
import { buttons, primary, secondary } from "@/lib/button"
import { getDdragon } from "@/lib/ddragon"
import { ASK_IS_OPEN, LOOKUP_IS_OPEN } from "@/lib/drafts"
import { contents, points } from "@/lib/fundamentals"
import { writtenGuides } from "@/lib/guides"
import { examplePath } from "@/lib/lookup/made-up"
import { pageMeta } from "@/lib/meta"
import { owner, peak, PORTFOLIO_URL } from "@/lib/owner"
import { roster } from "@/lib/roster"
import { SOLOQ_REFRESH, soloq } from "@/lib/soloq"
import { getSoloqBuild } from "@/lib/soloq-builds"
import type { Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

export const metadata: Metadata = pageMeta("About", "What Camp Notes does for junglers, how it works, and where its data comes from.", { siteCard: true })

/*
 * What Camp Notes is, as a product: what it does, each part shown with a real piece of the site, then where the numbers and the
 * words come from. Who makes it is one short section at the end.
 */

const panel = "rounded-2xl border bg-paper p-5 sm:p-7"

/** One thing the site does: what it is beside a piece of it. `flip` puts the piece on the left on wide screens. */
function Feature({ title, text, href, link, flip, children }: { title: string; text: string; href: string; link: string; flip?: boolean; children: React.ReactNode }) {
  return (
    <section
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] items-center gap-x-10 gap-y-5 lg:gap-x-24",
        flip ? "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]",
      )}
    >
      <div className={cn(flip && "lg:order-last")}>
        <h2 className="section-title">{title}</h2>
        <p className="mt-2 max-w-md leading-relaxed text-gray-600 sm:mt-3">{text}</p>
        <Link href={href} className="group mt-2 inline-flex items-center gap-1.5 py-2 text-sm font-medium text-gray-900 sm:mt-3">
          {link}
          <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
        </Link>
      </div>
      <div className={cn("min-w-0", flip && "lg:order-first")}>{children}</div>
    </section>
  )
}

/** The top of today's tier list. */
function TierPreview() {
  const rows = (["S", "A", "B"] as Tier[]).map((tier) => ({ tier, champions: soloq?.champions.filter((c) => c.tier === tier).slice(0, 5) ?? [] }))
  return (
    <div aria-hidden className={cn(panel, "divide-y !py-1 sm:!py-2")}>
      {rows.map(({ tier, champions }) => (
        <div key={tier} className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3 py-4 sm:grid-cols-[4rem_minmax(0,1fr)] sm:py-5">
          <TierLetter tier={tier} className="pb-0.5 text-2xl sm:text-3xl" />
          <ul className="grid grid-cols-5 gap-2 sm:gap-4">
            {champions.map((c) => (
              <li key={c.id} className="min-w-0 text-center">
                <Portrait id={c.id} size={56} className="mx-auto max-sm:[zoom:0.72]" />
                <span className="mt-2 block truncate text-[11px] tracking-tight text-gray-600 sm:text-xs">{c.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** The core builds most played on the best jungler right now. */
async function BuildPreview() {
  const dd = await getDdragon()
  const champion = soloq?.champions.find((c) => getSoloqBuild(c.id)?.core?.options[0])
  if (!champion) return null
  const options = getSoloqBuild(champion.id)!.core!.options.slice(0, 3)
  return (
    <div aria-hidden className={panel}>
      <div className="flex items-center gap-3.5">
        <Portrait id={champion.id} size={44} />
        <p className="leading-tight">
          <span className="block font-medium text-gray-900">{champion.name}</span>
          <span className="mt-1 block text-[13px] text-gray-500">Core build, patch {soloq!.patch}</span>
        </p>
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_3.5rem_3.5rem] text-right text-[13px] tabular-nums sm:mt-5 sm:grid-cols-[minmax(0,1fr)_5rem_5rem] sm:text-sm">
        <span className="col-start-2 text-gray-500">Pick</span>
        <span className="text-gray-500">Win</span>
        {options.map((o) => (
          <div key={o.key} className="contents [&>*]:mt-3 [&>*]:border-t [&>*]:pt-3">
            <span className="flex gap-1.5">
              {o.key.split(",").filter(Boolean).map((id) => (
                <ItemIcon key={id} id={id} name={dd?.items[id]?.name ?? ""} src={dd?.items[id]?.icon} size={34} />
              ))}
            </span>
            <span className="flex items-center justify-end font-semibold text-gray-900">{o.pick.toFixed(1)}%</span>
            <span className="flex items-center justify-end text-gray-600">{o.winRate.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** A question to Ask Camp Notes and its answer, made from today's tier list so it's never out of date. */
function AskPreview() {
  const top = soloq?.champions.filter((c) => c.tier === "S").slice(0, 3) ?? []
  if (top.length < 3) return null
  return (
    <div aria-hidden className={cn(panel, "text-sm leading-relaxed sm:text-[15px]")}>
      <p className="ml-auto w-fit rounded-2xl rounded-br-md bg-gray-100 px-4 py-2.5 text-gray-900">Who should I play right now?</p>
      <div className="mt-5 flex gap-3.5">
        <Logo className="mt-0.5 h-5 w-5 shrink-0 text-gray-900" />
        <div className="text-gray-900">
          {top[0].name} is the strongest jungler on patch {soloq!.patch}, then {top[1].name} and {top[2].name}.
          <span className="mt-3.5 flex w-fit items-center gap-2 rounded-lg border py-1.5 pl-2 pr-3 text-[13px] text-gray-600">
            <span className="flex gap-1">
              {top.map((c) => (
                <Portrait key={c.id} id={c.id} size={20} />
              ))}
            </span>
            Solo queue tier list
          </span>
        </div>
      </div>
    </div>
  )
}

export default function AboutPage() {
  const [early, ...rest] = contents()
  const guides = writtenGuides().length
  const lessons = [early, ...rest].reduce((n, part) => n + part.entries.length, 0)
  const numbers = [
    ...(soloq ? [{ value: soloq.games.toLocaleString("en-US"), what: `ranked games on patch ${soloq.patch}` }] : []),
    { value: roster.length, what: "junglers with stats" },
    { value: guides, what: "champion guides" },
    { value: lessons, what: "fundamentals lessons" },
  ]
  const sources = [
    ...(soloq
      ? [{ title: "Solo queue", text: `Ranked games from the Riot API: ${soloq.region}, ${soloq.rank}. New games come in every ${SOLOQ_REFRESH}.` }]
      : []),
    { title: "Pro play", text: "Worlds and the top leagues in every region, with match data from Leaguepedia." },
    { title: "Guides and lessons", text: `Written from experience by a jungler who peaked at ${rankName(peak.tier)}, ${peak.lp} LP.` },
    ...(ASK_IS_OPEN ? [{ title: "Ask", text: "Answers are written by Claude, an AI, from the pages on this site, with links to where they came from." }] : []),
  ]
  return (
    <PageTransition>
      <article className="bleed">
        <header className="wide">
          <div className="dark relative isolate flex min-h-[23rem] sm:min-h-[29rem] items-end overflow-hidden rounded-2xl bg-[#0b1115] text-ink lg:min-h-[25rem] lg:items-center">
            <span aria-hidden className="absolute inset-0 -z-10 max-lg:bottom-[42%] lg:left-[30%]">
              <SplashArt src="/monsters/blue-buff.webp" still eager position="50% 30%" sizes="(min-width: 768px) 1100px, 700px" />
              <span className="absolute inset-0 bg-gradient-to-t from-[#0b1115] to-transparent to-50% lg:bg-gradient-to-r lg:to-45%" />
            </span>
            <div className="p-5 sm:p-8 lg:p-12">
              <h1 className="page-title settle">
                About <Gold>Camp Notes</Gold>
              </h1>
              <p className="settle mt-3 max-w-md lg:max-w-[19rem] xl:max-w-md leading-relaxed text-gray-700 [--d:90ms] sm:mt-4">
                Camp Notes helps junglers prepare for ranked: which champion to pick, what to build, and what to do once the game starts. It&apos;s free, with no
                account.
              </p>
              <div className={cn(buttons, "settle mt-6 [--d:150ms]")}>
                <Link href="/tierlist" className={primary}>
                  See the tier list
                </Link>
                <Link href="/guides" className={secondary}>
                  Browse guides
                </Link>
              </div>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-gray-200 sm:mt-4 md:grid-cols-4">
            {numbers.map((n) => (
              <div key={n.what} className="flex flex-col-reverse justify-end bg-paper px-4 py-4 sm:px-7 sm:py-5">
                <dt className="mt-1 text-[13px] leading-snug text-gray-600 sm:text-sm">{n.what}</dt>
                <dd className="font-display text-xl font-semibold leading-tight tracking-tight tabular-nums text-gray-900 sm:text-2xl">{n.value}</dd>
              </div>
            ))}
          </dl>
        </header>

        <div className="wide mt-14 space-y-14 sm:mt-28 sm:space-y-28">
          {soloq && (
            <Feature title="Know what to pick" text="Junglers ranked from real games, for solo queue and for pro play. Filter by class, or open a champion to see why they're there." href="/tierlist" link="Open the tier list">
              <TierPreview />
            </Feature>
          )}
          <Feature flip title="Build it right" text="Runes, items and skill orders from what players actually run on the current patch, with how often each one is picked and how often it wins." href={soloq ? `/champions/${soloq.champions[0].slug}` : "/tierlist"} link="See a champion">
            <BuildPreview />
          </Feature>
          <Feature title="Learn the role" text={`${guides} guides that follow a champion from the first clear to teamfights, and ${lessons} short lessons that help on any of them.`} href="/fundamentals" link="Start with the fundamentals">
            <div className={panel}>
              <LessonRoute entries={early.entries.slice(0, 3)} lines={points} base="/fundamentals" />
            </div>
          </Feature>
          <Feature
            flip
            title="Review your games"
            text={`Look up a player and see each jungle game scored next to how Challenger junglers play, with one thing to do better next time.${LOOKUP_IS_OPEN ? "" : " It opens once Riot approves it."}`}
            href={LOOKUP_IS_OPEN ? "/players" : examplePath}
            link={LOOKUP_IS_OPEN ? "Look up a player" : "See an example"}
          >
            <LookupDemo />
          </Feature>
          {ASK_IS_OPEN && (
            <Feature title="Ask between games" text="Type a jungle question and get a short answer from the tier lists, builds and guides here, with a link to the page it came from." href="/ask" link="Ask a question">
              <AskPreview />
            </Feature>
          )}
        </div>

        <section className="band mt-14 py-10 sm:mt-28 sm:py-16">
          <div className="wide">
            <h2 className="section-title">Where it comes from</h2>
            <dl className={cn("mt-5 grid gap-x-10 gap-y-5 sm:mt-7 sm:grid-cols-2", sources.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
              {sources.map((s) => (
                <div key={s.title} className="border-t pt-4">
                  <dt className="font-medium text-gray-900">{s.title}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-gray-600">{s.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* The guides link here for who wrote them. */}
        <section id="who" className="wide mt-10 flex scroll-mt-28 flex-col gap-5 sm:mt-16 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5">
            <RankEmblem tier={peak.tier} alt="" className="-my-2 w-16 shrink-0 sm:w-20" />
            <div>
              <h2 className="text-base sm:text-lg">Made by Caleb Kim</h2>
              <p className="mt-1 max-w-lg text-sm leading-relaxed text-gray-600">
                Builds the site and writes the guides. Jungle main, peak {rankName(peak.tier)} {peak.lp} LP on {owner.region}.
              </p>
            </div>
          </div>
          <a href={PORTFOLIO_URL} className={cn(secondary, "self-start sm:self-center")}>
            Contact
          </a>
        </section>
      </article>
    </PageTransition>
  )
}
