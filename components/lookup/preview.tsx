import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { SplashArt } from "@/components/motion"
import { rankText } from "@/components/lookup/hero"
import RankEmblem from "@/components/rank-emblem"
import { championOf } from "@/components/review/format"
import { lesson, Total } from "@/components/review/game-card"
import Matchup from "@/components/review/matchup"
import ResultTag from "@/components/review/result"
import { profileIconUrl } from "@/lib/champions"
import { examplesOf } from "@/lib/lookup/examples"
import { playerPath, riotIdText } from "@/lib/lookup/id"
import { examplePath, madeUp } from "@/lib/lookup/made-up"
import type { Player } from "@/lib/lookup/types"

/**
 * A player's page in short, as the example of what a lookup gives: who it is, and a few games with what to learn from each.
 * It's Caleb's own on his computer, and the made-up player's for everyone else.
 */
export default function Preview({ player }: { player: Player }) {
  const { id, region, icon, rank, peak, champions, games } = player
  const invented = player === madeUp
  const examples = examplesOf(games)
  const shown = peak ?? rank
  const whose = invented ? "their" : "my"
  return (
    <Link
      href={invented ? examplePath : playerPath(region, id)}
      className="group block overflow-hidden rounded-2xl border bg-paper transition-colors hover:border-brush/60"
    >
      <span className="flex items-baseline gap-2.5 border-b bg-gray-50 px-5 py-3 text-sm text-gray-600">
        <span className="font-semibold text-gray-900">Example</span>
        {invented ? "This player is made up." : "This is my own page. I'm Caleb."}
      </span>
      <span className="relative flex aspect-[16/7] items-end bg-gray-900">
        <SplashArt id={champions[0].id} sizes="(min-width: 768px) 520px, 100vw" position="50% 25%" eager />
        <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
        <span className="relative flex items-center gap-3 p-5 text-white">
          {icon !== undefined && (
            <Image src={profileIconUrl(icon)} alt="" width={56} height={56} className="h-14 w-14 shrink-0 rounded-xl border border-white/20" />
          )}
          <span className="leading-snug">
            <span className="block font-display text-xl font-semibold tracking-tight">{riotIdText(id)}</span>
            {shown && (
              <span className="mt-0.5 flex items-center gap-1.5 text-sm text-white/80">
                <RankEmblem tier={shown.tier} alt="" className="-my-2 w-7" />
                {peak && "Peak "}
                {rankText(shown)}
              </span>
            )}
          </span>
        </span>
      </span>
      <span className="block px-5 pt-4 text-[13px] leading-snug text-gray-600">
        {games.length > examples.length ? `${examples.length} of ${whose} last ${games.length} games.` : `${invented ? "Their" : "My"} last games.`}{" "}
        <span className="font-medium text-gray-900">50 out of 100 is a typical Challenger game.</span>
      </span>
      <span className="block divide-y px-5">
        {examples.map((g) => (
          <span key={g.id} className="flex items-center gap-4 py-3.5">
            <Matchup champion={championOf(g.champion).id} foe={championOf(g.foe).id} size={44} />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="flex items-center gap-2.5 font-medium text-gray-900">
                {championOf(g.champion).name}
                <ResultTag win={g.win} className="h-5 min-w-0 px-1.5 text-xs" />
              </span>
              <span className="mt-1 line-clamp-2 text-sm text-gray-600">{lesson(g)}</span>
            </span>
            {g.score && <Total score={g.score.total} label="Score" className="h-9 w-11 shrink-0 text-lg" />}
          </span>
        ))}
      </span>
      <span className="flex items-center justify-end gap-1.5 border-t bg-gray-50 px-5 py-3.5 text-sm font-medium text-gray-900">
        {invented ? "See the whole page" : "See my page"}
        <ArrowRight aria-hidden className="h-4 w-4 text-brushink transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}
