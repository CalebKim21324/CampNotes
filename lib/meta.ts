import type { Metadata } from "next"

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
