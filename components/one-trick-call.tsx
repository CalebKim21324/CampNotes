import { secondary } from "@/lib/button"
import { cn } from "@/lib/utils"

/**
 * Invites one-tricks to write guides for champions not covered yet. The dashed frame marks an empty slot.
 * The link goes to kimcaleb.com until the Camp Notes Discord exists; then use a never-expiring invite.
 */
export default function OneTrickCall() {
  return (
    <div className="mt-9 flex flex-col gap-5 rounded-xl border-2 border-dashed border-gray-300 p-5 sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <div>
        <h3 className="text-lg sm:text-xl">One-trick someone else?</h3>
        <p className="mt-1.5 max-w-xl leading-relaxed text-gray-600">
          Every other jungler is open. If you play one at a high level, you can write its guide with your name on it.
        </p>
      </div>
      <a
        href="https://kimcaleb.com"
        className={cn(secondary, "self-start sm:self-auto")}
      >
        Reach me at kimcaleb.com
      </a>
    </div>
  )
}
