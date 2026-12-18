import Link from "next/link"

import { SplashArt } from "@/components/motion"
import { championSlug, getChampion } from "@/lib/champions"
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
              small ? "aspect-square" : "aspect-[4/5]",
            )}
          >
            <SplashArt
              id={c.id}
              sizes={small ? "(min-width: 1024px) 190px, 33vw" : "(min-width: 1024px) 240px, 50vw"}
              className="object-[50%_20%] duration-500"
            />
          </span>
        </span>
        <span className={cn("block font-display font-bold tracking-tight text-gray-900", small ? "mt-3" : "mt-4 text-xl")}>
          {c.name}
        </span>
        <span className={cn("block text-sm text-gray-500", !small && "mt-1")}>
          {guide.draft ? "Draft" : written > 0 ? `${written} of ${guide.chapters.length} chapters` : small ? "Up next" : "Being written"}
        </span>
      </Link>
    </li>
  )
}

export default function GuideCards({ className }: { className?: string }) {
  return (
    <div className={className}>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-9 lg:grid-cols-4 lg:gap-6">
        {mainGuides.map((g) => (
          <Card key={g.championId} guide={g} />
        ))}
      </ul>
      <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {moreGuides.map((g) => (
          <Card key={g.championId} guide={g} small />
        ))}
      </ul>
    </div>
  )
}
