import Link from "next/link"

import { DraftTag } from "@/components/fundamentals"
import LessonPicture from "@/components/lesson-picture"
import type { Entry } from "@/lib/fundamentals"
import { cn } from "@/lib/utils"

/**
 * Lessons as stops on a route, like the camps on the clear map (components/jungle-map.tsx), each with its picture. `lines` puts
 * each lesson's point under its title. With `across` it runs from left to right on wide screens, and down everywhere else.
 */
export default function LessonRoute({ entries, lines, across, base = "" }: { entries: Entry[]; lines?: Record<string, string>; across?: boolean; base?: string }) {
  return (
    <ol className={cn("space-y-3", across && "lg:grid lg:auto-cols-fr lg:grid-flow-col lg:gap-6 lg:space-y-0")}>
      {entries.map((e, i) => (
        <li key={e.id} className="relative">
          {/* The path on to the next stop, seen between the pictures */}
          {i < entries.length - 1 && (
            <span aria-hidden className={cn("absolute -bottom-3 left-4 top-4 border-l-2 border-dotted border-brush/60", across && "lg:hidden")} />
          )}
          <Link href={`${base}#${e.id}`} className={cn("group flex items-center gap-3.5", across && "lg:block")}>
            <span className={cn("relative block w-24 shrink-0 sm:w-40", across && "lg:w-auto")}>
              <LessonPicture id={e.id} n={i + 1} />
              {across && i < entries.length - 1 && <span aria-hidden className="absolute left-full top-1/2 w-6 border-t-2 border-dotted border-brush/60 max-lg:hidden" />}
            </span>
            <span className={cn("min-w-0", across && "lg:mt-4 lg:block")}>
              <span className="flex items-center gap-3 font-medium leading-snug text-gray-900 underline-offset-4 group-hover:underline">
                {e.title}
                {e.draft && <DraftTag />}
              </span>
              {lines?.[e.id] && <span className="mt-1 block text-sm leading-relaxed text-gray-600">{lines[e.id]}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
