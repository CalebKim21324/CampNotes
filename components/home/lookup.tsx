import Link from "next/link"

import Gold from "@/components/gold"
import LookupDemo from "@/components/lookup/demo"
import LookupField from "@/components/lookup/field"
import { secondary } from "@/lib/button"
import { LOOKUP_IS_OPEN } from "@/lib/drafts"
import { examplePath } from "@/lib/lookup/made-up"
import { cn } from "@/lib/utils"

/** Player lookup on the homepage: what it's for, next to one of the example player's games. */
export default function HomeLookup({ heading }: { heading: string }) {
  return (
    <section className="band py-12 sm:py-20">
      <div className="wide grid grid-cols-1 items-center gap-x-14 gap-y-9 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] xl:gap-x-20">
        <LookupDemo className="lift max-lg:order-2" />
        <div>
          <h2 className={heading}>
            Go back over <Gold>your own games</Gold>
          </h2>
          <p className="mt-2.5 max-w-md text-gray-600">
            Each jungle game scored next to how Challenger junglers play, with one thing to do better next time.
          </p>
          {LOOKUP_IS_OPEN ? (
            <LookupField className="mt-6" />
          ) : (
            <>
              <p className="mt-4 max-w-md text-gray-600">
                <span className="font-medium text-gray-900">Not open yet.</span> Riot has to approve Camp Notes before it can look anyone up.
              </p>
              <Link href={examplePath} className={cn(secondary, "mt-6")}>
                See an example
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
