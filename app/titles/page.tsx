import type { Metadata } from "next"
import { notFound } from "next/navigation"

import TitleGallery from "@/components/title/gallery"
import { ON_THIS_COMPUTER } from "@/lib/drafts"

export const metadata: Metadata = { title: "Title ideas", robots: { index: false, follow: false } }

/** Every idea for the homepage's title side by side, to pick from. Only on Caleb's own computer. */
export default function TitlesPage() {
  if (!ON_THIS_COMPUTER) notFound()
  return (
    <>
      <h1 className="text-[2rem] sm:text-[2.5rem]">Title ideas</h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-gray-600">Click one to play it again. The first is on the homepage now.</p>
      <TitleGallery />
    </>
  )
}
