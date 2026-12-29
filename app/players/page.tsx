import type { Metadata } from "next"

import LookupField from "@/components/lookup/field"
import Preview from "@/components/lookup/preview"
import { PageTransition } from "@/components/motion"
import { getCaleb } from "@/lib/lookup/caleb"
import { pageMeta } from "@/lib/meta"
import { cn } from "@/lib/utils"

export const metadata: Metadata = pageMeta("Player lookup", "Look up a jungler to go back over their games: what went well, what didn't, and what to do next time.", {
  siteCard: true,
})

/** His games are read when someone opens the page, so none of them end up in a build. */
export const dynamic = "force-dynamic"

export default async function PlayersPage() {
  const caleb = await getCaleb()
  return (
    <PageTransition>
      <div className={cn("grid grid-cols-1 items-center gap-x-14 gap-y-14 lg:min-h-[calc(100svh-16rem)]", caleb && "md:grid-cols-2")}>
        <div className="max-w-xl">
          <h1 className="text-[1.625rem] sm:text-[2rem]">Player lookup</h1>
          <p className="mt-3 max-w-md leading-relaxed text-gray-600">
            Go back over a jungler&apos;s ranked games: what went well, what didn&apos;t, and what to do next time.
          </p>
          <LookupField className="mt-8" />
        </div>
        {caleb && <Preview player={caleb} />}
      </div>
    </PageTransition>
  )
}
