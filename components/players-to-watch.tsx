import Image from "next/image"

import { SplashArt } from "@/components/motion"
import Portrait from "@/components/portrait"
import { getChampion } from "@/lib/champions"
import { players, playersYear, type Player } from "@/lib/players"
import { cn } from "@/lib/utils"

/** One jungler, standing in front of the champion they play most. */
function Card({ p }: { p: Player }) {
  // Pro headshots are cut out; streamers' pictures are squares from their channels.
  const cutout = p.group === "pro"
  return (
    <li className="flex w-[82vw] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border bg-paper/70 sm:w-auto sm:max-w-none">
      <div className="relative h-44 overflow-hidden bg-[#0b100d]">
        <SplashArt id={p.favorites[0]} sizes="720px" className="object-[50%_18%]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />
        <span
          className={cn(
            "absolute overflow-hidden",
            cutout ? "bottom-0 left-0 h-40 w-44 sm:left-2 sm:w-48" : "bottom-4 left-5 h-28 w-28 rounded-xl border-2 border-white/85 bg-[#0b100d] shadow-[0_10px_28px_rgb(0_0_0/0.55)]",
          )}
        >
          <Image src={p.photo} alt={p.name} fill sizes="200px" className={cutout ? "object-contain object-bottom" : "object-cover object-top"} style={{ scale: p.zoom }} />
        </span>
        <ul className="absolute bottom-4 right-4 flex gap-1.5" aria-label={`${p.name}'s favorite champions`}>
          {p.favorites.map((id) => (
            <li key={id} title={getChampion(id).name}>
              <span className="sr-only">{getChampion(id).name}</span>
              <Portrait id={id} size={30} />
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-xl leading-tight">{p.name}</h3>
            <p className="mt-0.5 text-sm text-gray-500">{p.team || "Streamer"}</p>
          </div>
          <a
            href={p.channel}
            className="press inline-flex h-11 shrink-0 items-center whitespace-nowrap rounded-lg border px-4 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
          >
            Watch on {p.site}
          </a>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">{p.about}</p>
        {p.games > 0 && (
          <p className="mt-auto pt-2 text-sm tabular-nums text-gray-500">
            Won {p.wins} of {p.games} competitive games in {playersYear}.
          </p>
        )}
      </div>
    </li>
  )
}

/** Junglers worth studying, pros first. Champions shown are the favorites listed on Leaguepedia. */
export default function PlayersToWatch() {
  return (
    <>
      <ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {(["pro", "stream"] as const).flatMap((group) => players.filter((p) => p.group === group).map((p) => <Card key={p.name} p={p} />))}
      </ul>
      <p className="mt-5 text-xs text-gray-500">Pro headshots by LCK and Riot Games. Streamer pictures from their own channels.</p>
    </>
  )
}
