import type { Metadata } from "next"

import AuthorLine from "@/components/author-line"
import GuideCards from "@/components/guide-cards"
import { PageTransition } from "@/components/motion"
import OneTrickCall from "@/components/one-trick-call"
import { guidesLine } from "@/lib/guides"

export const metadata: Metadata = {
  title: "Guides",
  description: "Jungle guides by a Master jungler: first clear, builds, matchups and teamfights, one champion at a time.",
}

export default function GuidesPage() {
  return (
    <PageTransition>
      <>
        <h1 className="text-[2rem] sm:text-[2.5rem]">Champion guides</h1>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">
          {guidesLine()}
        </p>
        <AuthorLine className="mt-7" />
        <GuideCards className="mt-14" />
        <OneTrickCall />
      </>
    </PageTransition>
  )
}
