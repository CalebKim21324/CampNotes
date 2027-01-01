import Link from "next/link"
import { ChevronRight } from "lucide-react"

import LessonRoute from "@/components/lesson-route"
import { Monster } from "@/components/monster/monster"
import { contents, mapRules, points, published } from "@/lib/fundamentals"

/** The fundamentals on a phone's homepage: the first six minutes as a route, and the way on to the rest. No pictures, so it reads at a glance. */
export function PhoneFundamentals() {
  const [early, later] = contents()
  return (
    <div className="rounded-xl border bg-paper/70">
      <div className="p-3.5">
        <p className="mb-3 text-[13px] text-gray-500">{early.title}</p>
        <LessonRoute entries={early.entries} base="/fundamentals" />
      </div>
      {later && (
        <Link href={`/fundamentals#${later.id}`} className="flex items-center justify-between border-t px-3.5 py-3 text-sm font-medium text-gray-900">
          Then: {later.title.toLowerCase()}
          <span className="flex items-center gap-1 text-[13px] font-normal text-gray-500">
            {later.entries.length} lessons
            <ChevronRight aria-hidden className="h-3.5 w-3.5" />
          </span>
        </Link>
      )}
    </div>
  )
}

/** The fundamentals on the homepage: the first minutes as a route, then the map's rules beside the one picture, Baron. */
export default function HomeFundamentals() {
  const [early, later] = contents()
  const map = published(mapRules)
  const baron = map.find((r) => r.id === "baron")
  const others = map.filter((r) => r.id !== "baron")
  return (
    <>
      <h3 className="mb-6 text-lg sm:text-xl">{early.title}</h3>
      <LessonRoute entries={early.entries} lines={points} base="/fundamentals" across />

      {later && (
        <>
          <h3 className="mb-5 mt-14 text-lg sm:text-xl">{later.title}</h3>
          <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
            {baron && (
              <Link href="/fundamentals#baron" className="group relative block min-h-[320px] overflow-hidden rounded-xl bg-[#0b100d] text-white">
                <span aria-hidden className="absolute inset-0">
                  <Monster name="baron" className="object-[72%_40%]" sizes="760px" />
                </span>
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent to-70%" />
                <span className="absolute inset-x-0 bottom-0 block p-6">
                  <span className="block max-w-60 text-balance font-display text-xl font-semibold leading-tight tracking-tight">{baron.title}</span>
                  <span className="mt-1.5 block max-w-72 text-sm leading-snug text-white/80">{points.baron}</span>
                </span>
              </Link>
            )}
            <ul className="grid content-between gap-y-4 sm:grid-cols-2 sm:gap-x-10 lg:gap-y-0">
              {others.map((r) => (
                <li key={r.id} className="border-t py-4">
                  <Link href={`/fundamentals#${r.id}`} className="group block">
                    <span className="block font-medium leading-snug text-gray-900 underline-offset-4 group-hover:underline">{r.title}</span>
                    <span className="mt-1 block text-sm leading-snug text-gray-600">{points[r.id]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </>
  )
}
