import { ImageResponse } from "next/og"

import { Author, baron, DARK, Dots, fonts, Title } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Camp Notes: jungle tier lists, builds and guides, with Baron Nashor roaring at the title"

/**
 * The site's card, opening like the homepage: the title with its ward, and Baron roaring at it. The line is short because
 * Discord writes the site's full description above the picture.
 */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        <Dots />
        <img src={baron.src} width={baron.width} height={baron.height} style={{ position: "absolute", left: 1262 - baron.width, top: 0 }} />

        <div style={{ position: "absolute", left: 64, top: 214, display: "flex", flexDirection: "column" }}>
          <Title size={102} />
          <div style={{ fontFamily: "Manrope", fontSize: 34, lineHeight: 1.35, color: DARK.gray, marginTop: 20 }}>Jungle tier lists, builds and guides</div>
        </div>
        <div style={{ position: "absolute", left: 64, top: 500, display: "flex" }}>
          <Author size={1.15} />
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
