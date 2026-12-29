import Link from "next/link"

import { tall } from "@/components/segmented"
import { cn } from "@/lib/utils"

export const queues = [
  { slug: "soloq", label: "Solo queue" },
  { slug: "pro", label: "Pro play" },
]

/** For every switch above the tier list: narrower on phones, so two share a row at 360px. */
export const switchFit = "max-sm:[&>*]:px-2.5"

/** Solo queue or pro play. Links, since each is its own page, that look like the Segmented switches beside them. */
export default function TierQueue({ queue }: { queue: string }) {
  return (
    <nav aria-label="Queue" className={cn("inline-flex shrink-0 rounded-lg border bg-paper/70 p-1 backdrop-blur", switchFit)}>
      {queues.map((q) => (
        <Link
          key={q.slug}
          href={`/tierlist/${q.slug}`}
          aria-current={q.slug === queue ? "page" : undefined}
          className={cn(
            tall,
            "flex h-8 items-center whitespace-nowrap rounded px-3.5 text-sm transition-colors",
            q.slug === queue ? "bg-gray-900 font-medium text-paper" : "text-gray-600 hover:text-gray-900",
          )}
        >
          {q.label}
        </Link>
      ))}
    </nav>
  )
}
