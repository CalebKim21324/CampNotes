import { readFileSync } from "node:fs"
import path from "node:path"

import { classColors, classLabel, weaponShapes } from "@/components/class-tag"
import { rankName } from "@/components/rank-emblem"
import { drawWard, GEM } from "@/components/title/ward"
import letters from "@/components/title/letters.json"
import type { Archetype } from "@/lib/archetypes"
import { owner, peak } from "@/lib/owner"
import { steadyFetch } from "@/lib/retry"

/*
 * Shared parts of the share cards (opengraph-image.tsx files): fonts, colors, the logo and the class badge.
 * The cards are drawn by next/og, which knows flexbox and inline styles but not Tailwind or CSS variables,
 * so the site's tokens are repeated here as plain values.
 */

/** The site's dark tokens from globals.css: every card is dark, as most people see links in Discord's dark theme. */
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

/** An image from assets/og as a data URL, with its size read from the PNG header (next/og needs both). */
function asset(file: string) {
  // Scoped to assets/og, so the build traces that folder alone, not the whole project.
  const data = readFileSync(path.join(process.cwd(), "assets", "og", file))
  const png = file.endsWith(".png")
  return {
    src: `data:image/${png ? "png" : "jpeg"};base64,${data.toString("base64")}`,
    width: png ? data.readUInt32BE(16) : 0,
    height: png ? data.readUInt32BE(20) : 0,
  }
}

/** The homepage's Baron, cut out of public/monsters/hero-2x.webp at the size the card shows it (next/og can't read WebP). */
export const baron = asset("baron.png")
/** The Elder Dragon from public/monsters/elder-near-2x.webp, cut to the right 820 pixels of a card. */
export const elder = { ...asset("elder.jpg"), width: 820, height: 630 }

/** A picture from Riot's servers as a data URL. Null when it's missing: the card goes without it, and the build goes on. */
export async function picture(url: string) {
  const res = await steadyFetch(url).catch(() => null)
  return res?.ok ? `data:${res.headers.get("content-type") ?? "image/jpeg"};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}` : null
}

/** A layer over the whole card, for shading the art under the text. */
export const Shade = ({ image }: { image: string }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex", backgroundImage: image }} />
)

/** What a card is about, with the gold line of the site's headings under it (components/gold.tsx). */
export function Gold({ children, size }: { children: string; size: number }) {
  return (
    <div style={{ display: "flex", position: "relative", alignSelf: "flex-start" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: size * 1.2, height: size * 0.13, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ position: "absolute", left: 2, right: 2, top: size * 0.045, height: size * 0.04, background: "#f2b632" }} />
        <div style={{ width: size * 0.13, height: size * 0.13, borderRadius: size, background: "#f2b632" }} />
        <div style={{ width: size * 0.13, height: size * 0.13, borderRadius: size, background: "#f2b632" }} />
      </div>
      <div>{children}</div>
    </div>
  )
}

/** The look of every card's title. */
export const heading = (size: number) => ({ fontFamily: "Manrope", fontWeight: 600, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.035em" }) as const

/** How far the title's ring has come, in hundredths of the font size. */
const RING = 118

/**
 * The homepage's title (components/title/title.tsx), standing still: the ward for the "t", its light on the letters around
 * it, and its ring on the way out. `size` is the font size.
 */
export function Title({ size }: { size: number }) {
  const t = letters.letters.find((l) => l.c === "t")!
  const ward = (t.box[0] + t.box[2]) / 2
  const name = letters.letters.filter((l) => l !== t).map((l) => l.d).join("")
  // Room around the letters for the ring, which next/og would cut off.
  const [left, top, width, height] = [-10, GEM - RING - 10, letters.width + 40, 2 * RING + 60]
  const k = size / 100
  return (
    <div style={{ display: "flex", position: "relative", width: letters.width * k, height: 100 * k }}>
      <svg
        viewBox={`${left} ${top} ${width} ${height}`}
        width={width * k}
        height={height * k}
        style={{ position: "absolute", left: left * k, top: (top + 74) * k }}
      >
        <defs>
          <radialGradient id="light" gradientUnits="userSpaceOnUse" cx={ward} cy={GEM} r={115}>
            <stop offset="0.25" stopColor="#ffe39a" />
            <stop offset="1" stopColor="#ffe39a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={ward} cy={GEM} r={RING} fill="none" stroke="#ffe39a" strokeWidth={1.5} strokeOpacity={0.36} />
        <path d={name} fill={DARK.ink} />
        <path d={name} fill="url(#light)" />
        <g transform={`translate(${ward} 0)`}>{drawWard("ward")}</g>
      </svg>
    </div>
  )
}

/** Caleb's Riot ID with the highest rank he's reached, as on the site's author line. `gray` is lighter over art. */
export function Author({ size = 1, gray = DARK.gray }: { size?: number; gray?: string }) {
  const emblem = asset(`ranks/${peak.tier.toLowerCase()}.png`)
  const tall = 58 * size
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * size }}>
      <img src={emblem.src} height={tall} width={(tall * emblem.width) / emblem.height} />
      <div style={{ display: "flex", flexDirection: "column", fontFamily: "Manrope" }}>
        <div style={{ fontSize: 26 * size, fontWeight: 600, color: DARK.ink, lineHeight: 1.15 }}>{owner.riotId}</div>
        {/* In two pieces: next/og leaves a wide gap after a comma that the font tucks under the letter before it. */}
        <div style={{ display: "flex", fontSize: 21 * size, color: gray, marginTop: 4 * size }}>
          <span>{`Peak ${rankName(peak.tier)} ${peak.lp} LP`}</span>
          <span>{`, ${owner.region}`}</span>
        </div>
      </div>
    </div>
  )
}

// The dot grid behind the site (globals.css, "Page background"), a touch larger: cards are mostly seen shrunk.
const DOT_GAP = 28
const DOT_CENTERS = Array.from({ length: Math.ceil(630 / DOT_GAP) }, (_, row) =>
  Array.from({ length: Math.ceil(1200 / DOT_GAP) }, (_, col) => [col * DOT_GAP + DOT_GAP / 2, row * DOT_GAP + DOT_GAP / 2]),
).flat()

/** The site's dot grid across the whole card. Put it first, so everything else sits on it. With `until`, it's gone by there: art starts. */
export function Dots({ until }: { until?: number }) {
  return (
    <svg width={1200} height={630} viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
      {DOT_CENTERS.map(([x, y]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={1.6} fill={DARK.ink} fillOpacity={until ? 0.14 * Math.max(0, Math.min(1, (until - x) / 160)) : 0.14} />
      ))}
    </svg>
  )
}

/** The Camp Notes mark (components/logo.tsx), its brush in `color`. */
export function LogoMark({ size, color }: { size: number; color: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size}>
      <path d="M44.5 53h11c0 16-2 30-5.5 44-3.5-14-5.5-28-5.5-44ZM41 94C39 68 29 47 5 35c4 26 13 46 36 59ZM59 94c2-26 12-47 36-59-4 26-13 46-36 59Z" fill={color} />
      <path d="M50 2 67 24 50 46 33 24Z" fill="#4fb34c" />
      <path d="M50 2v44L33 24Z" fill="#8be886" />
    </svg>
  )
}

/** Logo and wordmark, as in the navbar. */
export function Brand({ color, scale = 1 }: { color: string; scale?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 * scale }}>
      <LogoMark size={44 * scale} color={color} />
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
