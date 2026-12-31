import type { Metadata } from "next"

import Gold from "@/components/gold"
import Preview from "@/components/lookup/preview"
import { PageTransition } from "@/components/motion"
import { madeUp } from "@/lib/lookup/made-up"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta("Player lookup", "Look up a jungler to go back over their games: what went well, what didn't, and what to do next time.", {
  siteCard: true,
})

/** Nobody can be looked up yet, and the page says so instead of sending people nowhere. */
export default function PlayersPage() {
  return (
    <PageTransition>
      <div className="grid grid-cols-1 items-center gap-x-14 gap-y-14 md:grid-cols-2 lg:min-h-[calc(100svh-16rem)]">
        <div className="max-w-xl">
          <h1 className="text-[2rem] leading-tight tracking-tighter sm:text-[2.5rem] sm:leading-tight">
            Player <Gold>lookup</Gold>
          </h1>
          <p className="mt-3 max-w-md leading-relaxed text-gray-600">
            Go back over a jungler&apos;s ranked games: what went well, what didn&apos;t, and what to do next time.
          </p>
          <p className="mt-8 max-w-md rounded-2xl border-2 border-dashed border-gray-300 px-5 py-4 leading-relaxed text-gray-600">
            <span className="font-medium text-gray-900">Not open yet.</span> Riot has to approve Camp Notes before it can look anyone up.
            The example shows what you&apos;ll get.
          </p>
        </div>
        <Preview player={madeUp} />
      </div>
    </PageTransition>
  )
}
