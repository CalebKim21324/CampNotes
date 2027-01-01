"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * Detail that waits behind a button on phones, where a long page takes many screens. Wider screens always show it.
 * A link to something inside opens it and goes there.
 */
export default function PhoneMore({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const goTo = useRef<string | null>(null)
  const id = useId()

  useEffect(() => {
    const find = (hash: string) => {
      const target = hash.length > 1 && box.current?.querySelector(`#${CSS.escape(decodeURIComponent(hash.slice(1)))}`)
      if (!target) return
      goTo.current = target.id
      setOpen(true)
    }
    const onHash = () => find(location.hash)
    // Links within the page don't always fire hashchange, so the click counts too.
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

  useEffect(() => {
    if (!open || !goTo.current) return
    document.getElementById(goTo.current)?.scrollIntoView()
    goTo.current = null
  }, [open])

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="press mt-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border bg-paper/70 px-4 text-left text-[15px] font-medium text-gray-900 sm:hidden"
      >
        {label}
        <ChevronDown aria-hidden className={cn("h-4 w-4 shrink-0 text-brushink transition-transform", open && "rotate-180")} />
      </button>
      <div ref={box} id={id} className={cn(!open && "max-sm:hidden")}>
        {children}
      </div>
    </>
  )
}
