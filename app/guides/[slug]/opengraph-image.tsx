import { ImageResponse } from "next/og"

import { archetypeOf } from "@/lib/archetypes"
import { championBySlug, championSlug, itemUrl, splashUrl } from "@/lib/champions"
import { getGuide, glance, guides, guideSkin } from "@/lib/guides"
import { Author, Badge, Brand, DARK, firstSentence, fonts, Marked } from "@/lib/og"
import { getSoloq } from "@/lib/soloq"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "A champion jungle guide on Camp Notes"

export const dynamicParams = false
export const generateStaticParams = () => guides.map((g) => ({ slug: championSlug(g.championId) }))

/** A guide's card: the splash, the champion, the guide's hook, its tier and its core build. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const c = championBySlug((await params).slug)!
  const { hook, core } = glance(getGuide(c.id)!)
  const tier = getSoloq(c.id)?.tier
  // A missing splash leaves the card plain instead of failing the build.
  const art = await fetch(splashUrl(c.id, guideSkin(c.id)))
  const splash = art.ok ? await art.arrayBuffer() : null

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        {splash && (
          // @ts-expect-error next/og takes an ArrayBuffer as an image source
          <img src={splash} width={1100} height={649} style={{ position: "absolute", right: -80, top: -10, objectFit: "cover" }} />
        )}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1200,
            height: 630,
            display: "flex",
            backgroundImage: `linear-gradient(90deg, ${DARK.paper} 0%, ${DARK.paper} 16%, rgba(9,12,10,0.9) 38%, rgba(9,12,10,0.4) 60%, rgba(9,12,10,0) 80%)`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1200,
            height: 630,
            display: "flex",
            backgroundImage: "linear-gradient(180deg, rgba(9,12,10,0.9) 0%, rgba(9,12,10,0.72) 17%, rgba(9,12,10,0) 42%, rgba(9,12,10,0) 70%, rgba(9,12,10,0.6) 100%)",
          }}
        />

        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Brand color={DARK.ink} mark={DARK.brush} />
            <Author size={0.9} />
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <Badge archetype={archetypeOf(c.id)} height={34} cut={DARK.paper} />
            <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 14 }}>
              <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 104, lineHeight: 1, letterSpacing: "-0.035em" }}>{c.name}</div>
              <div style={{ fontFamily: "Manrope", fontSize: 34, color: DARK.gray }}>Jungle guide</div>
            </div>
            {hook && (
              <div style={{ display: "flex", marginTop: 22 }}>
                <Marked text={firstSentence(hook)} size={31} color={DARK.gray} strong={DARK.ink} width={640} />
              </div>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: 28, marginTop: 32 }}>
              {tier && (
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 66,
                      height: 66,
                      borderRadius: 10,
                      background: tier === "S" ? DARK.brush : DARK.ink,
                      color: DARK.paper,
                      fontFamily: "Manrope",
                      fontWeight: 600,
                      fontSize: 42,
                      paddingBottom: 4,
                    }}
                  >
                    {tier}
                  </div>
                  <div style={{ fontFamily: "Manrope", fontSize: 28, color: DARK.gray }}>tier</div>
                </div>
              )}
              {tier && core.length > 0 && <div style={{ width: 2, height: 50, background: "rgba(245,245,245,0.18)" }} />}
              {core.length > 0 && (
                <div style={{ display: "flex", gap: 10 }}>
                  {core.slice(0, 3).map((id) => (
                    <img key={id} src={itemUrl(id)} width={66} height={66} style={{ borderRadius: 10, border: "2px solid rgba(245,245,245,0.16)" }} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
