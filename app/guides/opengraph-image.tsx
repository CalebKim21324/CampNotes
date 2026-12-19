import { ImageResponse } from "next/og"

import { portraitUrl } from "@/lib/champions"
import { guides, guidesLine, mainGuides } from "@/lib/guides"
import { DARK, Fireflies, fonts, PageCard } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Champion guides on Camp Notes"

/** Every guide's champion, three by three: the mains first, edged in green. */
const TILE = 124
const GAP = 14

export default function Image() {
  const mains = new Set(mainGuides.map((g) => g.championId))
  const side = TILE * 3 + GAP * 2
  const aside = (
    <>
      <Fireflies only={[1, 3, 4, 8]} />
      {/* Placed from the left: next/og misplaces `right` inside a fragment. */}
      <div style={{ position: "absolute", left: 1200 - 80 - side, top: (630 - side) / 2, width: side, display: "flex", flexWrap: "wrap", gap: GAP }}>
        {guides.slice(0, 9).map((g) => (
          <img
            key={g.championId}
            src={portraitUrl(g.championId)}
            width={TILE}
            height={TILE}
            style={{ borderRadius: 16, border: mains.has(g.championId) ? `3px solid ${DARK.brush}` : "3px solid rgba(245,245,245,0.12)" }}
          />
        ))}
      </div>
    </>
  )
  return new ImageResponse(<PageCard title="Champion guides" line={guidesLine()} aside={aside} />, { ...size, fonts })
}
