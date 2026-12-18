import Link from "next/link"

import ClassTag from "@/components/class-tag"
import { SplashArt } from "@/components/motion"
import Portrait from "@/components/portrait"
import { archetypeOf } from "@/lib/archetypes"
import type { Rising } from "@/lib/rising"

const pct = (n: number) => `${n.toFixed(1)}%`

/** The jungler whose pick rate grew most, with the next few beside it. */
export default function RisingStar({ rising }: { rising: Rising }) {
  const { star, others, caption } = rising
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] lg:gap-10">
      <Link
        href={`/champions/${star.slug}`}
        className="group relative flex min-h-[420px] flex-col justify-end overflow-hidden rounded-xl bg-rift-deep text-white sm:min-h-[460px]"
      >
        <SplashArt id={star.id} sizes="(min-width: 1024px) 620px, 100vw" className="object-[50%_20%]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
        <span className="relative block p-6 sm:p-8">
          <ClassTag archetype={archetypeOf(star.id)} height={20} className="dark mb-3" />
          <span className="block font-display text-2xl font-bold tracking-tight sm:text-3xl">{star.name}</span>
          {/* The type grows with the pick rate. */}
          <span className="mt-2 flex items-baseline gap-3 font-display font-bold tabular-nums tracking-tighter">
            <span className="text-2xl text-white/70 sm:text-3xl">{pct(star.from)}</span>
            <span className="font-sans text-base font-normal tracking-normal text-white/70">to</span>
            <span className="text-6xl text-rift-path sm:text-7xl">{pct(star.to)}</span>
          </span>
          <span className="mt-3 block text-sm text-white/85">
            {caption} Winning {pct(star.winRate)} of games.
          </span>
          {star.note && <span className="mt-2 block max-w-lg text-sm leading-relaxed text-white/85">{star.note}</span>}
        </span>
      </Link>

      <div>
        <h3 className="text-lg">Also climbing</h3>
        <ul className="mt-3 divide-y">
          {others.map((c) => (
            <li key={c.id}>
              <Link href={`/champions/${c.slug}`} className="group flex items-center gap-4 py-4">
                <Portrait id={c.id} size={52} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 underline-offset-4 group-hover:underline">{c.name}</span>
                    <ClassTag archetype={archetypeOf(c.id)} height={17} />
                  </span>
                  {c.note && <span className="block text-sm text-gray-500">{c.note}</span>}
                </span>
                <span className="text-right tabular-nums">
                  <span className="block font-medium text-brushink">+{(c.to - c.from).toFixed(1)}</span>
                  <span className="block text-sm text-gray-500">
                    {pct(c.from)} to {pct(c.to)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
