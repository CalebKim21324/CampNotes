import Link from "next/link"

import { smallFrame, smallOption, tallSmall } from "@/components/segmented"
import { cn } from "@/lib/utils"

export const queues = [
  { slug: "soloq", label: "Solo queue" },
  { slug: "pro", label: "Pro play" },
]

/** Solo queue or pro play. Links, since each is its own page, that look like the Segmented switches beside them. */
export default function TierQueue({ queue }: { queue: string }) {
  return (
    <nav aria-label="Queue" className={smallFrame}>
      {queues.map((q) => (
        <Link
          key={q.slug}
          href={`/tierlist/${q.slug}`}
          aria-current={q.slug === queue ? "page" : undefined}
          className={cn(
            tallSmall,
            smallOption,
            "flex items-center",
            q.slug === queue ? "bg-gray-900 font-medium text-paper" : "text-gray-600 hover:text-gray-900",
          )}
        >
          {q.label}
        </Link>
      ))}
    </nav>
  )
}
