import { ImageResponse } from "next/og"

import { rules } from "@/lib/fundamentals"
import { DARK, fonts, PageCard } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Jungle fundamentals on Camp Notes"

/** The rule tiles: the tier list card's S panel colors, the site's brush green at 10% over the dark paper. */
const TILE = { width: 430, height: 118, gap: 22, fill: "#141D12", edge: "rgba(118,178,86,0.4)" }

export default function Image() {
  const stack = rules.length * TILE.height + (rules.length - 1) * TILE.gap
  const aside = (
    // Placed from the left: next/og misplaces `right` inside a fragment.
    <div style={{ position: "absolute", left: 1200 - 72 - TILE.width, top: (630 - stack) / 2, display: "flex", flexDirection: "column", gap: TILE.gap }}>
      {rules.map((rule, i) => (
        <div
          key={rule.id}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            width: TILE.width,
            height: TILE.height,
            padding: "0 32px",
            borderRadius: 14,
            background: TILE.fill,
            border: `2px solid ${TILE.edge}`,
            fontFamily: "Manrope",
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 44, color: DARK.brush, width: 52 }}>{String(i + 1)}</div>
          <div style={{ fontWeight: 600, fontSize: 30, color: DARK.ink, letterSpacing: "-0.02em" }}>{rule.title}</div>
        </div>
      ))}
    </div>
  )
  return new ImageResponse(
    <PageCard title="Jungle fundamentals" line="What to get right every game, whichever champion you play." aside={aside} />,
    { ...size, fonts },
  )
}
