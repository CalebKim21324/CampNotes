import type { Metadata } from "next"
import { connection } from "next/server"

import Gold from "@/components/gold"
import LookupField from "@/components/lookup/field"
import Preview from "@/components/lookup/preview"
import { PageTransition } from "@/components/motion"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { getCaleb } from "@/lib/lookup/caleb"
import { madeUp } from "@/lib/lookup/made-up"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta("Player lookup", "Look up a jungler to go back over their games: what went well, what didn't, and what to do next time.", {
  siteCard: true,
})

/** The field only finds someone on Caleb's computer. Everywhere else the page says so instead of sending people nowhere. */
function NotOpenYet() {
  return (
    <p className="mt-8 max-w-md rounded-2xl border-2 border-dashed border-gray-300 px-5 py-4 leading-relaxed text-gray-600">
      <span className="font-medium text-gray-900">Not open yet.</span> Riot has to approve Camp Notes before it can look anyone up. The
      example shows what you&apos;ll get.
    </p>
  )
}

export default async function PlayersPage() {
  // His games are read when he opens the page, so none of them end up in a build.
  if (ON_THIS_COMPUTER) await connection()
  const player = (await getCaleb()) ?? madeUp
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
          {ON_THIS_COMPUTER ? <LookupField className="mt-8" /> : <NotOpenYet />}
        </div>
        <Preview player={player} />
      </div>
    </PageTransition>
  )
}
