import { ImageResponse } from "next/og"

import { archetypeOf } from "@/lib/archetypes"
import { championBySlug, splashUrl } from "@/lib/champions"
import { Badge, Brand, DARK, fonts } from "@/lib/og"
import { getSlice } from "@/lib/pro"
import { roster } from "@/lib/roster"
import { getSoloq, soloq } from "@/lib/soloq"
import { steadyFetch } from "@/lib/retry"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Champion jungle stats on Camp Notes"

export const dynamicParams = false
export const generateStaticParams = () => roster.map(({ slug }) => ({ slug }))

/** Tier, win rate and where they come from: solo queue first, pro play when the champion isn't ranked there. */
function standing(id: string) {
  const solo = getSoloq(id)
  if (solo && soloq) return { tier: solo.tier, winRate: solo.winRate, where: `${soloq.region} solo queue, patch ${soloq.patch}` }
  const pro = getSlice("all")
  const c = pro.champions.find((s) => s.id === id)
  return c && { tier: c.tier, winRate: c.winRate, where: `pro play, ${pro.label.toLowerCase()}` }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const c = championBySlug((await params).slug)!
  const s = standing(c.id)
  // A missing splash leaves the card plain instead of failing the build.
  const art = await steadyFetch(splashUrl(c.id)).catch(() => null)
  const splash = art?.ok ? await art.arrayBuffer() : null

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        {splash && (
          // @ts-expect-error next/og takes an ArrayBuffer as an image source
          <img src={splash} width={1100} height={649} style={{ position: "absolute", right: -60, top: -10, objectFit: "cover" }} />
        )}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1200,
            height: 630,
            display: "flex",
            backgroundImage: `linear-gradient(90deg, ${DARK.paper} 0%, ${DARK.paper} 12%, rgba(9,12,10,0.86) 34%, rgba(9,12,10,0.35) 56%, rgba(9,12,10,0) 78%)`,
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
            backgroundImage: "linear-gradient(0deg, rgba(9,12,10,0.45) 0%, rgba(9,12,10,0) 30%)",
          }}
        />

        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, width: "100%" }}>
          <Brand color={DARK.ink} />

          <div style={{ display: "flex", flexDirection: "column" }}>
            <Badge archetype={archetypeOf(c.id)} height={34} cut={DARK.paper} />
            <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 116, lineHeight: 1, letterSpacing: "-0.035em", marginTop: 18 }}>{c.name}</div>
            {s && (
              <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 30 }}>
                {s.tier && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 88,
                      height: 88,
                      borderRadius: 12,
                      background: s.tier === "S" ? DARK.brush : DARK.ink,
                      color: DARK.paper,
                      fontFamily: "Manrope", fontWeight: 600,
                      fontSize: 62,
                      paddingBottom: 6,
                    }}
                  >
                    {s.tier}
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", fontFamily: "Manrope" }}>
                  <div style={{ fontSize: 44, lineHeight: 1.1 }}>{`${s.winRate.toFixed(1)}% WR`}</div>
                  <div style={{ fontSize: 26, color: DARK.gray, marginTop: 8 }}>{s.tier ? `${s.tier} tier in ${s.where}` : s.where.replace(/^./, (l) => l.toUpperCase())}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
