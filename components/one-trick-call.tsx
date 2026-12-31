import Portrait from "@/components/portrait"
import { secondary } from "@/lib/button"
import { writtenGuides } from "@/lib/guides"
import { roster } from "@/lib/roster"
import { cn } from "@/lib/utils"

/**
 * Invites one-tricks to write guides for champions not covered yet. The portraits are junglers without a guide.
 * The link goes to kimcaleb.com until the Camp Notes Discord exists; then use a never-expiring invite.
 */
export default function OneTrickCall() {
  const written = new Set(writtenGuides().map((g) => g.championId))
  const open = roster.filter((c) => !written.has(c.id))
  const some = [0, 0.25, 0.5, 0.75].map((at) => open[Math.floor(at * open.length)]).filter(Boolean)
  return (
    <div className="mt-9 flex flex-col gap-5 rounded-xl border bg-paper/70 p-5 sm:mt-12 md:flex-row md:items-center md:gap-8 md:p-8">
      <span aria-hidden className="flex shrink-0 -space-x-3">
        {some.map((c) => (
          <span key={c.id} className="overflow-hidden rounded-lg border-2 border-paper">
            <Portrait id={c.id} size={48} />
          </span>
        ))}
      </span>
      <div className="flex-1">
        <h3 className="text-lg sm:text-xl">One-trick someone else?</h3>
        <p className="mt-1.5 max-w-xl leading-relaxed text-gray-600">
          Every other jungler is open. If you play one at a high level, you can write its guide with your name on it.
        </p>
      </div>
      <a
        href="https://kimcaleb.com"
        className={cn(secondary, "self-start md:self-auto")}
      >
        Reach me at kimcaleb.com
      </a>
    </div>
  )
}
