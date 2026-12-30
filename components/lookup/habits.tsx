import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { Rich } from "@/components/rich"
import { ToneMark } from "@/components/review/tone"
import type { Compared, Habit, Player } from "@/lib/lookup/types"
import { cn } from "@/lib/utils"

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
                <Link href={h.read.href} className="group -mb-2 mt-1 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-gray-900 hover:text-brushink">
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

/** Everything that was counted, next to how it usually goes for Challenger junglers. */
function Comparison({ rows }: { rows: Compared[] }) {
  return (
    <table className="w-full max-w-2xl tabular-nums">
      <thead>
        <tr className="border-b text-xs text-gray-500 [&>th]:pb-2 [&>th]:pl-4 [&>th]:text-right [&>th]:font-normal">
          <th scope="col" className="!pl-0 !text-left">
            What was counted
          </th>
          <th scope="col" className="w-20 sm:w-36">
            These games
          </th>
          <th scope="col" className="w-24 sm:w-36">
            Challenger
          </th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row" className="py-3 text-left font-normal leading-snug text-gray-700">
              {r.label}
            </th>
            <td className="py-3 pl-4 text-right font-semibold text-gray-900">{r.mine}</td>
            <td className="py-3 pl-4 text-right text-gray-600">{r.usual}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/**
 * What a player keeps doing, with the page of this site that covers each one. What to change comes first and has more room.
 * With only one of the two, it takes the whole width a line of text can use. Under them, everything that was counted.
 */
export default function Habits({ habits }: { habits: Player["habits"] }) {
  const both = habits.better.length > 0 && habits.good.length > 0
  return (
    <div className="space-y-10 sm:space-y-14">
      {habits.better.length + habits.good.length > 0 && (
        <div className={cn("grid gap-x-14 gap-y-9", both ? "md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]" : "max-w-3xl")}>
          <List title="Work on" tone="better" habits={habits.better} />
          <List title="Keep doing" tone="good" habits={habits.good} />
        </div>
      )}
      {!!habits.compared?.length && <Comparison rows={habits.compared} />}
    </div>
  )
}
