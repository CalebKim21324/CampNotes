import Link from "next/link"
import { ArrowRight } from "lucide-react"

import Gold from "@/components/gold"
import LookupField from "@/components/lookup/field"
import { championOf } from "@/components/review/format"
import { lesson, Total } from "@/components/review/game-card"
import Matchup from "@/components/review/matchup"
import ResultTag from "@/components/review/result"
import { secondary } from "@/lib/button"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { examplePath, madeUp } from "@/lib/lookup/made-up"
import { cn } from "@/lib/utils"

/** Player lookup on the homepage: what it's for, next to a few of the example player's scored games. */
export default function HomeLookup({ heading }: { heading: string }) {
  return (
    <section className="band py-12 sm:py-20">
      <div className="wide grid grid-cols-1 items-center gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:gap-x-20">
        <Link href={examplePath} className="lift group block overflow-hidden rounded-2xl border bg-paper transition-colors hover:border-gray-400 max-lg:order-2">
          <span className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b px-4 py-3 text-sm text-gray-600 sm:px-6 sm:py-4">
            <span>
              <span className="font-semibold text-gray-900">Example</span>, with a made-up player
            </span>
            <span className="text-[13px]">50 is a typical Challenger game</span>
          </span>
          <span className="block divide-y px-4 sm:px-6">
            {madeUp.games.slice(0, 4).map((g, i) => (
              <span key={g.id} className={cn("flex items-center gap-4 py-3.5", i > 1 && "max-sm:hidden")}>
                <Matchup champion={championOf(g.champion).id} foe={championOf(g.foe).id} size={44} />
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="flex items-center gap-2.5 font-medium text-gray-900">
                    {championOf(g.champion).name}
                    <ResultTag win={g.win} className="h-5 min-w-0 px-1.5 text-xs" />
                  </span>
                  <span className="mt-1 block text-sm text-gray-600">{lesson(g)}</span>
                </span>
                {g.score && <Total score={g.score.total} label="Score" className="h-9 w-11 shrink-0 text-lg" />}
              </span>
            ))}
          </span>
          <span className="flex items-center gap-1.5 border-t px-4 py-3.5 text-sm font-medium text-gray-900 sm:px-6">
            See the whole page
            <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
          </span>
        </Link>
        <div>
          <h2 className={heading}>
            Go back over <Gold>your own games</Gold>
          </h2>
          <p className="mt-2.5 max-w-md text-gray-600">
            Each jungle game scored next to how Challenger junglers play, with one thing to do better next time.
          </p>
          {ON_THIS_COMPUTER ? (
            <LookupField className="mt-6" />
          ) : (
            <>
              <p className="mt-4 max-w-md text-gray-600">
                <span className="font-medium text-gray-900">Not open yet.</span> Riot has to approve Camp Notes before it can look anyone up.
              </p>
              <Link href={examplePath} className={cn(secondary, "mt-6")}>
                See an example
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
