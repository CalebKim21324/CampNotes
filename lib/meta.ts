import type { Metadata } from "next"

/**
 * The site's address, for share cards, the sitemap and robots.txt. Bought through Vercel on Dec 19, 2026; Vercel sends
 * campnotes.lol to www. next.config.mjs sends the old campnotes.vercel.app here too.
 */
export const SITE = "https://www.campnotes.lol"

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
