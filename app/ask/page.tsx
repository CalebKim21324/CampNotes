import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { PageTransition } from "@/components/motion"
import Ask from "@/components/voice/ask"
import type { Suggestion } from "@/components/voice/suggestions"
import { SHOW_UNRELEASED } from "@/lib/drafts"
import { pageMeta } from "@/lib/meta"
import { soloq } from "@/lib/soloq"
import { voiceData } from "@/lib/voice/data"

/** Not public yet (see SHOW_UNRELEASED), so search engines are asked to leave it out too. */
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
  { question: "When should I invade?", art: { src: "/monsters/raptors.webp", position: "92% 40%" } },
]

export default function AskPage() {
  if (!SHOW_UNRELEASED) notFound()
  return (
    <PageTransition>
      {voiceData ? (
        <Ask data={voiceData} suggestions={suggestions} />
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
