import { ImageResponse } from "next/og"

import { splashUrl } from "@/lib/champions"
import { Author, Brand, DARK, Dots, fonts, heading, picture } from "@/lib/og"
import { FAVORITE } from "@/lib/owner"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "About Caleb, the peak Master jungler behind Camp Notes"

/** The framed favorite skin from the top of the About page. */
const FRAME = { width: 620, height: 518 }

export default async function Image() {
  const skin = await picture(splashUrl(FAVORITE.champion, FAVORITE.skin))
  // The splash covers the frame, with the champion in its middle.
  const wide = (FRAME.height * 1280) / 720

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        <Dots />
        <div
          style={{
            position: "absolute",
            left: 1200 - 56 - FRAME.width,
            top: (630 - FRAME.height) / 2,
            ...FRAME,
            display: "flex",
            borderRadius: 26,
            overflow: "hidden",
            background: "#0b100d",
          }}
        >
          {skin && <img src={skin} width={wide} height={FRAME.height} style={{ position: "absolute", left: (FRAME.width - wide) / 2, top: 0 }} />}
          <div style={{ position: "absolute", left: 0, top: 0, ...FRAME, display: "flex", backgroundImage: "linear-gradient(0deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 30%)" }} />
          <div style={{ position: "absolute", right: 24, bottom: 18, display: "flex", fontFamily: "Manrope", fontSize: 21, color: "rgba(255,255,255,0.88)" }}>{`${FAVORITE.name}, my favorite skin`}</div>
        </div>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", width: 530 }}>
          <Brand color={DARK.ink} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={heading(92)}>About</div>
            <div style={{ fontFamily: "Manrope", fontSize: 32, lineHeight: 1.35, color: DARK.gray, marginTop: 18, width: 372 }}>I&apos;m Caleb. I play jungle on NA, where I climbed to Master.</div>
          </div>
          <Author />
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
