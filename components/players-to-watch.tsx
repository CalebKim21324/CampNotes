import Image from "next/image"

import { SplashArt } from "@/components/motion"
import Portrait from "@/components/portrait"
import RankEmblem from "@/components/rank-emblem"
import { getChampion } from "@/lib/champions"
import { players, type Honour, type Player } from "@/lib/players"
import { cn } from "@/lib/utils"

/** Something won: the trophy, or the Challenger emblem with a 1 between its wings, and what it was for. */
function HonourTile({ honour: h }: { honour: Honour }) {
  return (
    <li className="min-w-0">
      <span className="relative block aspect-square overflow-hidden rounded-lg bg-[#0a0f1c] shadow-[0_6px_18px_rgb(0_0_0/0.28)] ring-1 ring-inset ring-white/15">
        {h.art === "rank1" ? (
          <span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,#1d5fa8,#0d2347_52%,#070c18)]">
            <RankEmblem tier="challenger" alt="" className="absolute left-1/2 top-[56%] w-[112%] max-w-none -translate-x-1/2 -translate-y-1/2" />
            <span className="absolute inset-x-0 top-[3%] text-center font-tough text-[2.5rem] font-bold leading-none text-[#ffe9b0] [text-shadow:0_2px_10px_rgb(0_0_0/0.7)]">1</span>
          </span>
        ) : (
          <Image src={`/honours/${h.art}.webp`} alt="" fill sizes="256px" className="object-cover" />
        )}
        {h.times && (
          <span className="absolute bottom-0 right-0 rounded-tl-lg bg-black/75 px-2 pb-0.5 pt-1 font-tough text-xl font-bold leading-none text-[#ffd977]">
            {h.times}
            <span className="text-base">x</span>
          </span>
        )}
      </span>
      <span className="mt-2 block text-sm font-semibold leading-tight tracking-[-0.03em] text-gray-900">{h.title}</span>
      <span className="mt-0.5 block text-xs leading-snug text-gray-500">{h.note}</span>
    </li>
  )
}

/** One jungler, standing in front of the champion they're known for, with what they've won. */
function Card({ p }: { p: Player }) {
  // Pro headshots are cut out; streamers' pictures are squares from their channels.
  const cutout = p.group === "pro"
  return (
    <li className="group flex w-[84vw] max-w-[350px] shrink-0 snap-start flex-col overflow-hidden rounded-xl border bg-paper/70 sm:w-auto sm:max-w-none">
      <div className="relative h-48 overflow-hidden bg-[#0b100d]">
        <SplashArt id={p.art.id} skin={p.art.skin} sizes="720px" className="object-[50%_18%]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
        <span
          className={cn(
            "absolute overflow-hidden",
            cutout ? "bottom-0 left-0 h-40 w-44 sm:left-2 sm:w-48" : "bottom-4 left-5 h-28 w-28 rounded-xl border-2 border-white/85 bg-[#0b100d] shadow-[0_10px_28px_rgb(0_0_0/0.55)]",
          )}
        >
          <Image src={p.photo} alt={p.name} fill sizes="200px" className={cutout ? "object-contain object-bottom" : "object-cover object-top"} style={{ scale: p.zoom }} />
        </span>
        <ul className="absolute bottom-4 right-4 flex items-end gap-1.5" aria-label={`${p.name}'s favorite champions`}>
          {p.champions.map((id, i) => (
            <li key={id} title={getChampion(id).name}>
              <span className="sr-only">{getChampion(id).name}</span>
              <Portrait id={id} size={i ? 30 : 38} />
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
        <ul className="mt-4 grid grid-cols-3 gap-2.5" aria-label={`What ${p.name} has won`}>
          {p.honours.map((h) => (
            <HonourTile key={h.art + h.title} honour={h} />
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-gray-600">{p.about}</p>
      </div>
    </li>
  )
}

/** Junglers worth studying, pros first, with the honours that show why (see lib/players.ts). */
export default function PlayersToWatch() {
  return (
    <>
      <ul className="-mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {players.map((p) => (
          <Card key={p.name} p={p} />
        ))}
      </ul>
      <p className="mt-5 text-xs text-gray-500">Pro headshots by LCK and Riot Games. Streamer pictures from their own channels. Titles from Leaguepedia.</p>
    </>
  )
}
