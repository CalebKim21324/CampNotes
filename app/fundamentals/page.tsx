import type { Metadata } from "next"

import {
  CrabOptions,
  DraftTag,
  FarmSplit,
  FirstCampSection,
  MapRuleSection,
  OpeningTimeline,
  Pets,
  RuleText,
  SectionNumber,
  SmiteStages,
} from "@/components/fundamentals"
import AuthorLine from "@/components/author-line"
import { PageTransition } from "@/components/motion"
import PageContents from "@/components/page-contents"
import { Rich } from "@/components/rich"
import { CHECKED_ON, contents, firstCamp, mapRules, published, rules, type Entry } from "@/lib/fundamentals"
import { pageMeta } from "@/lib/meta"
import { players } from "@/lib/players"
import { cn } from "@/lib/utils"

export const metadata: Metadata = pageMeta(
  "Jungle fundamentals",
  "The first six minutes, from your pet and a buff or raptor start to 1,000 Smite by 5:30, then reading the map: tracking, ganking, invading, recalling and trading.",
)

const clid = players.find((p) => p.name === "Clid")

/** Where the page's advice comes from, in Caleb's words. */
function LearnedFrom() {
  return (
    <p className="mt-4 max-w-2xl leading-relaxed text-gray-600">
      Learned by playing a lot, and by watching a lot of Challenger junglers,{" "}
      {clid ? (
        <a
          href={clid.channel}
          className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-4 transition-colors hover:text-brushink hover:decoration-brush"
        >
          Clid
        </a>
      ) : (
        "Clid"
      )}{" "}
      most of all.
    </p>
  )
}

/** The title of one part of the page and what it covers, with its sections below. */
function Part({
  id,
  title,
  intro,
  divider,
  note,
  children,
}: {
  id: string
  title: string
  intro: string
  divider?: boolean
  note?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div id={id} className={cn("scroll-mt-28", divider && "border-t pt-10 sm:pt-16")}>
      <h2 className="text-xl sm:text-2xl">{title}</h2>
      <p className="mt-2 max-w-xl text-base leading-relaxed text-gray-600">{intro}</p>
      {note}
      <div className="mt-9 space-y-14 sm:mt-14 sm:space-y-24">{children}</div>
    </div>
  )
}

/** Both parts and their numbered sections, linking down the page. */
function Contents({ parts }: { parts: { id: string; title: string; entries: Entry[] }[] }) {
  return (
    <nav id="contents" aria-label="On this page" className={cn("mt-7 grid gap-x-12 gap-y-6 border-t pt-6 sm:mt-9 sm:pt-7", parts.length > 1 && "sm:grid-cols-2")}>
      {parts.map((part) => (
        <div key={part.id}>
          <a href={`#${part.id}`} className="text-sm font-medium text-gray-500 hover:text-gray-900">
            {part.title}
          </a>
          <ol className="mt-1.5 sm:mt-3">
            {part.entries.map((e, i) => (
              <li key={e.id}>
                <a
                  href={`#${e.id}`}
                  className="flex items-baseline gap-3 rounded-md py-2 text-gray-900 sm:py-1.5 transition-colors hover:text-brushink"
                >
                  <span className="w-5 shrink-0 font-display text-sm font-semibold tabular-nums text-brushink">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>{e.title}</span>
                  {e.draft && <DraftTag />}
                </a>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </nav>
  )
}

export default function FundamentalsPage() {
  const [farm, crab, smite] = rules
  const map = published(mapRules)
  const [start] = published([firstCamp])
  // Sections after the first-camp comparison move down a number while it shows.
  const shift = start ? 1 : 0
  const parts = contents()
  return (
    <PageTransition>
      <article className="space-y-12 sm:space-y-20">
        <header>
          <h1 className="text-[1.625rem] sm:text-[2rem]">Jungle fundamentals</h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-gray-600">
            What to get right every game, whichever champion you play.
          </p>
          <AuthorLine className="mt-5" />
          <LearnedFrom />
          <Contents parts={parts} />
        </header>
        <PageContents parts={parts.map((p) => ({ id: p.id, title: p.title, entries: p.entries.map(({ id, title }) => ({ id, title })) }))} after="contents" />

        <Part id="first-six-minutes" title="The first six minutes" intro="Your pet, your farm, and the fight for level 6.">
          <section id="pets">
            <SectionNumber n={1} />
            <h3 className="text-lg sm:text-xl">Pick your pet</h3>
            <p className="mb-6 mt-2.5 max-w-2xl sm:mb-8 leading-relaxed text-gray-700">
              <Rich text="All three clear the same and upgrade your Smite the same. What differs is the **bonus once your pet is fully grown**, so pick the one that **fits your champion**." />
            </p>
            <Pets />
          </section>

          {start && <FirstCampSection n={2} />}

          <section id={farm.id} className="grid gap-6 lg:grid-cols-2 lg:gap-16">
            <div>
              <SectionNumber n={2 + shift} />
              <h3 className="text-lg sm:text-xl">{farm.title}</h3>
              <RuleText rule={farm} full className="mt-4" />
            </div>
            <FarmSplit className="self-center" />
          </section>

          <section id={crab.id}>
            <SectionNumber n={3 + shift} />
            <h3 className="text-lg sm:text-xl">{crab.title}</h3>
            <RuleText rule={crab} full className="mb-6 mt-3 max-w-2xl sm:mb-8" />
            <OpeningTimeline />
            <h4 className="mb-4 mt-9 font-display text-base font-semibold sm:text-lg tracking-tight text-gray-900">Your three plays</h4>
            <CrabOptions />
          </section>

          <section id={smite.id} className="grid gap-6 lg:grid-cols-2 lg:gap-16">
            <div>
              <SectionNumber n={4 + shift} />
              <h3 className="text-lg sm:text-xl">{smite.title}</h3>
              <RuleText rule={smite} full className="mt-4" />
            </div>
            <SmiteStages className="self-center" />
          </section>
        </Part>

        {map.length > 0 && (
          <Part
            id="reading-the-map"
            title="Reading the map"
            intro="Once your first clear is done: where their jungler is, which lanes to gank, and when to take what."
            divider
            note={
              map.some((r) => r.draft) && (
                <p className="mt-8 max-w-2xl rounded-xl border-2 border-dashed border-gray-300 p-5 text-sm leading-relaxed text-gray-600">
                  <span className="font-medium text-gray-900">Drafts.</span> Generic advice, waiting on my own
                  take. They show in previews only, never on the live site.
                </p>
              )
            }
          >
            {map.map((rule, i) => (
              <MapRuleSection key={rule.id} rule={rule} n={i + 1} />
            ))}
          </Part>
        )}

        <p className="text-sm text-gray-500">Game numbers checked on patch {CHECKED_ON}.</p>
      </article>
    </PageTransition>
  )
}
