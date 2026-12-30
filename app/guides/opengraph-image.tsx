import { readFileSync } from "node:fs"
import path from "node:path"

import { ImageResponse } from "next/og"

import { fullSplashUrl, getChampion } from "@/lib/champions"
import { guideSkin, mainGuides, STANDS } from "@/lib/guides"
import { Author, Brand, DARK, Dots, fonts, Gold, heading, picture, Shade } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Champion guides on Camp Notes"

// The Master loading-screen border, 440 x 748, that frames the mains on the homepage (components/guide-cards.tsx).
const frame = `data:image/png;base64,${readFileSync(path.join(process.cwd(), "public/frames/master.png")).toString("base64")}`
const CARD = { width: 250, height: 425, gap: 24, top: 256 }
/** The border's opening, where the art sits. */
const ART = { left: CARD.width * 0.0455, top: CARD.height * 0.0187, width: CARD.width * 0.909, height: CARD.height * 0.9706 }

/** The four mains in their skins and frames, as on the homepage, standing along the bottom of the card. */
export default async function Image() {
  const mains = await Promise.all(mainGuides.map(async ({ championId: id }) => ({ id, art: await picture(fullSplashUrl(id, guideSkin(id))) })))
  const wide = (ART.height * 1215) / 717
  const left = (1200 - mains.length * CARD.width - (mains.length - 1) * CARD.gap) / 2

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        <Dots />
        {mains.map(({ id, art }, i) => (
          <div key={id} style={{ position: "absolute", left: left + i * (CARD.width + CARD.gap), top: CARD.top, width: CARD.width, height: CARD.height, display: "flex" }}>
            <div style={{ position: "absolute", ...ART, display: "flex", overflow: "hidden", borderRadius: 8, background: "#0b100d" }}>
              {art && <img src={art} width={wide} height={ART.height} style={{ position: "absolute", top: 0, left: ((ART.width - wide) * parseFloat(STANDS[id] ?? "50%")) / 100 }} />}
            </div>
            <img src={frame} width={CARD.width} height={CARD.height} style={{ position: "absolute", left: 0, top: 0 }} />
          </div>
        ))}
        <Shade image="linear-gradient(180deg, rgba(9,12,10,0) 70%, rgba(9,12,10,0.85) 91%, #090C0A 100%)" />
        {mains.map(({ id }, i) => (
          <div key={id} style={{ position: "absolute", left: left + i * (CARD.width + CARD.gap), top: 560, width: CARD.width, display: "flex", justifyContent: "center", ...heading(32) }}>
            {getChampion(id).name}
          </div>
        ))}

        <div style={{ position: "absolute", left: 64, top: 40, width: 1072, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Brand color={DARK.ink} />
          <Author />
        </div>
        <div style={{ position: "absolute", left: 64, top: 130, display: "flex", gap: 20, ...heading(72) }}>
          <span>Champion</span>
          <Gold size={72}>guides</Gold>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
