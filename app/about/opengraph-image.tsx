import { readFileSync } from "node:fs"
import path from "node:path"

import { ImageResponse } from "next/og"

import { loadingUrl } from "@/lib/champions"
import { DARK, Fireflies, fonts, PageCard } from "@/lib/og"
import { FAVORITE } from "@/lib/owner"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "About Caleb, the Master jungler behind Camp Notes"

// The Master loading-screen border (public/frames/master.png, 440 x 748) that frames the skin, as on the page.
const frame = `data:image/png;base64,${readFileSync(path.join(process.cwd(), "public/frames/master.png")).toString("base64")}`
const CARD = { width: 282, height: 479 }

export default async function Image() {
  const art = await fetch(loadingUrl(FAVORITE.champion, FAVORITE.skin))
  const skin = art.ok ? `data:image/jpeg;base64,${Buffer.from(await art.arrayBuffer()).toString("base64")}` : null

  const aside = (
    <>
      <Fireflies only={[0, 2, 3, 4, 6, 7]} />
      {/* Placed from the left: next/og misplaces `right` inside a fragment. */}
      <div style={{ position: "absolute", left: 1200 - 128 - CARD.width, top: 44, width: CARD.width, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ position: "relative", display: "flex", width: CARD.width, height: CARD.height }}>
          {skin && (
            // The art sits inside the frame's opening, as on the About page.
            <img
              src={skin}
              width={CARD.width * 0.909}
              height={CARD.height * 0.9706}
              style={{ position: "absolute", left: CARD.width * 0.0455, top: CARD.height * 0.0187, objectFit: "cover", borderRadius: 8 }}
            />
          )}
          <img src={frame} width={CARD.width} height={CARD.height} style={{ position: "absolute", left: 0, top: 0 }} />
        </div>
        <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 22, color: DARK.ink, marginTop: 14 }}>{FAVORITE.name}</div>
        <div style={{ fontFamily: "Manrope", fontSize: 18, color: DARK.gray, marginTop: 4 }}>Favorite skin</div>
      </div>
    </>
  )

  return new ImageResponse(<PageCard title="About me" line="I'm Caleb. I play jungle on NA, where I climbed to Master." aside={aside} />, {
    ...size,
    fonts,
  })
}
