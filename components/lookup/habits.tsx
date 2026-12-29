import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Rich } from "@/components/rich"
import { ToneMark } from "@/components/review/tone"
import type { Habit, Player } from "@/lib/lookup/types"

function List({ title, tone, habits }: { title: string; tone: "better" | "good"; habits: Habit[] }) {
  if (!habits.length) return null
  return (
    <div>
      <h3 className="text-lg">{title}</h3>
      <ul className="mt-4 divide-y border-t">
        {habits.map((h) => (
          <li key={h.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 py-5">
            <ToneMark tone={tone} className="mt-0.5" />
            <div className="leading-relaxed text-gray-700">
              <h4 className="font-display text-base font-semibold leading-snug tracking-tight text-gray-900">{h.title}</h4>
              <p className="mt-1.5">
                <Rich text={h.evidence} />
              </p>
              {h.instead && (
                <p className="mt-1.5">
                  <Rich text={h.instead} />
                </p>
              )}
              {h.read && (
                <Link href={h.read.href} className="group mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-gray-900 hover:text-brushink">
                  {h.read.label}
                  <ArrowRight aria-hidden className="h-4 w-4 text-brushink transition-transform group-hover:translate-x-0.5" />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** What a player keeps doing, with the page of this site that covers each one. What to change comes first and has more room. */
export default function Habits({ habits }: { habits: Player["habits"] }) {
  return (
    <div className="grid gap-x-14 gap-y-12 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <List title="Work on" tone="better" habits={habits.better} />
      <List title="Keep doing" tone="good" habits={habits.good} />
    </div>
  )
}
