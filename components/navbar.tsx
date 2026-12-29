"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, Search, X } from "lucide-react"

import { openSearch } from "@/components/search"
import Logo from "@/components/logo"
import ThemeToggle from "@/components/theme-toggle"
import { cn } from "@/lib/utils"

export interface NavLink {
  href: string
  label: string
  /** Whether it's also in the bar on phones, where the rest are in the menu. */
  phone?: boolean
}

const square = "flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"

/** Every page, one tap away on phones. The browser closes it on Escape, or on a tap anywhere else. */
function PhoneMenu({ links, current }: { links: NavLink[]; current: (href: string) => boolean }) {
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" popoverTarget="site-menu" aria-label="Menu" className={cn(square, "md:hidden")}>
        {open ? <X aria-hidden className="h-[18px] w-[18px]" /> : <Menu aria-hidden className="h-[18px] w-[18px]" />}
      </button>
      <div
        ref={menu}
        id="site-menu"
        popover="auto"
        onToggle={(e) => setOpen(e.newState === "open")}
        className="site-menu inset-x-3 bottom-auto top-[4.25rem] m-0 w-auto rounded-xl border bg-paper p-1.5 text-gray-900 shadow-[0_18px_40px_-16px_rgb(0_0_0/0.5)] md:hidden"
      >
        <ul>
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={current(l.href) ? "page" : undefined}
                onClick={() => menu.current?.hidePopover()}
                className={cn("flex h-12 items-center rounded-lg px-3.5 text-base", current(l.href) ? "bg-gray-100 font-medium" : "text-gray-700")}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-1.5 flex items-center justify-between border-t pl-3.5 pt-1.5 text-sm text-gray-500">
          Light or dark
          <ThemeToggle />
        </div>
      </div>
    </>
  )
}

export default function Navbar({ links }: { links: NavLink[] }) {
  const pathname = usePathname()
  const [key, setKey] = useState("Ctrl K")
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setKey("⌘K")
  }, [])
  const current = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:top-4"
      style={{ viewTransitionName: "site-header" }}
    >
      <nav
        aria-label="Main"
        className="pointer-events-auto flex items-center gap-0.5 rounded-xl border border-gray-200/80 bg-paper/80 p-1 shadow-[0_10px_30px_-14px_rgb(0_0_0/0.35)] backdrop-blur-md max-md:w-full"
      >
        <Link href="/" className="flex h-9 items-center gap-2 rounded-lg pl-2.5 pr-3 text-gray-900" aria-label="Camp Notes home">
          <Logo className="h-5 w-5 text-brush" />
          <span className="hidden font-display text-sm font-semibold tracking-tight min-[480px]:inline">Camp Notes</span>
        </Link>
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current(l.href) ? "page" : undefined}
            className={cn(
              "flex h-9 items-center whitespace-nowrap rounded-lg px-2.5 text-sm transition-colors lg:px-3.5",
              current(l.href) ? "bg-gray-100 font-medium text-gray-900" : "text-gray-600 hover:text-gray-900",
              !l.phone && "max-md:hidden",
            )}
          >
            {l.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={openSearch}
          aria-label="Search champions"
          className="flex h-9 items-center gap-2 rounded-lg px-2.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 max-md:ml-auto"
        >
          <Search className="h-4 w-4" />
          <kbd className="hidden font-sans text-xs lg:inline">{key}</kbd>
        </button>
        <span className="max-md:hidden">
          <ThemeToggle />
        </span>
        <PhoneMenu links={links} current={current} />
      </nav>
    </header>
  )
}
