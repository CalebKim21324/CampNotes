import type { Metadata } from "next"

import {
  CrabOptions,
  DraftTag,
  FarmSplit,
  FirstCamp,
  MapRuleBody,
  OpeningTimeline,
  Pets,
  RuleText,
  SmiteStages,
} from "@/components/fundamentals"
import Lesson from "@/components/lesson"
import LessonPicture from "@/components/lesson-picture"
import { PageTransition } from "@/components/motion"
import Gold from "@/components/gold"
import PhoneMore from "@/components/phone-more"
import { Rich } from "@/components/rich"
import { CHECKED_ON, firstCamp, mapRules, points, published, rules } from "@/lib/fundamentals"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta(
  "Jungle fundamentals",
  "The first six minutes, from your pet and a buff or raptor start to 1,000 Smite by 5:30, then reading the map: tracking, ganking, invading, recalling and trading.",
)

/** One part of the page: its title, and its lessons as stops on a route. */
function Part({ id, title, note, children }: { id: string; title: string; note?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 sm:scroll-mt-28">
      <h2 className="text-xl sm:text-2xl">{title}</h2>
      {note}
      <div className="mt-2 sm:mt-4">{children}</div>
    </section>
  )
}

export default function FundamentalsPage() {
  const [farm, crab, smite] = rules
  const map = published(mapRules)
  const [start] = published([firstCamp])
  // Lessons after the first-camp comparison move down a number while it shows.
  const shift = start ? 1 : 0
  return (
    <PageTransition>
      <article className="space-y-8 sm:space-y-14">
        <header>
          <h1 className="page-title">
            Jungle <Gold>fundamentals</Gold>
          </h1>
          <p className="mt-2 max-w-xl text-base leading-relaxed text-gray-600 sm:mt-3">
            What to get right every game, whichever champion you play. Open the ones you want to read up on.
          </p>
        </header>

        <Part id="first-six-minutes" title="The first six minutes">
          <Lesson id="pets" picture={<LessonPicture id="pets" n={1} />} title="Pick your pet" point={points.pets}>
            <p className="mb-5 max-w-2xl leading-relaxed text-gray-700 sm:mb-7">
              <Rich text="All three clear the same and upgrade your Smite the same. What differs is the **bonus once your pet is fully grown**, so pick the one that **fits your champion**." />
            </p>
            <Pets />
          </Lesson>

          {start && (
            <Lesson id={start.id} picture={<LessonPicture id={start.id} n={2} />} title={start.title} point={points[start.id]} mark={start.draft && <DraftTag />}>
              <FirstCamp />
            </Lesson>
          )}

          <Lesson id={farm.id} picture={<LessonPicture id={farm.id} n={2 + shift} />} title={farm.title} point={points[farm.id]}>
            <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
              <RuleText rule={farm} full />
              <FarmSplit className="self-center" />
            </div>
          </Lesson>

          <Lesson id={crab.id} picture={<LessonPicture id={crab.id} n={3 + shift} />} title={crab.title} point={points[crab.id]}>
            <RuleText rule={crab} full className="mb-6 max-w-2xl sm:mb-8" />
            <PhoneMore label="The first six minutes, on the clock">
              <div className="max-sm:pt-4">
                <OpeningTimeline />
              </div>
            </PhoneMore>
            <h4 className="mb-4 mt-7 font-display text-base font-semibold tracking-tight text-gray-900 sm:mt-9 sm:text-lg">Your three plays</h4>
            <CrabOptions />
          </Lesson>

          <Lesson id={smite.id} picture={<LessonPicture id={smite.id} n={4 + shift} />} title={smite.title} point={points[smite.id]}>
            <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
              <RuleText rule={smite} full />
              <SmiteStages className="self-center" />
            </div>
          </Lesson>
        </Part>

        {map.length > 0 && (
          <Part
            id="reading-the-map"
            title="Reading the map"
            note={
              map.some((r) => r.draft) && (
                <p className="mt-4 max-w-2xl rounded-xl border-2 border-dashed border-gray-300 p-5 text-sm leading-relaxed text-gray-600">
                  <span className="font-medium text-gray-900">Drafts.</span> Generic advice, waiting on my own
                  take. They show in previews only, never on the live site.
                </p>
              )
            }
          >
            {map.map((rule, i) => (
              <Lesson key={rule.id} id={rule.id} picture={<LessonPicture id={rule.id} n={i + 1} />} title={rule.title} point={points[rule.id]} mark={rule.draft && <DraftTag />}>
                <MapRuleBody rule={rule} />
              </Lesson>
            ))}
          </Part>
        )}

        <p className="text-sm text-gray-500">Game numbers checked on patch {CHECKED_ON}.</p>
      </article>
    </PageTransition>
  )
}
