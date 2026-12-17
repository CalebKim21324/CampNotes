import Image from "next/image"
import Link from "next/link"

import { championSlug, getChampion, splashUrl } from "@/lib/champions"
import { chaptersWritten, mainGuides, moreGuides, type Guide } from "@/lib/guides"
import { cn } from "@/lib/utils"

function Card({ guide, small }: { guide: Guide; small?: boolean }) {
  const c = getChampion(guide.championId)
  const written = chaptersWritten(guide)
  return (
    <li>
      <Link href={`/guides/${championSlug(c.id)}`} className="group block">
        {/* Two borders with a gap between them, like a champion frame on the loading screen. */}
        <span
          className={cn(
            "block rounded-xl border-2 border-brush/50 bg-paper/60 transition-[border-color,box-shadow] duration-300 group-hover:border-brush group-hover:shadow-[0_18px_50px_-18px_rgb(var(--brush)/0.6)]",
            small ? "p-1" : "p-1.5",
          )}
        >
          <span
            className={cn(
              "relative block overflow-hidden rounded-md border border-brush/40 bg-gray-100",
              small ? "aspect-square" : "aspect-[4/5] max-sm:aspect-[4/3]",
            )}
          >
            <Image
              src={splashUrl(c.id)}
              alt=""
              fill
              sizes={small ? "(min-width: 1024px) 160px, 33vw" : "(min-width: 640px) 320px, 100vw"}
              className="object-cover object-[50%_20%] transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
            />
          </span>
        </span>
        <span className={cn("block font-display font-bold tracking-tight text-gray-900", small ? "mt-3" : "mt-4 text-xl")}>
          {c.name}
        </span>
        <span className={cn("block text-sm text-gray-500", !small && "mt-1")}>
          {written > 0 ? `${written} of ${guide.chapters.length} chapters` : small ? "Up next" : "Being written"}
        </span>
      </Link>
    </li>
  )
}

export default function GuideCards({ className }: { className?: string }) {
  return (
    <div className={className}>
      <ul className="grid gap-9 sm:grid-cols-3 sm:gap-6">
        {mainGuides.map((g) => (
          <Card key={g.championId} guide={g} />
        ))}
      </ul>
      <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {moreGuides.map((g) => (
          <Card key={g.championId} guide={g} small />
        ))}
      </ul>
    </div>
  )
}
