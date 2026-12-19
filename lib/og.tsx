import { readFileSync } from "node:fs"
import path from "node:path"

import { classColors, classLabel, weaponShapes } from "@/components/class-tag"
import { rankName } from "@/components/rank-emblem"
import type { Archetype } from "@/lib/archetypes"
import { owner } from "@/lib/owner"
import { BANKS, BASES, CAMPS, LANES, NEXUS, PITS, RIVER, SCUTTLES, TRAILS } from "@/lib/rift-lines"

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

/** The Summoner's Rift map from the homepage, 640 square (public/rift.webp as a JPEG: next/og can't read WebP). */
export const riftMap = asset("rift.jpg").src

/** Caleb's rank emblem, his Riot ID and rank, as on the site's author line. Nothing while he is unranked. */
export function Author({ size = 1 }: { size?: number }) {
  if (!owner.rank) return <div style={{ display: "flex" }} />
  const emblem = asset(`ranks/${owner.rank.tier.toLowerCase()}.png`)
  const tall = 58 * size
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * size }}>
      <img src={emblem.src} height={tall} width={(tall * emblem.width) / emblem.height} />
      <div style={{ display: "flex", flexDirection: "column", fontFamily: "Manrope" }}>
        <div style={{ fontSize: 26 * size, fontWeight: 600, color: DARK.ink, lineHeight: 1.15 }}>{owner.riotId}</div>
        <div style={{ fontSize: 21 * size, color: DARK.gray, marginTop: 4 * size }}>{`${rankName(owner.rank.tier)} jungler, ${owner.region}`}</div>
      </div>
    </div>
  )
}

// Fireflies across the card, as [x, y, radius, opacity]: fixed, so every build draws the same ones.
const FLIES: [number, number, number, number][] = [
  [612, 96, 13, 0.9], [702, 548, 10, 0.55], [1122, 74, 11, 0.7], [918, 590, 14, 0.8], [1160, 392, 9, 0.5],
  [540, 330, 8, 0.4], [818, 40, 9, 0.45], [1040, 250, 12, 0.6], [470, 590, 10, 0.5], [760, 300, 8, 0.35],
]

/** Glowing fireflies, like the ones drifting behind the site. */
export function Fireflies({ only }: { only?: number[] }) {
  const flies = only ? FLIES.filter((_, i) => only.includes(i)) : FLIES
  return (
    <svg width={1200} height={630} viewBox="0 0 1200 630" style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <radialGradient id="fly">
          <stop offset="0" stopColor="#f1ffd8" />
          <stop offset="0.22" stopColor="#e4f5c4" />
          <stop offset="0.45" stopColor={DARK.brush} stopOpacity="0.45" />
          <stop offset="1" stopColor={DARK.brush} stopOpacity="0" />
        </radialGradient>
      </defs>
      {flies.map(([x, y, r, o], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="url(#fly)" opacity={o} />
      ))}
    </svg>
  )
}

/**
 * A `size` square at (`left`, `top`): Summoner's Rift in thin lines (lib/rift-lines.ts), both clears dashed along
 * their paths, with one camp on each lit. It was the site's page background until Dec 19, 2026.
 */
export function Scene({ left, top, size, opacity = 1 }: { left: number; top: number; size: number; opacity?: number }) {
  const w = 2.4 * (1024 / size)
  const line = { fill: "none", stroke: DARK.brush, strokeWidth: w, strokeLinecap: "round", strokeLinejoin: "round" } as const
  const lit = [CAMPS[0][2], CAMPS[1][4]]
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" style={{ position: "absolute", left, top, opacity }}>
      <g opacity={0.45}>
        {LANES.map((d) => (
          <path key={d} d={d} {...line} />
        ))}
      </g>
      <g opacity={0.38}>
        {RIVER.flatMap((d) => BANKS.map((bank) => <path key={d + bank} d={d} transform={bank} {...line} />))}
        {PITS.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={34} {...line} />
        ))}
      </g>
      <g opacity={0.3}>
        {BASES.map((d) => (
          <path key={d} d={d} {...line} />
        ))}
        {NEXUS.map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={30} {...line} />
        ))}
      </g>
      <g opacity={0.6}>
        {TRAILS.map((d) => (
          <path key={d} d={d} {...line} strokeDasharray={`${w * 1.6} ${w * 4.5}`} />
        ))}
      </g>
      {CAMPS.flat().map(([x, y]) => (
        <rect key={`${x},${y}`} x={x - 14} y={y - 14} width={28} height={28} rx={5} {...line} strokeOpacity={0.7} />
      ))}
      {SCUTTLES.map(([x, y]) => (
        <rect key={`${x},${y}`} x={x - 11} y={y - 11} width={22} height={22} rx={4} transform={`rotate(45 ${x} ${y})`} {...line} strokeOpacity={0.6} />
      ))}
      {lit.map(([x, y]) => (
        <rect key={`${x},${y}`} x={x - 18} y={y - 18} width={36} height={36} rx={6} fill={DARK.brush} />
      ))}
    </svg>
  )
}

/**
 * Text with its **marked** words in `strong` and the rest in `color`, as on the site's highlighted text. Laid out
 * word by word, since next/og has no inline text to mix colors in one line.
 */
export function Marked({ text, size, color, strong, width }: { text: string; size: number; color: string; strong: string; width: number }) {
  // Each word is a list of pieces, so a mark ending mid-word keeps the rest beside it: "**level 6**," stays "6,".
  const words: { piece: string; on: boolean }[][] = []
  let spaced = true
  text.split("**").forEach((part, i) => {
    // Glued to the last word only when no space sits between them, on either side of the mark.
    let glued = !spaced && !/^\s/.test(part)
    if (part) spaced = /\s$/.test(part)
    for (const token of part.split(/(\s+)/)) {
      if (!token) continue
      if (/^\s+$/.test(token)) glued = false
      else if (glued) words[words.length - 1].push({ piece: token, on: i % 2 === 1 })
      else words.push([{ piece: token, on: i % 2 === 1 }])
      glued = false
    }
  })
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width, columnGap: size * 0.26, rowGap: size * 0.2, fontFamily: "Manrope", fontSize: size, lineHeight: 1.2 }}>
      {words.map((pieces, i) => (
        <div key={i} style={{ display: "flex" }}>
          {pieces.map(({ piece, on }, j) => (
            <span key={j} style={{ color: on ? strong : color, fontWeight: on ? 600 : 500 }}>
              {piece}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/**
 * A page's card: the brand, the page's title and line, and Caleb's author line, on the left; `aside` draws the
 * right side.
 */
export function PageCard({ title, line, aside }: { title: string; line: string; aside?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: DARK.paper, color: DARK.ink }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, display: "flex" }}>{aside}</div>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 72px", width: 700 }}>
        <Brand color={DARK.ink} mark={DARK.brush} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontFamily: "Manrope", fontWeight: 600, fontSize: 92, lineHeight: 1.02, letterSpacing: "-0.035em" }}>{title}</div>
          <div style={{ fontFamily: "Manrope", fontSize: 32, lineHeight: 1.35, color: DARK.gray, marginTop: 24, maxWidth: 560 }}>{line}</div>
        </div>
        <Author />
      </div>
    </div>
  )
}

/** The first sentence of `text`, keeping its ** marks: a guide's hook, short enough for a share card. */
export const firstSentence = (text: string) => text.match(/^.*?\.(\*\*)?(?=\s|$)/)?.[0] ?? text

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
