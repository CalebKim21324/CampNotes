import type { Metadata } from "next"

import GuideCards from "@/components/guide-cards"

export const metadata: Metadata = {
  title: "Guides",
  description: "In-depth jungle guides for Wukong, Xin Zhao and Naafiri by a Master jungler.",
}

export default function GuidesPage() {
  return (
    <>
      <h1 className="text-4xl sm:text-5xl">Champion guides</h1>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-gray-600">
        Written by a Master jungler, and only on champions played at that level.
      </p>
      <GuideCards className="mt-14" />
    </>
  )
}
