import type { Metadata } from "next"

import AuthorLine from "@/components/author-line"
import Gold from "@/components/gold"
import GuideCards from "@/components/guide-cards"
import { PageTransition } from "@/components/motion"
import OneTrickCall from "@/components/one-trick-call"
import { guidesLine } from "@/lib/guides"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta(
  "Champion guides",
  "Guides to the champions I play, from a peak Master jungler: first clear, builds, when to gank and teamfights.",
)

export default function GuidesPage() {
  return (
    <PageTransition>
      <div className="bleed">
        <div className="wide">
          <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 sm:gap-y-5">
            <div>
              <h1 className="page-title">
                Champion <Gold>guides</Gold>
              </h1>
              <p className="mt-2 max-w-xl text-base sm:mt-4 leading-relaxed text-gray-600">{guidesLine()}</p>
            </div>
            <AuthorLine />
          </header>
          <GuideCards className="mt-5 sm:mt-12" />
          <OneTrickCall />
        </div>
      </div>
    </PageTransition>
  )
}
