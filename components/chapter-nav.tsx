"use client"

import { useEffect, useRef } from "react"

import { useCurrent } from "@/components/use-current"
import { cn } from "@/lib/utils"

/**
 * A guide's chapters, with the one being read marked: a list beside the text, and on phones a bar that stays under the
 * navbar and scrolls sideways. Its parent can't be a grid on phones, or the bar would only stick inside its own row.
 */
export default function ChapterNav({ chapters, className }: { chapters: { id: string; title: string }[]; className?: string }) {
  const current = useCurrent(chapters.map((c) => c.id))
  const list = useRef<HTMLOListElement>(null)

  // Keeps the current chapter in view inside the bar. Only the bar scrolls, never the page.
  useEffect(() => {
    const el = list.current!
    const item = el.querySelector<HTMLElement>("[aria-current]")
    if (item && el.scrollWidth > el.clientWidth) el.scrollTo({ left: item.offsetLeft - 48 })
  }, [current])

  return (
    <nav aria-label="Chapters" className={cn("max-md:sticky max-md:top-[4.9rem] max-md:z-30 max-md:-mx-2", className)}>
      <ol
        ref={list}
        className="text-sm [scrollbar-width:none] max-md:relative max-md:flex max-md:overflow-x-auto max-md:scroll-smooth max-md:rounded-xl max-md:border max-md:border-gray-200/80 max-md:bg-paper/85 max-md:p-1 max-md:backdrop-blur-md md:sticky md:top-28 md:-ml-3 md:space-y-1"
      >
        {chapters.map((c) => (
          <li key={c.id}>
            <a
              href={`#${c.id}`}
              aria-current={c.id === current ? "true" : undefined}
              className={cn(
                "flex items-center whitespace-nowrap rounded-lg px-3 transition-colors max-md:h-10 md:py-1.5",
                c.id === current ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:text-gray-900",
              )}
            >
              {c.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}
