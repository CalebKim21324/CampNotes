"use client"

import { useEffect, useRef, useState } from "react"
import { List } from "lucide-react"

import { useCurrent } from "@/components/use-current"
import { cn } from "@/lib/utils"

interface Part {
  id: string
  title: string
  entries: { id: string; title: string }[]
}

/**
 * The way around a long page, once the contents at its top (`after`, by id) have scrolled away: a list in the left margin
 * where there's room for one, and otherwise a button in the corner that opens the same list.
 */
export default function PageContents({ parts, after }: { parts: Part[]; after: string }) {
  const [shown, setShown] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const current = useCurrent(parts.flatMap((p) => p.entries.map((e) => e.id)))

  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setShown(!e.isIntersecting && e.boundingClientRect.top < 0))
    watch.observe(document.getElementById(after)!)
    return () => watch.disconnect()
  }, [after])

  const list = (link: string) => (
    <div className="space-y-4">
      {parts.map((p) => (
        <div key={p.id}>
          <p className="px-3 pb-1 text-xs text-gray-500">{p.title}</p>
          <ol>
            {p.entries.map((e) => (
              <li key={e.id}>
                <a
                  href={`#${e.id}`}
                  aria-current={e.id === current ? "true" : undefined}
                  onClick={() => menu.current?.matches(":popover-open") && menu.current.hidePopover()}
                  className={cn("flex items-center rounded-lg px-3 leading-snug transition-colors", link, e.id === current ? "font-medium text-brushink" : "text-gray-600 hover:text-gray-900")}
                >
                  {e.title}
                </a>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )

  return (
    <div className={cn("transition-opacity duration-300", !shown && "invisible opacity-0")}>
      <nav aria-label="Sections" className="fixed left-[calc(50%-692px)] top-28 hidden w-[184px] min-[1400px]:block">
        {list("py-1.5 text-[13px]")}
      </nav>
      <button
        type="button"
        popoverTarget="page-contents"
        className="press fixed bottom-4 right-4 z-30 flex h-11 items-center gap-2 rounded-xl border bg-paper/90 px-4 text-sm font-medium text-gray-900 shadow-[0_10px_30px_-14px_rgb(0_0_0/0.5)] backdrop-blur-md min-[1400px]:hidden"
      >
        <List aria-hidden className="h-4 w-4 text-brushink" />
        Contents
      </button>
      <div
        ref={menu}
        id="page-contents"
        popover="auto"
        className="site-menu inset-auto bottom-[4.5rem] right-4 m-0 max-h-[calc(100svh-10rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto [scrollbar-width:none] rounded-xl border bg-paper p-1.5 pt-3 text-gray-900 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.5)]"
      >
        {list("min-h-11 text-[15px]")}
      </div>
    </div>
  )
}
