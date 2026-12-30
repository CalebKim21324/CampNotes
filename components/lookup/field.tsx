"use client"

import { useId, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, LoaderCircle } from "lucide-react"

import { parseRiotId, playerPath } from "@/lib/lookup/id"
import { cn } from "@/lib/utils"

/** Where a Riot ID goes in. North America is the only server for now, so it's a label and not a choice. */
export default function LookupField({ initial = "", className }: { initial?: string; className?: string }) {
  const id = useId()
  const router = useRouter()
  const [value, setValue] = useState(initial)
  const [wrong, setWrong] = useState(false)
  const [loading, startLoading] = useTransition()

  return (
    <form
      className={className}
      // The message under the field says more than the browser's own would.
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const riotId = parseRiotId(value)
        setWrong(!riotId)
        if (riotId && !loading) startLoading(() => router.push(playerPath("na", riotId)))
        else e.currentTarget.querySelector("input")?.focus()
      }}
    >
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-gray-900">
        Riot ID
      </label>
      <div
        className={cn(
          "flex items-center gap-1 rounded-2xl border border-gray-400 bg-paper p-2 transition-colors has-[input:focus]:border-brush",
          wrong && "border-danger has-[input:focus]:border-danger",
        )}
      >
        <abbr title="North America" className="ml-1 rounded-md bg-gray-100 px-2 py-1 text-[13px] max-[350px]:hidden font-medium text-gray-600 no-underline">
          NA
        </abbr>
        <input
          id={id}
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            setWrong(false)
          }}
          placeholder="Name#TAG"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="search"
          aria-invalid={wrong}
          aria-describedby={wrong ? `${id}-wrong` : undefined}
          className="h-10 min-w-0 flex-1 bg-transparent px-2 text-[1rem] text-gray-900 sm:text-base outline-none placeholder:text-gray-500"
        />
        <button
          type="submit"
          aria-disabled={loading}
          className="press flex h-10 shrink-0 items-center gap-2 rounded-xl bg-gray-900 px-3.5 text-sm sm:px-4 font-medium text-paper hover:opacity-85"
        >
          Look up
          {loading ? (
            <LoaderCircle aria-hidden className="h-4 w-4 motion-safe:animate-spin" />
          ) : (
            <ArrowRight aria-hidden className="h-4 w-4 max-[380px]:hidden" />
          )}
        </button>
      </div>
      <p id={`${id}-wrong`} role="alert" className="mt-2.5 text-sm text-dangerink empty:hidden">
        {wrong && "Type the name and the tag, like Klove#Caleb. The tag is the part after the #."}
      </p>
    </form>
  )
}
