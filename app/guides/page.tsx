import type { Metadata } from "next"

import AuthorLine from "@/components/author-line"
import GuideCards from "@/components/guide-cards"
import { PageTransition } from "@/components/motion"
import OneTrickCall from "@/components/one-trick-call"
import { guidesLine } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta(
  "Champion guides",
  "Guides to the champions I play, from a peak Master jungler: first clear, builds, matchups and teamfights.",
)

export default function GuidesPage() {
  return (
    <PageTransition>
      <>
        <h1 className="text-[1.625rem] sm:text-[2rem]">Champion guides</h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-gray-600">
          {guidesLine()}
        </p>
        <AuthorLine className="mt-5 sm:mt-7" />
        <GuideCards className="mt-9 sm:mt-12" />
        <OneTrickCall />
      </>
    </PageTransition>
  )
}
