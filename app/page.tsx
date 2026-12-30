import type { Metadata } from "next"

import Hero from "@/components/home/hero"
import HomePage from "@/components/home/home-page"
import { pageMeta, TAGLINE } from "@/lib/meta"

export const metadata: Metadata = {
  ...pageMeta("Jungle tier lists and champion guides", TAGLINE),
  title: { absolute: "Camp Notes" },
}

export default function Home() {
  return <HomePage hero={<Hero />} />
}
