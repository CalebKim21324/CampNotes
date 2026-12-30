import Image from "next/image"

import { HeroArt } from "@/components/champion-hero"
import RankEmblem, { rankName } from "@/components/rank-emblem"
import { profileIconUrl } from "@/lib/champions"
import type { Player } from "@/lib/lookup/types"

/** The icon and the rank emblem share a column, so the name and the rank start on the same line. */
const column = "w-14 shrink-0 sm:w-20"

const percent = (part: number, whole: number) => Math.round((part / whole) * 100)

/** "Emerald II, 40 LP". From Master up there are no divisions. */
export const rankText = (r: { tier: string; division?: string | null; lp: number }) => `${rankName(r.tier)}${r.division ? ` ${r.division}` : ""}, ${r.lp} LP`

/** Who it is and how they rank, over the art of the champion they play most. Dark in both themes, like champion pages. */
export default function PlayerHero({ player: { id, icon, rank, peak, champions } }: { player: Player }) {
  const shown = peak ?? rank
  const played = rank ? rank.wins + rank.losses : 0
  return (
    <div className="relative -mt-24 sm:-mt-32">
      {champions[0] && <HeroArt id={champions[0].id} />}
      <header className="dark relative flex min-h-[300px] flex-col justify-end pb-7 pt-36 sm:min-h-[380px] sm:pb-10">
        <div className="flex items-center gap-4 sm:gap-5">
          {icon !== undefined && (
            <Image src={profileIconUrl(icon)} alt="" width={80} height={80} priority className={`${column} rounded-xl border border-white/20`} />
          )}
          <h1 className="min-w-0 break-words text-[1.625rem] leading-[1.05] tracking-tighter sm:text-[2.5rem]">
            {id.name}
            <span className="font-medium text-white/65">#{id.tag}</span>
          </h1>
        </div>
        <div className="mt-4 flex items-center gap-4 sm:gap-5">
          {shown ? (
            <>
              <RankEmblem tier={shown.tier} alt="" className={`${column} -my-2`} />
              <p className="leading-snug">
                <span className="block font-semibold text-gray-900 sm:text-lg">
                  {peak && "Peak "}
                  {rankText(shown)}
                </span>
                {rank && (
                  <span className="block text-sm tabular-nums text-gray-600">
                    Won {percent(rank.wins, played)}% of {played} ranked games this season
                  </span>
                )}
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
