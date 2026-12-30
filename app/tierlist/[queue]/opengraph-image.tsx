import { ImageResponse } from "next/og"

import { getChampion, splashUrl } from "@/lib/champions"
import { day } from "@/lib/format"
import { Brand, DARK, fonts, Gold, heading, picture, Shade } from "@/lib/og"
import { getSlice, updated } from "@/lib/pro"
import { soloq } from "@/lib/soloq"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "The S tier on the Camp Notes jungle tier list"

export const dynamicParams = false
export const generateStaticParams = () => [{ queue: "soloq" }, { queue: "pro" }]

function list(queue: string) {
  if (queue === "soloq" && soloq) {
    return { line: `S tier in ${soloq.region} solo queue, patch ${soloq.patch}`, updated: soloq.updated, live: true, top: soloq.champions.filter((c) => c.tier === "S") }
  }
  const worlds = getSlice("worlds")
  return { line: `S tier in pro play at ${worlds.label}, ${worlds.games} games`, updated, live: false, top: worlds.champions.filter((c) => c.tier === "S") }
}

const GAP = 14
const ROW = { left: 64, width: 1072, height: 150 }

/** The homepage's S tier: the first champion's art fills the card, and the whole tier stands in a row under it. */
export default async function Image({ params }: { params: Promise<{ queue: string }> }) {
  const { line, updated: at, live, top } = list((await params).queue)
  const shown = await Promise.all(top.slice(0, 6).map(async (c) => ({ ...c, art: await picture(splashUrl(c.id)) })))
  const tile = (ROW.width - (shown.length - 1) * GAP) / shown.length
  // Wide enough to cover any tile, with the champion's face, a fifth of the way down, inside it.
  const wide = Math.max(tile, 330)

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        {shown[0]?.art && <img src={shown[0].art} width={1040} height={585} style={{ position: "absolute", left: 270, top: 0 }} />}
        <Shade image="linear-gradient(90deg, #090C0A 0%, #090C0A 23%, rgba(9,12,10,0.82) 40%, rgba(9,12,10,0.2) 60%, rgba(9,12,10,0) 72%)" />
        <Shade image="linear-gradient(180deg, rgba(9,12,10,0.35) 0%, rgba(9,12,10,0) 20%, rgba(9,12,10,0) 48%, rgba(9,12,10,0.9) 86%, #090C0A 93%)" />

        <div style={{ position: "absolute", left: 64, top: 56, width: 1072, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Brand color={DARK.ink} />
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "Manrope", fontSize: 24, color: DARK.ink }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: live ? DARK.brush : "#C4C4C6" }} />
            {`Updated ${day(at)}`}
          </div>
        </div>

        <div style={{ position: "absolute", left: 64, top: 132, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", flexDirection: "column", ...heading(86) }}>
            <span>Jungle</span>
            <Gold size={86}>tier list</Gold>
          </div>
          <div style={{ fontFamily: "Manrope", fontSize: 28, color: "#C4C4C6", marginTop: 32 }}>{line}</div>
        </div>

        <div style={{ position: "absolute", left: ROW.left, top: 630 - 48 - ROW.height, width: ROW.width, display: "flex", gap: GAP }}>
          {shown.map((c) => (
            <div key={c.id} style={{ position: "relative", display: "flex", width: tile, height: ROW.height, borderRadius: 12, overflow: "hidden", background: "#0b100d" }}>
              {c.art && <img src={c.art} width={wide} height={(wide * 720) / 1280} style={{ position: "absolute", left: (tile - wide) / 2, top: 0 }} />}
              <div style={{ position: "absolute", left: 0, top: 0, width: tile, height: ROW.height, display: "flex", backgroundImage: "linear-gradient(0deg, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 34%, rgba(0,0,0,0) 62%)" }} />
              <div style={{ position: "absolute", left: 14, bottom: 11, display: "flex", flexDirection: "column", fontFamily: "Manrope" }}>
                <span style={{ fontSize: 24, fontWeight: 600, whiteSpace: "nowrap" }}>{getChampion(c.id).name}</span>
                <span style={{ fontSize: 20, color: "rgba(255,255,255,0.8)" }}>{`${c.winRate.toFixed(1)}% WR`}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
