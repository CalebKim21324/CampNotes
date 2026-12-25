import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"

import { getReview } from "@/app/review/store"
import { Points } from "@/components/guide-parts"
import { PageTransition } from "@/components/motion"
import { Rich } from "@/components/rich"
import { BuildNotes } from "@/components/review/build"
import Curve from "@/components/review/curve"
import Fights from "@/components/review/fights"
import { championOf, clock, playedAt } from "@/components/review/format"
import Matchup from "@/components/review/matchup"
import Measures from "@/components/review/measures"
import Plan from "@/components/review/plan"
import { SharedPlayer } from "@/components/review/player"
import ResultTag from "@/components/review/result"
import ScoreCard from "@/components/review/score"
import type { Study } from "@/components/review/types"
import Watch from "@/components/review/watch"
import { soloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const review = await getReview((await params).id)
  return { title: review ? `${championOf(review.champion).name} against ${championOf(review.foe).name}` : "Game review" }
}

/** Heading in a narrow column with the content beside it, like the about page. */
function Section({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-12 gap-y-4 border-t pt-10 sm:pt-12 md:grid-cols-[220px_minmax(0,1fr)]">
      <div>
        <h2 className="text-2xl leading-tight sm:text-[1.75rem]">{title}</h2>
        {intro && <p className="mt-3 max-w-xl text-sm leading-relaxed text-gray-500">{intro}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

const comparedWith = (s: Study, champion: string) =>
  `Compared with ${s.games.toLocaleString("en-US")} games by ${s.players} Challenger junglers from the last ${s.days} days, ${s.sameChampion || "none"} of them on ${champion}.`

/** One game's review: the verdict and score, the recording with its moments, then the fights, the plan, the numbers and what to take away. */
export default async function ReviewPage({ params }: Props) {
  if (process.env.NODE_ENV !== "development") notFound()
  const review = await getReview((await params).id)
  if (!review) notFound()

  const [champion, foe] = [championOf(review.champion), championOf(review.foe)]
  const facts = [
    { label: "KDA", value: review.kda.join(" / ") },
    { label: "Length", value: clock(review.duration) },
    { label: "Played", value: playedAt(review.start) },
    { label: "Patch", value: review.patch },
  ]
  const { plan, comps, study } = review

  return (
    <PageTransition id={review.id}>
      <article>
        <SharedPlayer>
          <Watch
            id={review.id}
            duration={review.duration}
            video={review.video}
            moments={review.moments}
            score={review.score && <ScoreCard score={review.score} champion={review.champion} foe={review.foe} />}
            intro={
              <header>
                <Link href="/review" className="inline-flex items-center gap-1.5 text-sm text-gray-500 transition-colors hover:text-gray-900">
                  <ArrowLeft aria-hidden className="h-4 w-4" />
                  All reviews
                </Link>
                <div className="mt-6 flex items-center gap-4 sm:gap-5">
                  <Matchup champion={champion.id} foe={foe.id} size={72} />
                  <div>
                    <h1 className="text-[1.75rem] leading-tight sm:text-[2.25rem]">
                      {champion.name} against {foe.name}
                    </h1>
                    <dl className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
                      <div>
                        <dt className="sr-only">Result</dt>
                        <dd>
                          <ResultTag win={review.win} />
                        </dd>
                      </div>
                      {facts.map((f) => (
                        <div key={f.label} className="flex gap-1.5">
                          <dt className="text-gray-500">{f.label}</dt>
                          <dd className="font-medium tabular-nums text-gray-900">{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
                <p className="mt-7 max-w-3xl text-lg leading-relaxed text-gray-900">
                  <Rich text={review.verdict} />
                </p>
              </header>
            }
          />

          <div className="mt-20 space-y-20 sm:mt-28 sm:space-y-28">
            {review.fights && review.fights.length > 0 && (
              <Section title="Fights to learn from" intro={review.video ? "Read frame by frame from the recording. Click a time to watch it." : undefined}>
                <Fights fights={review.fights} playable={review.video !== null} />
              </Section>
            )}

            <Section title="How this game should play out" intro="From the two teams alone, before anyone moved.">
              <Plan plan={plan} comps={comps} />
            </Section>

            {review.build && (
              <Section
                title="Your build"
                intro={
                  soloq
                    ? `Pick and win rates are from your tier list: ${champion.name}, ${soloq.rank}, patch ${soloq.patch}. Items finished late mostly come from long games, so compare ones you'd buy at the same point.`
                    : undefined
                }
              >
                <BuildNotes build={review.build} championId={champion.id} name={champion.name} />
              </Section>
            )}

            {(review.measures.length > 0 || review.curve.length > 1) && (
              <Section title="Next to Challenger" intro={study ? comparedWith(study, champion.name) : undefined}>
                {review.measures.length > 0 && <Measures measures={review.measures} />}
                {review.curve.length > 1 && (
                  <div className={cn(review.measures.length > 0 && "mt-14")}>
                    <h3 className="mb-5 text-xl">CS through the game</h3>
                    <Curve curve={review.curve} you={champion.name} foe={foe.name} />
                  </div>
                )}
              </Section>
            )}

            {review.takeaways.length > 0 && (
              <Section title="For your next game">
                <div className="max-w-2xl text-lg">
                  <Points items={review.takeaways} />
                </div>
              </Section>
            )}
          </div>
        </SharedPlayer>
      </article>
    </PageTransition>
  )
}
