import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { PageTransition } from "@/components/motion"
import Ask from "@/components/voice/ask"
import type { Suggestion } from "@/components/voice/suggestions"
import { ON_THIS_COMPUTER } from "@/lib/drafts"
import { pageMeta } from "@/lib/meta"
import { soloq } from "@/lib/soloq"
import { voiceData } from "@/lib/voice/data"

/** Only on the owner's computer (see ON_THIS_COMPUTER), so search engines are asked to leave it out too. */
export const metadata: Metadata = {
  ...pageMeta("Ask Camp Notes", "Ask about a champion, a build or how to jungle, and get an answer from Camp Notes' own pages.", {
    siteCard: true,
  }),
  robots: { index: false, follow: false },
}

/** One of each kind of question it can answer: the tier list, a guide, a build and the fundamentals. */
const suggestions: Suggestion[] = [
  { question: "Who are the best junglers right now?", champion: soloq?.champions[0]?.id },
  { question: "How do I first clear on Wukong?", champion: "MonkeyKing" },
  { question: "What do I build on Lee Sin?", champion: "LeeSin" },
  { question: "When should I invade?", art: { src: "/monsters/raptors.webp", position: "38% 50%" } },
]

export default function AskPage() {
  if (!ON_THIS_COMPUTER) notFound()
  return (
    <PageTransition>
      {voiceData ? (
        <Ask data={{ patch: voiceData.patch, region: voiceData.region, rank: voiceData.rank }} suggestions={suggestions} />
      ) : (
        <div className="mx-auto max-w-[44rem]">
          <h1 className="text-[1.625rem] sm:text-[2rem]">Ask Camp Notes</h1>
          <p className="mt-3 leading-relaxed text-gray-600">
            Answers start from the solo queue tier list, and there&apos;s no data for it yet.
          </p>
          <Link
            href="/tierlist/pro"
            className="press mt-6 inline-flex h-10 items-center rounded-lg border px-5 text-sm font-medium text-gray-900 hover:bg-gray-100"
          >
            See pro play
          </Link>
        </div>
      )}
    </PageTransition>
  )
}
