import type { Metadata } from "next"

import GuideCards from "@/components/guide-cards"
import { PageTransition } from "@/components/motion"
import OneTrickCall from "@/components/one-trick-call"

export const metadata: Metadata = {
  title: "Guides",
  description: "In-depth jungle guides for nine champions by a Master jungler.",
}

export default function GuidesPage() {
  return (
    <PageTransition>
      <>
        <h1 className="text-4xl sm:text-5xl">Champion guides</h1>
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-600">
          Nine champions, covered in depth by a Master jungler.
        </p>
        <GuideCards className="mt-14" />
        <OneTrickCall />
      </>
    </PageTransition>
  )
}
