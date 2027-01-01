"use client"

import { Search } from "lucide-react"

import { openSearch } from "@/components/search"

/** The site's search, as the hero's main action. It opens the same search as the menu bar. */
export default function HeroSearch() {
  return (
    <button
      type="button"
      onClick={openSearch}
      className="group flex h-14 w-full max-w-[27rem] items-center gap-3 rounded-xl border border-gray-300 bg-paper/80 pl-4 pr-3 text-left text-gray-500 shadow-[0_16px_40px_-20px_rgb(0_0_0/0.5)] backdrop-blur transition-colors hover:border-gray-500 hover:text-gray-900"
    >
      <Search aria-hidden className="h-[18px] w-[18px] shrink-0" />
      <span className="flex-1">Find a champion, guide or lesson</span>
      <kbd aria-hidden className="rounded-md border bg-gray-50 px-2 py-1 font-sans text-xs font-medium text-gray-500">
        Ctrl K
      </kbd>
    </button>
  )
}
