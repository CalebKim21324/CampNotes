import type { Metadata } from "next"

import Profile from "@/components/lookup/profile"
import { PageTransition } from "@/components/motion"
import { madeUp } from "@/lib/lookup/made-up"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta("Example player", "What a player lookup on Camp Notes will show, with a player who doesn't exist.", { siteCard: true })

/** What a lookup will give, for everyone who can't look anyone up yet. */
export default function ExamplePage() {
  return (
    <PageTransition>
      {/* Keeps the hero's pull up to the top of the screen inside, like on a real player's page. */}
      <div className="flow-root">
        <Profile
          player={madeUp}
          note={
            <p className="rounded-xl border-2 border-dashed border-gray-300 px-5 py-4 text-sm leading-relaxed text-gray-600">
              <span className="font-medium text-gray-900">This player is made up, and so are their games.</span> Player lookup isn&apos;t open
              yet: Riot has to approve Camp Notes first. This is what you&apos;ll get for your own games when it is.
            </p>
          }
        />
      </div>
    </PageTransition>
  )
}
