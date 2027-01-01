import type { Metadata } from "next"

import Hero from "@/components/home/hero"
import JsonLd from "@/components/json-ld"
import HomePage from "@/components/home/home-page"
import { pageMeta, SITE, TAGLINE } from "@/lib/meta"

export const metadata: Metadata = {
  ...pageMeta("Jungle tier lists and champion guides", TAGLINE),
  title: { absolute: "Camp Notes" },
}

export default function Home() {
  return (
    <>
      <JsonLd data={[{ "@type": "WebSite", name: "Camp Notes", url: SITE, description: TAGLINE }]} />
      <HomePage hero={<Hero />} />
    </>
  )
}
