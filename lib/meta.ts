import type { Metadata } from "next"

import { ASK_IS_OPEN } from "@/lib/drafts"

/**
 * The site's address, for share cards, the sitemap and robots.txt. Bought through Vercel on Dec 19, 2026; Vercel sends
 * campnotes.lol to www. next.config.mjs sends the old campnotes.vercel.app here too.
 */
export const SITE = "https://www.campnotes.lol"

/** What the site is, in one sentence: under its name on the homepage, in the footer, in search results and in link previews. */
export const TAGLINE = ASK_IS_OPEN
  ? "Jungle tier lists and builds from real games, guides from a jungler who climbed to Master, and answers to your questions."
  : "Jungle tier lists and builds from real games, and guides from a jungler who climbed to Master."

/**
 * A page's title and description, for the browser tab and for link previews. The preview's title leaves off the
 * tab's " | Camp Notes": Discord and the others already show the site's name above it.
 *
 * Setting the preview here stops a page inheriting the site's card, so a page without an opengraph-image file of its
 * own passes `siteCard`. Don't pass it otherwise: it would replace the page's own card.
 */
export function pageMeta(title: string, description: string, { siteCard = false } = {}): Metadata {
  return {
    title,
    description,
    openGraph: { siteName: "Camp Notes", type: "website", title, description, ...(siteCard && { images: "/opengraph-image" }) },
  }
}
