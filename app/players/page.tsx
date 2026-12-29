import type { Metadata } from "next"

import ExampleCard from "@/components/lookup/example-card"
import LookupField from "@/components/lookup/field"
import { PageTransition } from "@/components/motion"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta("Player lookup", "Look up a jungler to see what they do well, what costs them games, and which guide fixes it.", {
  siteCard: true,
})

export default function PlayersPage() {
  return (
    <PageTransition>
      <div className="grid grid-cols-1 items-center gap-x-14 gap-y-14 md:grid-cols-2 lg:min-h-[calc(100svh-16rem)]">
        <div>
          <h1 className="text-[2rem] sm:text-[2.5rem]">Player lookup</h1>
          <p className="mt-3 max-w-md leading-relaxed text-gray-600">
            See how someone jungles: what they do well, what costs them games, and which page here fixes it.
          </p>
          <LookupField className="mt-8" />
        </div>
        <ExampleCard />
      </div>
    </PageTransition>
  )
}
