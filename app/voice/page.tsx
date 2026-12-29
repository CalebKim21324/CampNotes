import type { Metadata } from "next"
import Link from "next/link"

import { PageTransition } from "@/components/motion"
import VoiceAgent from "@/components/voice/voice-agent"
import { pageMeta } from "@/lib/meta"
import { voiceData } from "@/lib/voice/data"

/** A prototype: nothing on the site links here, and search engines are asked to leave it out. */
export const metadata: Metadata = {
  ...pageMeta("Ask Camp Notes", "Ask about a jungler and hear the answer, from the Camp Notes solo queue tier list.", { siteCard: true }),
  robots: { index: false, follow: false },
}

export default function VoicePage() {
  return (
    <PageTransition>
      <div className="max-w-2xl">
        <h1 className="text-[2rem] sm:text-[2.5rem]">Ask Camp Notes</h1>
        <p className="mt-4 text-base leading-relaxed text-gray-600">
          Ask about a jungler and get a short answer out loud. You&apos;ll hear an AI voice, and its numbers come from the
          solo queue tier list.
        </p>
        {voiceData ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Patch {voiceData.patch}: {voiceData.champions.length} junglers in {voiceData.games.toLocaleString("en-US")} ranked games
              from {voiceData.region}, {voiceData.rank}.
            </p>
            <VoiceAgent data={voiceData} />
          </>
        ) : (
          <div className="mt-10">
            <h2 className="text-2xl">There&apos;s no solo queue data yet</h2>
            <p className="mt-3 leading-relaxed text-gray-600">The agent answers from it, so there&apos;s nothing to ask about until it&apos;s in.</p>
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
