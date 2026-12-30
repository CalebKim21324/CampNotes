import { ImageResponse } from "next/og"

import { archetypeOf } from "@/lib/archetypes"
import { championBySlug, championSlug, fullSplashUrl, splashUrl } from "@/lib/champions"
import { guides, guideSkin } from "@/lib/guides"
import { Author, Badge, Brand, DARK, fonts, heading, picture, Shade } from "@/lib/og"
import { masteryOf } from "@/lib/owner"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "A champion jungle guide on Camp Notes"

export const dynamicParams = false
export const generateStaticParams = () => guides.map((g) => ({ slug: championSlug(g.championId) }))

/** Riot's centered art has the champion in its middle, except this one, which cuts Wukong's head off: he gets the whole splash. */
const WHOLE = new Set(["MonkeyKing"])

/** A guide's card: the champion's art, class and name, and Caleb's mastery. The plan and the build would cover the art. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const c = championBySlug((await params).slug)!
  const whole = WHOLE.has(c.id)
  const art = await picture((whole ? fullSplashUrl : splashUrl)(c.id, guideSkin(c.id)))
  const mastery = masteryOf(c.id)

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        {art && <img src={art} width={whole ? 1215 : 1130} height={whole ? 717 : 636} style={{ position: "absolute", left: whole ? 0 : 200, top: 0 }} />}
        <Shade image="linear-gradient(90deg, #090C0A 0%, #090C0A 17%, rgba(9,12,10,0.82) 36%, rgba(9,12,10,0.25) 56%, rgba(9,12,10,0) 70%)" />
        <Shade image="linear-gradient(180deg, rgba(9,12,10,0) 0%, rgba(9,12,10,0) 56%, rgba(9,12,10,0.78) 86%, rgba(9,12,10,0.9) 100%)" />

        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", width: "100%" }}>
          <Brand color={DARK.ink} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <Badge archetype={archetypeOf(c.id)} height={40} cut={DARK.paper} />
            <div style={{ ...heading(124), marginTop: 12 }}>{c.name}</div>
            <div style={{ display: "flex", fontFamily: "Manrope", fontSize: 36, color: "#C4C4C6", marginTop: 10 }}>
              <span>Jungle guide</span>
              {mastery && <span>{`, ${mastery} mastery`}</span>}
            </div>
          </div>
        </div>
        {/* At the foot of the art, clear of the champion's face. */}
        <div style={{ position: "absolute", left: 800, top: 512, width: 336, display: "flex", justifyContent: "flex-end" }}>
          <Author gray="#D0D0D2" />
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
