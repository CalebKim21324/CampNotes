import type { Metadata } from "next"
import Link from "next/link"

import { PageTransition } from "@/components/motion"
import Ask from "@/components/voice/ask"
import { pageMeta } from "@/lib/meta"
import { voiceData } from "@/lib/voice/data"

/** Not public yet: nothing on the site links here, and search engines are asked to leave it out. */
export const metadata: Metadata = {
  ...pageMeta("Ask Camp Notes", "Ask about a champion, a build or how to jungle, and get an answer from Camp Notes' own pages.", {
    siteCard: true,
  }),
  robots: { index: false, follow: false },
}

export default function AskPage() {
  return (
    <PageTransition>
      <div className="max-w-2xl">
        <h1 className="text-[2rem] sm:text-[2.5rem]">Ask Camp Notes</h1>
        <p className="mt-4 text-base leading-relaxed text-gray-600">
          Ask about a champion, a build or how to jungle. An AI answers from Camp Notes&apos; tier list, builds, guides and
          fundamentals, and links the pages it used.
        </p>
        {voiceData ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Your questions go to ElevenLabs, which runs the AI. Stats are from patch {voiceData.patch}, {voiceData.region},{" "}
              {voiceData.rank}.
            </p>
            <Ask data={voiceData} />
          </>
        ) : (
          <div className="mt-10">
            <h2 className="text-2xl">There&apos;s no solo queue data yet</h2>
            <p className="mt-3 leading-relaxed text-gray-600">Answers start from it, so there&apos;s nothing to ask about until it&apos;s in.</p>
            <Link
              href="/tierlist/pro"
              className="press mt-6 inline-flex h-10 items-center rounded-lg border px-5 text-sm font-medium text-gray-900 hover:bg-gray-100"
            >
              See pro play
            </Link>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
