"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"

import ClassTag from "@/components/class-tag"
import type { Archetype } from "@/lib/archetypes"

const OPEN = "open-search"
export const openSearch = () => window.dispatchEvent(new Event(OPEN))

export interface SearchEntry {
  name: string
  href: string
  portrait: string
  archetype: Archetype
  hint?: string
}

const item =
  "flex cursor-pointer items-center gap-3 rounded py-1.5 pl-1.5 pr-4 text-sm text-gray-700 data-[selected=true]:bg-gray-100 data-[selected=true]:text-gray-900"

export default function Search({ entries }: { entries: SearchEntry[] }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener("keydown", onKey)
    window.addEventListener(OPEN, onOpen)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener(OPEN, onOpen)
    }
  }, [])

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Search champions"
      overlayClassName="fixed inset-0 z-50 bg-black/40"
      contentClassName="fixed left-1/2 top-[14vh] z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 overflow-hidden rounded-xl border bg-paper p-2 shadow-2xl"
    >
      <Command.Input
        placeholder="Search champions"
        className="h-11 w-full bg-transparent px-4 text-base text-gray-900 outline-none placeholder:text-gray-400"
      />
      <Command.List className="mt-1 max-h-[50vh] overflow-y-auto">
        <Command.Empty className="px-4 py-6 text-sm text-gray-500">
          No jungle stats for that champion yet.
        </Command.Empty>
        {entries.map((e) => (
          <Command.Item
            key={e.href}
            value={e.name}
            className={item}
            onSelect={() => {
              setOpen(false)
              router.push(e.href)
            }}
          >
            <span className="h-8 w-8 overflow-hidden rounded bg-gray-100">
              <Image src={e.portrait} alt="" width={32} height={32} className="scale-[1.14]" />
            </span>
            <span className="flex flex-1 items-center gap-2">
              {e.name}
              <ClassTag archetype={e.archetype} height={17} />
            </span>
            {e.hint && <span className="text-xs text-gray-500">{e.hint}</span>}
          </Command.Item>
        ))}
      </Command.List>
    </Command.Dialog>
  )
}
