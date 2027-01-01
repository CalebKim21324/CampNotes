"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search } from "lucide-react"

import { openSearch } from "@/components/search"
import Logo from "@/components/logo"
import ThemeToggle from "@/components/theme-toggle"
import { ASK, isCurrent, PAGES } from "@/lib/nav"
import { cn } from "@/lib/utils"

/** Bigger on phones, where a thumb has to hit it. */
const square = "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 md:h-9 md:w-9"

/** The menu bar: filled, from edge to edge along the top, with the pages in its middle. It's filled so a phone's floating tabs are the only thing that floats. Phones have its pages as tabs along the bottom instead (see PhoneTabs). `ask` is whether Ask is open. */
export default function Navbar({ ask }: { ask: boolean }) {
  const pathname = usePathname()
  const asking = isCurrent(ASK.href, pathname)

  return (
    <header style={{ viewTransitionName: "site-header" }} className="fixed inset-x-0 top-0 z-40 h-[var(--bar)] border-b bg-paper pt-[env(safe-area-inset-top)]">
      <nav aria-label="Main" className="wide flex h-full items-center gap-0.5">
        <span className="flex flex-1">
          <Link href="/" className="flex h-11 shrink-0 items-center gap-2 text-gray-900 md:h-9" aria-label="Camp Notes home">
            <Logo className="h-5 w-5" />
            <span className="font-display text-sm font-semibold tracking-tight">Camp Notes</span>
          </Link>
        </span>
        {PAGES.map(({ href, label, Icon }) => {
          const on = isCurrent(href, pathname)
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 text-sm transition-colors max-md:hidden lg:px-3",
                on ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:text-gray-900",
              )}
            >
              {/* No room for the icons until the bar is wider */}
              <Icon aria-hidden className="h-4 w-4 shrink-0 max-lg:hidden" strokeWidth={1.75} />
              {label}
            </Link>
          )
        })}
        <span className="flex flex-1 items-center justify-end gap-0.5">
          <button type="button" onClick={openSearch} aria-label="Search" className={square}>
            <Search aria-hidden className="h-4 w-4" />
          </button>
          <ThemeToggle />
          {ask && (
            <>
              <Link href={ASK.href} aria-label={ASK.label} aria-current={asking ? "page" : undefined} className={cn(square, "-mr-3 md:hidden", asking && "bg-gray-100 text-gray-900")}>
                <ASK.Icon aria-hidden className="h-4 w-4" />
              </Link>
              <Link href={ASK.href} aria-current={asking ? "page" : undefined} className="press cta ml-1.5 flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium max-md:hidden">
                <ASK.Icon aria-hidden className="h-4 w-4 max-lg:hidden" strokeWidth={1.75} />
                {ASK.label}
              </Link>
            </>
          )}
        </span>
      </nav>
    </header>
  )
}
