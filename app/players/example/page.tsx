import type { Metadata } from "next"
import Link from "next/link"

import Profile from "@/components/lookup/profile"
import { PageTransition } from "@/components/motion"
import { example } from "@/lib/lookup/example"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = pageMeta("Example player", "What a player lookup shows, with a made-up player.", { siteCard: true })

export default function ExamplePlayerPage() {
  return (
    <PageTransition>
      <Profile
        player={example}
        note={
          <p className="rounded-xl border-2 border-dashed border-gray-300 px-5 py-4 text-sm leading-relaxed text-gray-600">
            <span className="font-medium text-gray-900">This is an example.</span> The player and the games are made up, to show what a lookup
            gives you.{" "}
            <Link href="/players" className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900">
              Look someone up
            </Link>
          </p>
        }
      />
    </PageTransition>
  )
}
