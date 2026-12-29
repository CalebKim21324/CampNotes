import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { SplashArt } from "@/components/motion"
import RankEmblem, { rankName } from "@/components/rank-emblem"
import { Rich } from "@/components/rich"
import { ToneMark } from "@/components/review/tone"
import { example } from "@/lib/lookup/example"
import { riotIdText } from "@/lib/lookup/id"

/** The example player's page in short: who, how they rank, and the first habit of each kind. */
export default function ExampleCard({ className }: { className?: string }) {
  const { id, rank, champions, habits } = example
  return (
    <Link
      href="/players/example"
      className={`group block overflow-hidden rounded-2xl border bg-paper transition-colors hover:border-brush/60 ${className ?? ""}`}
    >
      <span className="relative flex aspect-[16/8] items-end bg-gray-900">
        <SplashArt id={champions[0].id} sizes="(min-width: 768px) 520px, 100vw" position="50% 25%" eager />
        <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
        <span className="relative flex items-center gap-3 p-5 text-white">
          {rank && <RankEmblem tier={rank.tier} alt="" className="-my-2 w-14" />}
          <span className="leading-snug">
            <span className="block font-display text-xl font-semibold tracking-tight">{riotIdText(id)}</span>
            {rank && (
              <span className="block text-sm text-white/75">
                {rankName(rank.tier)} {rank.division}, {rank.lp} LP
              </span>
            )}
          </span>
        </span>
      </span>
      <span className="block divide-y px-5">
        {[
          { tone: "better" as const, habit: habits.better[0] },
          { tone: "good" as const, habit: habits.good[0] },
        ].map(({ tone, habit }) => (
          <span key={tone} className="flex gap-3.5 py-4">
            <ToneMark tone={tone} className="mt-0.5" />
            <span className="leading-snug">
              <span className="block font-medium text-gray-900">{habit.title}</span>
              <span className="mt-1 block text-[15px] leading-relaxed text-gray-600">
                <Rich text={habit.evidence} />
              </span>
            </span>
          </span>
        ))}
      </span>
      <span className="flex items-center justify-between gap-4 border-t bg-gray-50 px-5 py-3.5 text-sm">
        <span className="text-gray-500">A made-up player</span>
        <span className="inline-flex items-center gap-1.5 font-medium text-gray-900">
          See the example
          <ArrowRight aria-hidden className="h-4 w-4 text-brushink transition-transform group-hover:translate-x-0.5" />
        </span>
      </span>
    </Link>
  )
}
