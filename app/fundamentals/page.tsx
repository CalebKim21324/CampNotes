import type { Metadata } from "next"

import { CrabOptions, FarmSplit, MapRuleSection, OpeningTimeline, Pets, RuleText, SmiteStages } from "@/components/fundamentals"
import { PageTransition } from "@/components/motion"
import { Rich } from "@/components/rich"
import { CHECKED_ON, mapRules, published, rules } from "@/lib/fundamentals"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Jungle fundamentals",
  description: "Which jungle pet to pick, the 70/30 farming rule, the second scuttle crab, and 1,000 Smite by 5:30.",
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
    <div id={id} className={cn("scroll-mt-28", divider && "border-t pt-14 sm:pt-20")}>
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      <p className="mt-3 max-w-xl text-lg leading-relaxed text-gray-600">{intro}</p>
      {note}
      <div className="mt-14 space-y-20 sm:mt-20 sm:space-y-28">{children}</div>
    </div>
  )
}

export default function FundamentalsPage() {
  const [farm, crab, smite] = rules
  const map = published(mapRules)
  return (
    <PageTransition>
      <article className="space-y-20 sm:space-y-28">
        <header>
          <h1 className="text-4xl sm:text-5xl">Jungle fundamentals</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-600">
            What to get right every game, whichever champion you play. By Caleb Kim, Master jungler.
          </p>
        </header>

        <Part id="first-six-minutes" title="The first six minutes" intro="Your pet, your farm, and the fight for level 6.">
          <section id="pets">
            <h3 className="text-2xl sm:text-3xl">Pick your pet</h3>
            <p className="mb-8 mt-3 max-w-2xl leading-relaxed text-gray-700">
              <Rich text="All three clear the same and upgrade your Smite the same. What differs is the **bonus once your pet is fully grown**, so pick the one that **fits your champion**." />
            </p>
            <Pets />
          </section>

          <section id={farm.id} className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <h3 className="text-2xl sm:text-3xl">{farm.title}</h3>
              <RuleText rule={farm} full className="mt-4" />
            </div>
            <FarmSplit className="self-center" />
          </section>

          <section id={crab.id}>
            <h3 className="text-2xl sm:text-3xl">{crab.title}</h3>
            <RuleText rule={crab} full className="mb-8 mt-4 max-w-2xl" />
            <OpeningTimeline />
            <h4 className="mb-5 mt-12 font-display text-xl font-bold tracking-tight text-gray-900">Your three plays</h4>
            <CrabOptions />
          </section>

          <section id={smite.id} className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <h3 className="text-2xl sm:text-3xl">{smite.title}</h3>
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
                  <span className="font-medium text-gray-900">Drafts.</span> Generic advice, waiting on Caleb&apos;s own
                  take. They show in previews only, never on the live site.
                </p>
              )
            }
          >
            {map.map((rule) => (
              <MapRuleSection key={rule.id} rule={rule} />
            ))}
          </Part>
        )}

        <p className="text-sm text-gray-500">Game numbers checked on patch {CHECKED_ON}.</p>
      </article>
    </PageTransition>
  )
}
