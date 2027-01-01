"use client"

import { useId, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowUp, ArrowUpRight } from "lucide-react"

import Logo from "@/components/logo"
import Portrait from "@/components/portrait"
import { cn } from "@/lib/utils"
import { leaveQuestion } from "@/lib/voice/handoff"
import { MAX_QUESTION } from "@/lib/voice/types"

export interface AskExample {
  question: string
  answer: string
  source: { href: string; label: string; champions: string[] }
}

/** A field that takes a question to /ask, and next to it what an answer looks like, for each of the examples. */
export default function AskDemo({ examples, children }: { examples: AskExample[]; children: React.ReactNode }) {
  const id = useId()
  const router = useRouter()
  const [value, setValue] = useState("")
  const [on, setOn] = useState(0)

  return (
    <div className="grid grid-cols-1 items-center gap-x-14 gap-y-7 sm:gap-y-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] xl:gap-x-20">
      <div>
        {children}
        <form
          className="mt-6 flex items-center gap-1 rounded-xl border border-gray-300 bg-paper p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-colors has-[input:focus]:border-brush"
          onSubmit={(e) => {
            e.preventDefault()
            const question = value.trim()
            if (!question) return e.currentTarget.querySelector("input")?.focus()
            leaveQuestion(question)
            router.push("/ask")
          }}
        >
          <label htmlFor={id} className="sr-only">
            Your question
          </label>
          <input
            id={id}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={MAX_QUESTION}
            placeholder="Ask a jungle question"
            autoComplete="off"
            enterKeyHint="send"
            className="h-10 min-w-0 flex-1 bg-transparent px-3 text-[16px] text-gray-900 outline-none placeholder:text-gray-500 sm:text-base"
          />
          <button type="submit" aria-label="Ask" className="press cta flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
            <ArrowUp aria-hidden className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </button>
        </form>
        <p id={`${id}-examples`} className="mt-5 text-sm text-gray-500 sm:mt-7">
          See an example
        </p>
        <ul aria-labelledby={`${id}-examples`} className="mt-1.5 border-l">
          {examples.map((e, i) => (
            <li key={e.question}>
              <button
                type="button"
                aria-pressed={i === on}
                onClick={() => setOn(i)}
                className={cn(
                  "-ml-px flex min-h-11 w-full items-center border-l-2 py-2 pl-4 text-left leading-snug transition-colors",
                  i === on ? "border-gray-900 font-medium text-gray-900" : "border-transparent text-gray-600 hover:border-gray-400 hover:text-gray-900",
                )}
              >
                {e.question}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative isolate flex items-center overflow-hidden rounded-2xl bg-rift-deep p-3.5 py-7 sm:px-12 sm:py-16">
        <Image src="/rift.webp" alt="" fill sizes="(min-width: 1024px) 700px, 100vw" className="-z-10 object-cover object-[62%_60%]" />
        <span className="absolute inset-0 -z-10 bg-rift-deep/40" />
        <div className="lift w-full rounded-xl bg-paper p-4 sm:p-6">
          {/* All of them lie in one cell, so the panel stays as tall as the longest and nothing jumps. */}
          <div aria-live="polite" className="grid grid-cols-1">
            {examples.map((e, i) => (
              <div key={e.question} className={cn("flex flex-col [grid-area:1/1]", i === on ? "turn-in" : "invisible")}>
                <p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-gray-100 px-4 py-2.5 text-sm text-gray-900 sm:text-base">{e.question}</p>
                <div className="mt-5 flex gap-3">
                  <Logo className="mt-0.5 h-5 w-5 shrink-0 text-gray-900" />
                  <div className="min-w-0">
                    <p className="text-sm leading-relaxed text-gray-900 sm:text-base sm:leading-relaxed">{e.answer}</p>
                    <Link
                      href={e.source.href}
                      className="press mt-4 inline-flex h-9 max-w-full items-center gap-2 rounded-lg border px-2.5 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    >
                      {e.source.champions.length > 0 && (
                        <span className="flex shrink-0 gap-1">
                          {e.source.champions.map((c) => (
                            <Portrait key={c} id={c} size={20} />
                          ))}
                        </span>
                      )}
                      <span className="truncate">{e.source.label}</span>
                      <ArrowUpRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
