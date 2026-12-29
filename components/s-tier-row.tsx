import Link from "next/link"

import ClassTag from "@/components/class-tag"
import { SplashArt } from "@/components/motion"
import { archetypeOf } from "@/lib/archetypes"

export interface Capsule {
  id: string
  name: string
  slug: string
  winRate: number
  pickRate: number
  banRate: number
}

/** Tall splash-art panels. On wide screens one opens at a time; tablets get rows of three, and on phones the row scrolls sideways. */
export default function STierRow({ champions }: { champions: Capsule[] }) {
  return (
    <ul className="capsules -mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0 lg:flex lg:h-[440px]">
      {champions.map((c) => (
        <li key={c.id} className="capsule h-[340px] min-w-[168px] snap-center md:h-[300px] md:min-w-0 lg:h-full">
          <Link
            href={`/champions/${c.slug}`}
            className="group relative block h-full w-full overflow-hidden rounded-xl bg-rift-deep text-white"
          >
            <SplashArt id={c.id} sizes="(min-width: 1024px) 460px, (min-width: 768px) 300px, 168px" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 flex flex-col px-5 pb-5">
              <ClassTag archetype={archetypeOf(c.id)} height={18} className="dark mb-2.5 self-start" />
              <span className="font-display text-xl font-semibold tracking-tight">{c.name}</span>
              <span className="mt-1 text-sm tabular-nums text-white/85">{c.winRate.toFixed(1)}% WR</span>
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
