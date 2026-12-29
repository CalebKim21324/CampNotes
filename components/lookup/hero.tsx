import { HeroArt } from "@/components/champion-hero"
import RankEmblem, { rankName } from "@/components/rank-emblem"
import type { Player } from "@/lib/lookup/types"

const percent = (part: number, whole: number) => Math.round((part / whole) * 100)

/** Who it is and how they rank, over the art of the champion they play most. Dark in both themes, like champion pages. */
export default function PlayerHero({ player: { id, rank, champions } }: { player: Player }) {
  const played = rank ? rank.wins + rank.losses : 0
  return (
    <div className="relative -mt-28 sm:-mt-32">
      {champions[0] && <HeroArt id={champions[0].id} />}
      <header className="dark relative flex min-h-[340px] flex-col justify-end pb-9 pt-44 sm:min-h-[400px] sm:pb-11">
        <h1 className="break-words text-[2.25rem] leading-[1.05] tracking-tighter sm:text-[3.25rem]">
          {id.name}
          <span className="font-medium text-white/65">#{id.tag}</span>
        </h1>
        <div className="mt-5 flex items-center gap-4">
          {rank ? (
            <>
              <RankEmblem tier={rank.tier} alt="" className="-my-3 -ml-2 w-[4.5rem]" />
              <p className="leading-snug">
                <span className="block text-lg font-semibold text-gray-900">
                  {rankName(rank.tier)}
                  {rank.division && ` ${rank.division}`}, {rank.lp} LP
                </span>
                <span className="block text-sm tabular-nums text-gray-600">
                  Won {percent(rank.wins, played)}% of {played} ranked games this season
                </span>
              </p>
            </>
          ) : (
            <p className="text-lg font-semibold text-gray-900">Not ranked this season</p>
          )}
        </div>
      </header>
    </div>
  )
}
