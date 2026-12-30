import Image from "next/image"
import Link from "next/link"
import { BookOpen, ChartNoAxesColumn } from "lucide-react"

import { championSlug, getChampion, portraitUrl } from "@/lib/champions"
import { writtenGuides, type Guide } from "@/lib/guides"
import { roster } from "@/lib/roster"

function Next({ href, icon, title, text }: { href: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <li>
      <Link href={href} className="group flex h-full items-center gap-4 rounded-xl border bg-paper/70 p-3 transition-colors sm:p-4 hover:border-brush/70">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brush/15 text-brushink">{icon}</span>
        <span className="min-w-0 leading-snug">
          <span className="block font-medium text-gray-900 transition-colors group-hover:text-brushink">{title}</span>
          <span className="block text-sm text-gray-500">{text}</span>
        </span>
      </Link>
    </li>
  )
}

/** Where to go after a guide: the next one, the fundamentals, and how the champion is doing. */
export default function GuideEnd({ guide }: { guide: Guide }) {
  const all = writtenGuides()
  const next = getChampion(all[(all.findIndex((g) => g.championId === guide.championId) + 1) % all.length].championId)
  const me = getChampion(guide.championId)
  return (
    <nav aria-label="Read next" className="mt-10 border-t pt-9 sm:mt-16">
      <h2 className="text-xl sm:text-2xl">Read next</h2>
      <ul className="mt-5 grid gap-2.5 sm:gap-3 md:grid-cols-3">
        <Next
          href="/fundamentals"
          icon={<BookOpen aria-hidden className="h-5 w-5" />}
          title="Jungle fundamentals"
          text="What to get right on any champion"
        />
        {roster.some((r) => r.id === me.id) && (
          <Next
            href={`/champions/${championSlug(me.id)}`}
            icon={<ChartNoAxesColumn aria-hidden className="h-5 w-5" />}
            title={`${me.name} stats`}
            text="Win rate, builds and runes this patch"
          />
        )}
        <Next
          href={`/guides/${championSlug(next.id)}`}
          icon={<Image src={portraitUrl(next.id)} alt="" width={44} height={44} className="scale-[1.14]" />}
          title={`${next.name} guide`}
          text="Another champion I play"
        />
      </ul>
    </nav>
  )
}
