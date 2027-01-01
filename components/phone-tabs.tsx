"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { HOME, isCurrent, PAGES } from "@/lib/nav"
import { cn } from "@/lib/utils"

/** The menu bar's pages along the bottom of a phone, where a thumb reaches, in a bar like the one at the top. */
export default function PhoneTabs() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Pages"
      style={{ viewTransitionName: "site-tabs" }}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-paper from-40% to-transparent px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-3 md:hidden"
    >
      <ul className="pointer-events-auto flex h-[calc(var(--tabs)-0.5rem)] gap-0.5 rounded-xl border border-gray-200/80 bg-paper/95 p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_10px_30px_-14px_rgb(0_0_0/0.35)] backdrop-blur-xl">
        {[HOME, ...PAGES].map(({ href, label, Icon }) => {
          const on = isCurrent(href, pathname)
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={cn("flex h-full flex-col items-center justify-center gap-1 whitespace-nowrap rounded-lg text-[11px] leading-none", on ? "bg-gray-100 font-medium text-gray-900" : "text-gray-500")}
              >
                <Icon aria-hidden className="h-[18px] w-[18px]" strokeWidth={1.75} />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
