"use client"

import { useEffect, useRef } from "react"
import { ChevronDown } from "lucide-react"

/**
 * One lesson on /fundamentals: its picture, its title and its point, with the rest folded away until it's opened.
 * Most junglers know some of these already, so the page reads as a short list. A link to the lesson, or to something in it,
 * opens it and goes there.
 */
export default function Lesson({ id, picture, title, point, mark, children }: { id: string; picture: React.ReactNode; title: string; point: string; mark?: React.ReactNode; children: React.ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    const find = (hash: string) => {
      const el = box.current
      const target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)))
      if (!el || !target || !el.contains(target)) return
      el.open = true
      requestAnimationFrame(() => target.scrollIntoView())
    }
    const onHash = () => find(location.hash)
    // Following a link to where you already are doesn't fire hashchange, so the click counts too.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href*='#']")
      if (link && link.pathname === location.pathname) find(link.hash)
    }
    onHash()
    addEventListener("hashchange", onHash)
    document.addEventListener("click", onClick)
    return () => {
      removeEventListener("hashchange", onHash)
      document.removeEventListener("click", onClick)
    }
  }, [])

  return (
    <details ref={box} id={id} className="group/lesson relative scroll-mt-20 sm:scroll-mt-24">
      <summary className="flex cursor-pointer list-none items-center gap-3.5 rounded-lg py-2 sm:gap-7 sm:py-3 [&::-webkit-details-marker]:hidden">
        {/* The path on to the next stop, seen between the pictures. Outside the summary it would fold away with the rest. */}
        <span aria-hidden className="absolute -bottom-3 left-4 top-6 border-l-2 border-dotted border-brush/60 group-open/lesson:hidden group-last/lesson:hidden sm:-bottom-4" />
        <span className="relative w-28 shrink-0 self-start sm:w-52">{picture}</span>
        <span className="min-w-0 flex-1">
          <h3 className="flex items-center gap-3 text-[15px] leading-snug sm:text-xl sm:leading-snug">
            {title}
            {mark}
          </h3>
          <span className="mt-1 block max-w-xl text-[13px] leading-snug text-gray-600 sm:mt-1.5 sm:text-base sm:leading-relaxed">{point}</span>
        </span>
        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-gray-500 transition-transform group-open/lesson:rotate-180 motion-reduce:transition-none sm:h-5 sm:w-5" />
      </summary>
      <div className="pb-8 pt-3 sm:pb-14 sm:pt-5">{children}</div>
    </details>
  )
}
