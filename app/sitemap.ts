import type { MetadataRoute } from "next"

import { championSlug } from "@/lib/champions"
import { ASK_IS_OPEN } from "@/lib/drafts"
import { guides } from "@/lib/guides"
import { SITE } from "@/lib/meta"
import { roster } from "@/lib/roster"
import { soloq } from "@/lib/soloq"

/** Every page, so search engines find the champion pages and guides, not just the homepage. */
export default function sitemap(): MetadataRoute.Sitemap {
  // Pages built from the solo queue data change whenever the data bot pushes.
  const data = soloq ? { lastModified: new Date(soloq.updated), changeFrequency: "hourly" as const } : {}
  return [
    { url: SITE, priority: 1, ...data },
    ...(soloq ? [{ url: `${SITE}/tierlist/soloq`, priority: 0.9, ...data }] : []),
    { url: `${SITE}/tierlist/pro`, priority: 0.8 },
    { url: `${SITE}/guides`, priority: 0.8 },
    ...guides.map((g) => ({ url: `${SITE}/guides/${championSlug(g.championId)}`, priority: 0.8 })),
    { url: `${SITE}/fundamentals`, priority: 0.7 },
    ...roster.map((c) => ({ url: `${SITE}/champions/${c.slug}`, priority: 0.6, ...data })),
    ...(ASK_IS_OPEN ? [{ url: `${SITE}/ask`, priority: 0.7 }] : []),
    { url: `${SITE}/about`, priority: 0.5 },
    { url: `${SITE}/terms`, priority: 0.1 },
    { url: `${SITE}/privacy`, priority: 0.1 },
  ]
}
