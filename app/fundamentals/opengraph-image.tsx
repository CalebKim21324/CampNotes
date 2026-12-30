import { ImageResponse } from "next/og"

import { rules } from "@/lib/fundamentals"
import { Brand, DARK, Dots, elder, fonts, Gold, heading, Shade } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Jungle fundamentals on Camp Notes, with the Elder Dragon"

/** The Elder Dragon, and the three rules of the first six minutes. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        <img src={elder.src} width={elder.width} height={elder.height} style={{ position: "absolute", left: 1200 - elder.width, top: 0 }} />
        <Shade image="linear-gradient(90deg, #090C0A 0%, #090C0A 32%, rgba(9,12,10,0.72) 43%, rgba(9,12,10,0) 62%)" />
        <Dots until={520} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px" }}>
          <Brand color={DARK.ink} />
          <div style={{ display: "flex", flexDirection: "column", ...heading(82) }}>
            <span>Jungle</span>
            <Gold size={82}>fundamentals</Gold>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, fontFamily: "Manrope", fontWeight: 600, fontSize: 32 }}>
            {rules.map((rule, i) => (
              <div key={rule.id} style={{ display: "flex" }}>
                <span style={{ width: 42, color: "#f2b632" }}>{String(i + 1)}</span>
                <span>{rule.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
