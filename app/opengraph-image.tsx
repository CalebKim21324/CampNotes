import { ImageResponse } from "next/og"

import { fonts, LIGHT, LogoMark, riftLines } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Camp Notes: jungle tier lists and champion guides"

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: LIGHT.paper, color: LIGHT.ink }}>
        <img src={riftLines(LIGHT.brush)} width={980} height={980} style={{ position: "absolute", right: -260, top: -200, opacity: 0.16 }} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 88px", width: "100%" }}>
          <LogoMark size={104} color={LIGHT.brush} />
          <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 150, lineHeight: 1, letterSpacing: "-0.035em", marginTop: 28 }}>Camp Notes</div>
          <div style={{ fontFamily: "Manrope", fontSize: 38, lineHeight: 1.35, color: LIGHT.gray, marginTop: 28, maxWidth: 820 }}>
            Jungle tier lists built on real games, and champion guides by a Master jungler.
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
