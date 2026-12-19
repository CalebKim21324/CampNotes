import Image from "next/image"

import Portrait from "@/components/portrait"
import { getChampion } from "@/lib/champions"
import { players, playersYear, type Player } from "@/lib/players"

function Row({ p }: { p: Player }) {
  return (
    <li className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-5 gap-y-4 py-6 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-x-7 lg:items-center">
      <span className="relative block aspect-square overflow-hidden rounded-lg border-2 border-brush/50 bg-brush/15">
        <Image src={p.photo} alt={p.name} fill sizes="96px" className="object-cover object-top" style={{ scale: p.zoom }} />
      </span>
      <div className="lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:items-center lg:gap-x-7">
        <div>
          <p className="font-display text-2xl font-semibold tracking-tight text-gray-900">{p.name}</p>
          {p.team && <p className="text-sm text-gray-500">{p.team}</p>}
        </div>
        <div className="mt-2 text-sm leading-relaxed text-gray-600 lg:mt-0">
          <p>{p.about}</p>
          {p.games > 0 && (
            <p className="tabular-nums">
              Won {p.wins} of {p.games} competitive games in {playersYear}.
            </p>
          )}
        </div>
      </div>
      <div className="col-start-2 flex flex-wrap items-center gap-x-6 gap-y-4 sm:col-start-3 sm:flex-col sm:items-end sm:justify-center">
        <ul className="flex gap-1.5" aria-label={`${p.name}'s favorite champions`}>
          {p.favorites.map((id) => (
            <li key={id} title={getChampion(id).name}>
              <span className="sr-only">{getChampion(id).name}</span>
              <Portrait id={id} size={36} />
            </li>
          ))}
        </ul>
        <a
          href={p.channel}
          className="press inline-flex h-10 items-center whitespace-nowrap rounded-lg border px-4 text-sm font-medium text-gray-900 transition-colors hover:bg-gray-100"
        >
          Watch on {p.site}
        </a>
      </div>
    </li>
  )
}

/** Junglers worth studying, pros first. Champions shown are the favorites listed on Leaguepedia. */
export default function PlayersToWatch() {
  return (
    <div className="space-y-10">
      {(["pro", "stream"] as const).map((group) => (
        <div key={group}>
          <h3 className="text-lg">{group === "pro" ? "Pros" : "Streamers"}</h3>
          <ul className="mt-2 divide-y border-t">
            {players.filter((p) => p.group === group).map((p) => (
              <Row key={p.name} p={p} />
            ))}
          </ul>
        </div>
      ))}
      <p className="text-xs text-gray-500">Pro headshots by LCK and Riot Games. Streamer pictures from their own channels.</p>
    </div>
  )
}
