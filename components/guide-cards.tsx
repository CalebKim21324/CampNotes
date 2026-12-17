import Image from "next/image"
import Link from "next/link"

import { championSlug, getChampion, splashUrl } from "@/lib/champions"
import { chaptersWritten, guides } from "@/lib/guides"
import { cn } from "@/lib/utils"

export default function GuideCards({ className }: { className?: string }) {
  return (
    <ul className={cn("grid gap-9 sm:grid-cols-3 sm:gap-6", className)}>
      {guides.map((g) => {
        const c = getChampion(g.championId)
        const written = chaptersWritten(g)
        return (
          <li key={c.id}>
            <Link href={`/guides/${championSlug(c.id)}`} className="group block">
              {/* Two borders with a gap between them, like a champion frame on the loading screen. */}
              <span className="block rounded-xl border-2 border-brush/50 bg-paper/60 p-1.5 transition-[border-color,box-shadow] duration-300 group-hover:border-brush group-hover:shadow-[0_18px_50px_-18px_rgb(var(--brush)/0.6)]">
                <span className="relative block aspect-[4/5] overflow-hidden rounded-md border border-brush/40 bg-gray-100 max-sm:aspect-[4/3]">
                  <Image
                    src={splashUrl(c.id)}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 320px, 100vw"
                    className="object-cover object-[50%_20%] transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
                  />
                </span>
              </span>
              <span className="mt-4 block font-display text-xl font-bold tracking-tight text-gray-900">{c.name}</span>
              <span className="mt-1 block text-sm text-gray-500">
                {written === 0 ? "Being written" : `${written} of ${g.chapters.length} chapters`}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
