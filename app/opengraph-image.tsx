import { ImageResponse } from "next/og"

import { Author, baron, DARK, Dots, fonts, Gold, heading } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Camp Notes: jungle tier lists, builds and guides, with Baron Nashor roaring at the headline"

/**
 * The site's card, opening like the homepage: its headline, and Baron roaring at it. The line is short because Discord writes the
 * site's name and full description above the picture.
 */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        <Dots />
        <img src={baron.src} width={baron.width} height={baron.height} style={{ position: "absolute", left: 1262 - baron.width, top: 0 }} />

        <div style={{ position: "absolute", left: 64, top: 130, display: "flex", flexDirection: "column" }}>
          <div style={{ ...heading(88), display: "flex" }}>
            <Gold size={88}>Jungle</Gold>
            <div style={{ marginLeft: 22 }}>with</div>
          </div>
          <div style={{ ...heading(88), marginTop: 18 }}>a plan.</div>
          <div style={{ fontFamily: "Manrope", fontSize: 34, lineHeight: 1.35, color: DARK.gray, marginTop: 20 }}>Tier lists, builds and guides</div>
        </div>
        <div style={{ position: "absolute", left: 64, top: 500, display: "flex" }}>
          <Author size={1.15} />
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
