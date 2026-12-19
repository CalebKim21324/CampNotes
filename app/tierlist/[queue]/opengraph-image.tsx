import { ImageResponse } from "next/og"

import { archetypeOf } from "@/lib/archetypes"
import { getChampion, portraitUrl } from "@/lib/champions"
import { day } from "@/lib/format"
import { Badge, Brand, DARK, Fireflies, fonts } from "@/lib/og"
import { getSlice, updated } from "@/lib/pro"
import { soloq } from "@/lib/soloq"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "The Camp Notes jungle tier list"

export const dynamicParams = false
export const generateStaticParams = () => [{ queue: "soloq" }, { queue: "pro" }]

/** The S tier panel's fill: the site's brush green at 10% over the dark paper. */
const PANEL = "#141D12"

function list(queue: string) {
  if (queue === "soloq" && soloq) {
    return {
      line: `${soloq.region} solo queue, ${soloq.rank}, patch ${soloq.patch}`,
      updated: soloq.updated,
      live: true,
      top: soloq.champions.filter((c) => c.tier === "S"),
    }
  }
  const worlds = getSlice("worlds")
  return { line: `Pro play at ${worlds.label}, ${worlds.games} games`, updated, live: false, top: worlds.champions.filter((c) => c.tier === "S") }
}

export default async function Image({ params }: { params: Promise<{ queue: string }> }) {
  const { line, updated: at, live, top } = list((await params).queue)
  const shown = top.slice(0, 6)

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        <Fireflies only={[2, 6, 7]} />
        <div style={{ position: "relative", display: "flex", flexDirection: "column", padding: "56px 64px", width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <Brand color={DARK.ink} mark={DARK.brush} />
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "Manrope", fontSize: 24, color: DARK.gray }}>
              <div style={{ width: 12, height: 12, borderRadius: 6, background: live ? DARK.brush : "#6B6B6B" }} />
              {`Updated ${day(at)}`}
            </div>
          </div>
          <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 92, lineHeight: 1, letterSpacing: "-0.035em", marginTop: 40 }}>Jungle tier list</div>
          <div style={{ fontFamily: "Manrope", fontSize: 30, color: DARK.gray, marginTop: 14 }}>{line}</div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: "auto",
              padding: "26px 36px 22px",
              borderRadius: 14,
              background: PANEL,
              border: `2px solid rgba(118,178,86,0.4)`,
            }}
          >
            <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 104, lineHeight: 1, color: DARK.brush, width: 112, paddingBottom: 10 }}>S</div>
            <div style={{ display: "flex", gap: 34 }}>
              {shown.map((c) => (
                <div key={c.id} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 124 }}>
                  <div style={{ display: "flex", position: "relative" }}>
                    <img src={portraitUrl(c.id)} width={112} height={112} style={{ borderRadius: 12 }} />
                    <div style={{ display: "flex", position: "absolute", right: -22, bottom: -10 }}>
                      <Badge archetype={archetypeOf(c.id)} height={21} cut={PANEL} ring />
                    </div>
                  </div>
                  <div style={{ fontFamily: "Manrope", fontSize: 22, marginTop: 16, whiteSpace: "nowrap" }}>{getChampion(c.id).name}</div>
                  <div style={{ fontFamily: "Manrope", fontSize: 18, color: DARK.gray, marginTop: 2 }}>{`${c.winRate.toFixed(1)}% WR`}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
