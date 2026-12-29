import Link from "next/link"

import LookupField from "@/components/lookup/field"
import { riotIdText, type RiotId } from "@/lib/lookup/id"
import type { Problem } from "@/lib/lookup/types"

/** Why a lookup came back empty, and what to do about it. */
const PROBLEMS: Record<Problem, { title: string; text: string }> = {
  "not-connected": {
    title: "Player lookup isn't open yet",
    text: "Riot still has to approve Camp Notes before it can look anyone up. Until then, the example shows what you'll get.",
  },
  "not-found": {
    title: "No player by that name",
    text: "Check the spelling, and the tag after the #. Only North American accounts can be looked up for now.",
  },
  "no-games": {
    title: "No ranked jungle games",
    text: "This player hasn't jungled in ranked this season, so there's nothing to learn from yet.",
  },
  busy: {
    title: "Too many lookups right now",
    text: "Riot limits how fast Camp Notes can ask. Wait a minute, then try again.",
  },
}

export default function Nothing({ id, problem }: { id: RiotId; problem: Problem }) {
  const { title, text } = PROBLEMS[problem]
  return (
    <div className="max-w-xl">
      <p className="break-words text-gray-500">{riotIdText(id)}</p>
      <h1 className="mt-1.5 text-[2rem] leading-tight sm:text-[2.5rem]">{title}</h1>
      <p className="mt-4 leading-relaxed text-gray-600">{text}</p>
      <LookupField initial={riotIdText(id)} className="mt-9" />
      <Link
        href="/players/example"
        className="press mt-6 inline-flex h-11 items-center rounded-lg border px-5 text-sm font-medium text-gray-900 hover:bg-gray-100"
      >
        See the example
      </Link>
    </div>
  )
}
