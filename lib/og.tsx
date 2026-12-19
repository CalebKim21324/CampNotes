import { readFileSync } from "node:fs"
import path from "node:path"

import { classColors, classLabel, weaponShapes } from "@/components/class-tag"
import type { Archetype } from "@/lib/archetypes"

/*
 * Shared parts of the share cards (opengraph-image.tsx files): fonts, colors, the logo and the class badge.
 * The cards are drawn by next/og, which knows flexbox and inline styles but not Tailwind or CSS variables,
 * so the site's tokens are repeated here as plain values.
 */

/** The site's light and dark tokens from globals.css. */
export const LIGHT = { paper: "#FDFEFC", ink: "#0A0A0A", gray: "#6B6B6B", brush: "#54923A", brushInk: "#346822" }
export const DARK = { paper: "#090C0A", ink: "#F5F5F5", gray: "#A1A1A4", brush: "#76B256", brushInk: "#97CC77" }

// Static TTFs from Google Fonts (next/og can't read WOFF2), all under the SIL Open Font License 1.1. Text without a
// weight gets Manrope Medium; headings ask for 600.
const fontsDir = path.join(process.cwd(), "assets/fonts")
const [semibold, medium, barlow] = ["Manrope-SemiBold.ttf", "Manrope-Medium.ttf", "BarlowCondensed-Bold.ttf"].map((f) =>
  readFileSync(path.join(fontsDir, f)),
)

export const fonts = [
  { name: "Manrope", data: semibold, weight: 600 as const, style: "normal" as const },
  { name: "Manrope", data: medium, weight: 500 as const, style: "normal" as const },
  { name: "Barlow Condensed", data: barlow, weight: 700 as const, style: "normal" as const },
]

const lines = readFileSync(path.join(process.cwd(), "public/rift-lines.svg"), "utf8")

/** The topographic lines from the site's background, in `color`. */
export const riftLines = (color: string) =>
  `data:image/svg+xml;base64,${Buffer.from(lines.replace("<svg ", `<svg fill="${color}" `)).toString("base64")}`

/** The Camp Notes mark (components/logo.tsx) in `color`. */
export function LogoMark({ size, color }: { size: number; color: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} fill={color}>
      <path d="M26 8C44 26 58 50 58 72c0 8-1 14-4 20L26 67c0-16-6-30-17-38 13 3 22 11 29 24 1-16-4-32-12-45Z" />
      <path d="M78 8C70 24 66 34 66 44c0 6-2 11-4 16-2-7-4-12-7-17 6-13 13-25 23-35Z" />
      <path d="M93 32C82 40 78 52 78 67L66 78c0-21 10-38 27-46Z" />
    </svg>
  )
}

/** Logo and wordmark, as in the navbar. */
export function Brand({ color, mark, scale = 1 }: { color: string; mark: string; scale?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 * scale }}>
      <LogoMark size={44 * scale} color={mark} />
      <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 32 * scale, color, letterSpacing: "-0.02em" }}>Camp Notes</div>
    </div>
  )
}

/**
 * The Breakout class badge (components/class-tag.tsx) with its label `height` pixels tall. `cut` is the color of
 * the gap around the weapon, which should match what the badge sits on.
 */
export function Badge({
  archetype,
  height,
  cut,
  ring,
}: {
  archetype: Archetype
  height: number
  cut: string
  /** Draws an edge in `cut` around the label too, for badges laid over portraits. */
  ring?: boolean
}) {
  const { color, ink } = classColors(archetype)
  const em = (height * 13) / 19
  const weapon = em * 1.77
  return (
    <div style={{ display: "flex", alignSelf: "flex-start", position: "relative", paddingRight: em * 0.69, paddingTop: em * 0.54 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          height: em * 1.46,
          paddingLeft: em * 0.46,
          paddingRight: em * 1.23,
          paddingTop: em * 0.08,
          borderRadius: em * 0.23,
          background: color,
          color: ink,
          fontFamily: "Barlow Condensed",
          fontSize: em,
          letterSpacing: "0.05em",
          textTransform: "uppercase",
          lineHeight: 1,
          ...(ring && { boxShadow: `0 0 0 3px ${cut}` }),
        }}
      >
        {classLabel(archetype)}
      </div>
      <svg viewBox="-1.5 -1.5 27 27" width={weapon} height={weapon} style={{ position: "absolute", right: 0, top: 0 }}>
        {weaponShapes(archetype.kind, cut, null, 3)}
        {weaponShapes(archetype.kind, color, cut)}
      </svg>
    </div>
  )
}
