import type { Metadata } from "next"

import Hero from "@/components/home/hero"
import HomePage from "@/components/home/home-page"
import { pageMeta } from "@/lib/meta"

export const metadata: Metadata = {
  ...pageMeta("Jungle tier lists and champion guides", "Jungle tier lists built on real games, plus guides and fundamentals from a jungler who climbed to Master."),
  title: { absolute: "Camp Notes" },
}

export default function Home() {
  return <HomePage hero={<Hero />} />
}
