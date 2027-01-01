import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { championOf, SCORE_PARTS } from "@/components/review/format"
import { lesson } from "@/components/review/game-card"
import Matchup from "@/components/review/matchup"
import { examplePath, madeUp } from "@/lib/lookup/made-up"
import { cn } from "@/lib/utils"

/** What a lookup gives you, in one made-up game: each part of it against a typical Challenger game, and what to work on. */
export default function LookupDemo({ className }: { className?: string }) {
  const game = madeUp.games[0]
  const scores = SCORE_PARTS.map(({ key, label }) => ({ label, score: game.score!.parts.find((p) => p.key === key)?.score ?? 0 }))
  const low = Math.min(...scores.map((s) => s.score))
  return (
    <Link href={examplePath} className={cn("press group block rounded-xl border bg-paper/70 p-4 md:rounded-2xl md:bg-paper md:p-7", className)}>
      <span className="flex items-center gap-4">
        <Matchup champion={championOf(game.champion).id} foe={championOf(game.foe).id} size={40} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-sm font-medium text-gray-900 md:text-base">
            {championOf(game.champion).name} into {championOf(game.foe).name}
          </span>
          <span className="mt-1 block text-xs text-gray-500 md:text-[13px]">Example game, made up</span>
        </span>
        <span className="text-right leading-none">
          <span className="block font-display text-2xl font-semibold tracking-tight tabular-nums text-gray-900 md:text-3xl">{game.score!.total}</span>
          <span className="mt-1 block text-[11px] text-gray-500">out of 100</span>
        </span>
      </span>

      {/* The line down the middle is Challenger's 50, so each bar reads as ahead or behind */}
      <span className="mt-4 block md:mt-6">
        <span className="mb-1 grid grid-cols-[5rem_minmax(0,1fr)_1.75rem] gap-x-2 text-[11px] text-gray-500 md:text-xs">
          <span className="col-start-2 text-center">Challenger</span>
        </span>
        <span className="relative block space-y-2 md:space-y-3">
          {scores.map(({ label, score }) => (
            <span key={label} className="grid grid-cols-[5rem_minmax(0,1fr)_1.75rem] items-center gap-x-2 text-[13px] leading-none">
              <span className="text-gray-600">{label}</span>
              <span className="relative block h-1.5 rounded-sm bg-ink/10">
                <span className={cn("absolute inset-y-0 left-0 rounded-sm", score === low ? "bg-[#E9B02C]" : "bg-gray-500")} style={{ width: `${score}%` }} />
                <span aria-hidden className="absolute -inset-y-1 left-1/2 w-0.5 -translate-x-1/2 rounded-sm bg-gray-900" />
              </span>
              <span className="text-right font-semibold tabular-nums text-gray-900">{score}</span>
            </span>
          ))}
        </span>
      </span>

      <span className="mt-4 flex items-center justify-between gap-3 border-t pt-3.5 text-sm md:mt-6 md:pt-5">
        <span className="min-w-0 leading-snug text-gray-600">
          Next time: <span className="font-medium text-gray-900">{lesson(game)?.replace(/^./, (c) => c.toLowerCase())}</span>
        </span>
        <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
      </span>
    </Link>
  )
}
