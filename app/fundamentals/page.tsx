import type { Metadata } from "next"

import { CrabOptions, FarmSplit, OpeningTimeline, Pets, RuleText, SmiteStages } from "@/components/fundamentals"
import { PageTransition } from "@/components/motion"
import { Rich } from "@/components/rich"
import { CHECKED_ON, rules } from "@/lib/fundamentals"

export const metadata: Metadata = {
  title: "Jungle fundamentals",
  description: "Which jungle pet to pick, the 70/30 farming rule, the second scuttle crab, and 1,000 Smite by 5:30.",
}

export default function FundamentalsPage() {
  const [farm, crab, smite] = rules
  return (
    <PageTransition>
      <article className="space-y-20 sm:space-y-28">
        <header>
          <h1 className="text-4xl sm:text-5xl">Jungle fundamentals</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-600">
            What to get right every game, whichever champion you play. By Caleb Kim, Master jungler.
          </p>
        </header>

        <section id="pets">
          <h2 className="text-3xl">Pick your pet</h2>
          <p className="mb-8 mt-3 max-w-2xl leading-relaxed text-gray-700">
            <Rich text="All three clear the same and upgrade your Smite the same. What differs is the **bonus once your pet is fully grown**, so pick the one that **fits your champion**." />
          </p>
          <Pets />
        </section>

        <section id={farm.id} className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl">{farm.title}</h2>
            <RuleText rule={farm} full className="mt-4" />
          </div>
          <FarmSplit className="self-center" />
        </section>

        <section id={crab.id}>
          <h2 className="text-3xl">{crab.title}</h2>
          <RuleText rule={crab} full className="mb-8 mt-4 max-w-2xl" />
          <OpeningTimeline />
          <h3 className="mb-5 mt-12 text-xl">Your three plays</h3>
          <CrabOptions />
        </section>

        <section id={smite.id} className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-3xl">{smite.title}</h2>
            <RuleText rule={smite} full className="mt-4" />
          </div>
          <SmiteStages className="self-center" />
        </section>

        <p className="text-sm text-gray-500">Game numbers checked on patch {CHECKED_ON}.</p>
      </article>
    </PageTransition>
  )
}
