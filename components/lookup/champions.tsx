import Link from "next/link"

import { Tier } from "@/components/guide-cards"
import Portrait from "@/components/portrait"
import { championOf } from "@/components/review/format"
import { championSlug } from "@/lib/champions"
import type { PlayerChampion } from "@/lib/lookup/types"
import { cn } from "@/lib/utils"

const number = "py-3 pl-4 text-right text-gray-900"
const wide = "max-sm:hidden"
/** Even steps between the numbers. The names take the rest. */
const column = "sm:w-36"

/** The champions in a player's games, next to where the tier list has them now. */
export default function Champions({ champions }: { champions: PlayerChampion[] }) {
  return (
    <table className="w-full tabular-nums">
      <thead>
        <tr className="border-b text-xs text-gray-500 [&>th]:pb-2 [&>th]:pl-4 [&>th]:text-right [&>th]:font-normal">
          <th scope="col" className="!pl-0 !text-left">
            Champion
          </th>
          <th scope="col" className={column}>
            Games
          </th>
          <th scope="col" className={column}>
            Win rate
          </th>
          <th scope="col" className={cn(column, wide)}>
            KDA
          </th>
          <th scope="col" className={cn(column, wide)}>
            Jungle CS a minute
          </th>
          <th scope="col" className={column}>
            Tier list now
          </th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {champions.map((c) => {
          const { id, name } = championOf(c.id)
          return (
            <tr key={c.id}>
              <th scope="row" className="py-3 text-left font-normal">
                <Link href={`/champions/${championSlug(id)}`} className="group inline-flex items-center gap-3">
                  <Portrait id={id} size={40} />
                  <span className="font-display text-base font-semibold leading-tight tracking-tight text-gray-900 group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 sm:text-lg">
                    {name}
                  </span>
                </Link>
              </th>
              <td className={number}>{c.games}</td>
              <td className={cn(number, "font-semibold")}>{Math.round((c.wins / c.games) * 100)}%</td>
              <td className={cn(number, wide)}>{c.kda.toFixed(1)}</td>
              <td className={cn(number, wide)}>{c.csPerMinute.toFixed(1)}</td>
              <td className={number}>
                <span className="flex justify-end">
                  <Tier id={id} small />
                </span>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
