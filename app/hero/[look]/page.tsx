import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import Hero, { HEROES, type HeroLook } from "@/components/home/hero"
import HomePage from "@/components/home/home-page"
import { SHOW_UNRELEASED } from "@/lib/drafts"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Homepage options", robots: { index: false } }
export const dynamicParams = false
export const generateStaticParams = () => Object.keys(HEROES).map((look) => ({ look }))

/** The homepage with each of its heroes to choose from. Never on the live site. */
export default async function HeroPreview({ params }: { params: Promise<{ look: string }> }) {
  if (!SHOW_UNRELEASED) notFound()
  const look = (await params).look as HeroLook
  return (
    <>
      <HomePage hero={<Hero look={look} />} />
      <nav aria-label="Homepage options" className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 gap-1 whitespace-nowrap rounded-xl border bg-paper/90 p-1 text-sm shadow-xl backdrop-blur">
        {Object.entries(HEROES).map(([id, name]) => (
          <Link key={id} href={`/hero/${id}`} aria-current={id === look ? "page" : undefined} className={cn("rounded-lg px-4 py-2 font-medium", id === look ? "bg-gray-900 text-paper" : "text-gray-600 hover:bg-gray-100")}>
            {name}
          </Link>
        ))}
      </nav>
    </>
  )
}
