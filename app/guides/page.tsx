import type { Metadata } from "next"
import Link from "next/link"

import GuideCards from "@/components/guide-cards"
import { PageTransition } from "@/components/motion"
import OneTrickCall from "@/components/one-trick-call"
import RankEmblem, { rankName } from "@/components/rank-emblem"
import { caleb, guidesLine } from "@/lib/guides"
import { owner } from "@/lib/owner"

export const metadata: Metadata = {
  title: "Guides",
  description: "Jungle guides by a Master jungler: first clear, builds, matchups and teamfights, one champion at a time.",
}

export default function GuidesPage() {
  return (
    <PageTransition>
      <>
        <h1 className="text-4xl sm:text-5xl">Champion guides</h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-600">
          {guidesLine()}
        </p>
        {owner.rank && (
          <Link href="/about" className="group mt-7 inline-flex items-center gap-3">
            <RankEmblem tier={owner.rank.tier} alt="" className="-my-2 w-14 shrink-0" />
            <span className="leading-tight">
              <span className="block font-medium text-gray-900 group-hover:text-brushink">{caleb.name}</span>
              <span className="block text-sm text-gray-500">
                {rankName(owner.rank.tier)} jungler, {owner.region}
              </span>
            </span>
          </Link>
        )}
        <GuideCards className="mt-14" />
        <OneTrickCall />
      </>
    </PageTransition>
  )
}
