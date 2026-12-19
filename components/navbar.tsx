"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search } from "lucide-react"

import { openSearch } from "@/components/search"
import Logo from "@/components/logo"
import ThemeToggle from "@/components/theme-toggle"
import { cn } from "@/lib/utils"

const links = [
  { href: "/tierlist", label: "Tier list", match: "/tierlist" },
  { href: "/fundamentals", label: "Fundamentals", match: "/fundamentals" },
  { href: "/guides", label: "Guides", match: "/guides" },
  { href: "/about", label: "About", match: "/about", wide: true },
]

export default function Navbar() {
  const pathname = usePathname()
  const [key, setKey] = useState("Ctrl K")
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setKey("⌘K")
  }, [])

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:top-4"
      style={{ viewTransitionName: "site-header" }}
    >
      <nav
        aria-label="Main"
        className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-gray-200/80 bg-paper/80 p-1 shadow-[0_10px_30px_-14px_rgb(0_0_0/0.35)] backdrop-blur-md"
      >
        <Link href="/" className="flex h-9 items-center gap-2 rounded-lg pl-2.5 pr-3 text-gray-900" aria-label="Camp Notes home">
          <Logo className="h-5 w-5 text-brush" />
          <span className="hidden font-display text-sm font-semibold tracking-tight min-[480px]:inline">Camp Notes</span>
        </Link>
        {links.map((l) => {
          const active = pathname.startsWith(l.match)
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center whitespace-nowrap rounded-lg px-2 text-[13px] transition-colors sm:px-3.5 sm:text-sm",
                active ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:text-gray-900",
                l.wide && "max-[479px]:hidden",
              )}
            >
              {l.label}
            </Link>
          )
        })}
        <button
          type="button"
          onClick={openSearch}
          aria-label="Search champions"
          className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
        >
          <Search className="h-4 w-4" />
          <kbd className="hidden font-sans text-xs md:inline">{key}</kbd>
        </button>
        <ThemeToggle />
      </nav>
    </header>
  )
}
