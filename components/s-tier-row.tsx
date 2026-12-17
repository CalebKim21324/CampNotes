import Image from "next/image"
import Link from "next/link"

import { splashUrl } from "@/lib/champions"

export interface Capsule {
  id: string
  name: string
  slug: string
  winRate: number
  pickRate: number
  banRate: number
}

/** Tall splash-art panels. On wide screens one opens at a time; on phones the row scrolls sideways. */
export default function STierRow({ champions }: { champions: Capsule[] }) {
  return (
    <ul className="capsules -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:h-[440px] md:overflow-visible md:px-0 md:pb-0">
      {champions.map((c) => (
        <li key={c.id} className="capsule h-[340px] min-w-[168px] snap-center md:h-full md:min-w-0">
          <Link
            href={`/champions/${c.slug}`}
            className="group relative block h-full w-full overflow-hidden rounded-xl bg-rift-deep text-white"
          >
            <Image
              src={splashUrl(c.id)}
              alt=""
              fill
              sizes="(min-width: 768px) 460px, 168px"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 flex flex-col px-5 pb-5">
              <span className="font-display text-xl font-bold tracking-tight">{c.name}</span>
              <span className="mt-1 text-sm tabular-nums text-white/85">{c.winRate.toFixed(1)}% won</span>
              <span className="capsule-more mt-1 hidden whitespace-nowrap text-sm tabular-nums text-white/75 md:block">
                Picked {c.pickRate.toFixed(1)}%, banned {c.banRate.toFixed(1)}%
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
