import { SITE } from "@/lib/meta"

/** Where a page sits on the site, from the homepage down, as names and paths. */
export const trail = (...steps: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Camp Notes", ""] as const, ...steps].map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: SITE + path,
  })),
})

/** What a page is about, in the form search engines read. Visitors don't see it. */
export default function JsonLd({ data }: { data: object[] }) {
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": data })
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json.replace(/</g, "\\u003c") }} />
}
