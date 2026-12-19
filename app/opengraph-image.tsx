import { ImageResponse } from "next/og"

import routes from "@/data/rift-routes.json"
import { Author, Brand, DARK, Fireflies, fonts, riftMap } from "@/lib/og"

export const size = { width: 1200, height: 630 }
export const contentType = "image/png"
export const alt = "Camp Notes: jungle tier lists and champion guides"

type Point = [number, number]
const camps = routes.camps as unknown as Record<string, Point>
const legs = (routes.legs as unknown as Record<"blue", Point[][]>).blue

/** The map's side, and the full clear from the homepage map drawn on it: blue buff to krugs, then the bot crab. */
const MAP = 470
const ORDER = ["blue", "gromp", "wolves", "raptors", "red", "krugs"]
const TRAIL = "M" + legs.flatMap((leg, i) => (i ? leg.slice(1) : leg)).map((p) => p.join(" ")).join("L")

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
        <Fireflies only={[1, 2, 3, 4, 5, 8]} />

        <div
          style={{
            position: "absolute",
            right: 72,
            top: (630 - MAP) / 2,
            width: MAP,
            height: MAP,
            display: "flex",
            borderRadius: 24,
            border: `3px solid ${DARK.brush}`,
            boxShadow: "0 0 90px rgba(118,178,86,0.3)",
            overflow: "hidden",
          }}
        >
          <img src={riftMap} width={MAP} height={MAP} style={{ position: "absolute", left: -3, top: -3 }} />
          {/* A little darker, as the homepage map's fog leaves it. */}
          <div
            style={{
              position: "absolute",
              left: -3,
              top: -3,
              width: MAP,
              height: MAP,
              display: "flex",
              background: "rgba(4,12,6,0.3)",
            }}
          />
          <svg width={MAP} height={MAP} viewBox="0 0 1024 1024" style={{ position: "absolute", left: -3, top: -3 }}>
            <path d={TRAIL} fill="none" stroke="#040c06" strokeOpacity={0.45} strokeWidth={16} strokeLinejoin="round" strokeLinecap="round" />
            <path d={TRAIL} fill="none" stroke="#e4f5c4" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          {ORDER.map((camp, i) => {
            const [x, y] = camps[camp]
            return (
              <div
                key={camp}
                style={{
                  position: "absolute",
                  left: (x / 1024) * MAP - 18,
                  top: (y / 1024) * MAP - 18,
                  width: 30,
                  height: 30,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 6,
                  background: "rgba(4,12,6,0.8)",
                  border: "2px solid rgba(228,245,196,0.6)",
                  color: "#e4f5c4",
                  fontFamily: "Manrope",
                  fontWeight: 600,
                  fontSize: 17,
                }}
              >
                {String(i + 1)}
              </div>
            )
          })}
        </div>

        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 24px 60px 72px", width: 640 }}>
          <Brand color={DARK.ink} mark={DARK.brush} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 88, lineHeight: 1, letterSpacing: "-0.035em" }}>Camp Notes</div>
            <div style={{ fontFamily: "Manrope", fontSize: 32, lineHeight: 1.35, color: DARK.gray, marginTop: 24 }}>
              Jungle tier lists built on real games, and guides to the champions I play at Master.
            </div>
          </div>
          <Author />
        </div>
      </div>
    ),
    { ...size, fonts },
  )
}
