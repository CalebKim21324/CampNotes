import type { Archetype, Kind } from "@/lib/archetypes"
import { KINDS } from "@/lib/archetypes"
import { cn } from "@/lib/utils"

/*
 * Class badges in flat color, one per League stat: health green for tanks, AD orange and AP blue for bruisers,
 * lethality red and AP purple for assassins, mana teal for mages, attack speed gold for marksmen. No gradients and
 * no shadows. Each class carries its weapon: a shield, a battle axe, a dagger, a staff, a bow. The words are small,
 * so each color is dark enough for them to read (4.5:1).
 *
 * ClassTag is the design Caleb chose: a solid label with the weapon breaking out of its corner.
 * ClassTagOverprint was his other favorite, kept to come back to: a big weapon with the word printed over it.
 */

const COLORS: Record<string, { color: string; ink: string }> = {
  tank: { color: "#2F7F27", ink: "#fff" },
  "bruiser ad": { color: "#B85A14", ink: "#fff" },
  "bruiser ap": { color: "#3C70D9", ink: "#fff" },
  "assassin ad": { color: "#D2363E", ink: "#fff" },
  "assassin ap": { color: "#8B55DA", ink: "#fff" },
  mage: { color: "#0F7C8A", ink: "#fff" },
  marksman: { color: "#E9B02C", ink: "#2E1F00" },
}

/** The page's background. The weapon's outline is cut in it, so it reads as a gap between weapon and label. */
const PAPER = "rgb(var(--paper))"

const colorsOf = (a: Archetype) => COLORS[a.damage ? `${a.kind} ${a.damage}` : a.kind]
const labelOf = (a: Archetype) => KINDS.find((k) => k.kind === a.kind)!.label
const ariaLabel = (a: Archetype) => (a.damage ? `${a.damage.toUpperCase()} ${labelOf(a).toLowerCase()}` : labelOf(a))

/**
 * The weapons in a 24-unit box: a heater shield, a double-bladed battle axe, a dagger, a staff holding an orb, and
 * a bow with its arrow. `extra` widens every edge, for the cut drawn underneath. `detail` is the color of the one
 * line knocked out of some of them: the shield's chevron, the axe's edges, the dagger's fuller.
 */
function shapes(kind: Kind, fill: string, detail: string | null, extra = 0) {
  const solid = { fill, stroke: extra ? fill : "none", strokeWidth: extra, strokeLinejoin: "round" as const }
  const line = (width: number) => ({
    fill: "none",
    stroke: fill,
    strokeWidth: width + extra,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  })
  const tilt = (deg: number, scale: number) => `translate(12 12) rotate(${deg}) scale(${scale}) translate(-12 -12)`
  switch (kind) {
    case "tank":
      return (
        <g>
          <path {...solid} d="M12 1.6 21 4.6V11c0 6.1-3.9 10.4-9 12.6C6.9 21.4 3 17.1 3 11V4.6Z" />
          {detail && <path d="M6.4 9.6 12 13.4l5.6-3.8" fill="none" stroke={detail} strokeWidth="1.8" strokeLinejoin="round" />}
        </g>
      )
    case "bruiser":
      return (
        <g transform={tilt(35, 0.92)}>
          <path {...solid} d="M10.8 1.8h2.4v20.6a1.2 1.2 0 0 1-2.4 0Z" />
          <path {...solid} d="M13.2 5.4 18.8 2c2.6 3.6 2.6 9 0 12.6l-5.6-3.4Z" />
          <path {...solid} d="M10.8 5.4 5.2 2c-2.6 3.6-2.6 9 0 12.6l5.6-3.4Z" />
          {detail && (
            <path
              d="M17.9 3.9c1.5 2.8 1.5 6 0 8.8M6.1 3.9c-1.5 2.8-1.5 6 0 8.8"
              fill="none"
              stroke={detail}
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          )}
        </g>
      )
    case "assassin":
      return (
        <g transform={tilt(45, 0.95)}>
          <path {...solid} d="M12 .8 14.4 4.4V14.2H9.6V4.4Z" />
          <path {...solid} d="M6.6 14.2h10.8v2.1H6.6Z" />
          <path {...solid} d="M10.9 16.3h2.2v4.6h-2.2Z" />
          <path {...solid} d="M12 20.4l2 1.7-2 1.7-2-1.7Z" />
          {detail && <path d="M12 4.8V12.6" stroke={detail} strokeWidth="0.9" strokeLinecap="round" />}
        </g>
      )
    case "mage":
      return (
        <g transform={tilt(30, 0.95)}>
          <path {...line(2.2)} d="M12 11V22.6" />
          <path {...line(1.7)} d="M6.8 3.2c0 4.8 2.2 7.8 5.2 7.8s5.2-3 5.2-7.8" />
          <circle {...solid} cx="12" cy="4.6" r="3.4" />
        </g>
      )
    case "marksman":
      return (
        <g>
          <path {...line(2)} d="M3 9Q19 5 15 21" />
          <path {...line(0.8)} d="M3 9 15 21" />
          <path {...line(1.6)} d="M4.6 19.4 18.6 5.4" />
          <path {...solid} d="M21.6 2.4 14.9 4.5 19.5 9.1Z" />
          <path {...line(1.3)} d="M4.6 19.4 1.8 19M4.6 19.4l.4 2.8M6.6 17.4 3.8 17M6.6 17.4l.4 2.8" />
        </g>
      )
  }
}

function Weapon({ kind, color, className, style }: { kind: Kind; color: string; className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="-1.5 -1.5 27 27" className={cn("shrink-0", className)} style={style} aria-hidden="true">
      {shapes(kind, PAPER, null, 3)}
      {shapes(kind, color, PAPER)}
    </svg>
  )
}

/**
 * One class badge with its label `height` pixels tall; the weapon breaks out above and to the right. Everything is
 * sized in em from that height. `onArt` adds a paper-colored edge for badges laid over champion portraits. On dark
 * art, put the badge inside a `dark` element so the cut around the weapon is dark too.
 */
export default function ClassTag({
  archetype,
  height = 19,
  onArt,
  withDamage,
  className,
}: {
  archetype: Archetype
  height?: number
  onArt?: boolean
  /** Print AD or AP before the class, as the key on the tier list does. */
  withDamage?: boolean
  className?: string
}) {
  const { color, ink } = colorsOf(archetype)
  return (
    <span
      role="img"
      aria-label={ariaLabel(archetype)}
      className={cn("relative inline-flex shrink-0 align-middle", className)}
      style={{ fontSize: (height * 13) / 19, paddingRight: "0.69em" }}
    >
      <span
        className="inline-flex items-center rounded-[0.23em] font-tough uppercase leading-none tracking-[0.05em]"
        style={{
          height: "1.46em",
          paddingLeft: "0.46em",
          paddingRight: "1.23em",
          background: color,
          color: ink,
          boxShadow: onArt ? `0 0 0 2px ${PAPER}` : undefined,
        }}
      >
        <span style={{ paddingTop: "0.08em" }}>{withDamage && archetype.damage ? `${archetype.damage} ${labelOf(archetype)}` : labelOf(archetype)}</span>
      </span>
      <Weapon kind={archetype.kind} color={color} className="absolute right-0" style={{ top: "-0.54em", width: "1.77em", height: "1.77em" }} />
    </span>
  )
}

/** Just the class's weapon in its color, `size` pixels wide, where there's no room for the word. */
export function ClassMark({ archetype, size, className }: { archetype: Archetype; size: number; className?: string }) {
  return (
    <span role="img" aria-label={ariaLabel(archetype)} className={cn("block", className)} style={{ width: size, height: size }}>
      <Weapon kind={archetype.kind} color={colorsOf(archetype).color} className="block h-full w-full" />
    </span>
  )
}

/** Caleb's other favorite, not used yet: a big weapon with the word printed over it, its weapon `height` pixels tall. */
export function ClassTagOverprint({ archetype, height = 27, className }: { archetype: Archetype; height?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={ariaLabel(archetype)}
      className={cn("inline-flex shrink-0 items-center align-middle", className)}
      style={{ fontSize: (height * 15) / 27 }}
    >
      <Weapon kind={archetype.kind} color={colorsOf(archetype).color} style={{ width: "1.8em", height: "1.8em" }} />
      <span
        className="font-tough uppercase leading-none tracking-[0.05em] text-gray-900"
        style={{ marginLeft: "-0.8em", paddingTop: "0.13em", paintOrder: "stroke fill", WebkitTextStroke: `0.23em ${PAPER}` }}
      >
        {labelOf(archetype)}
      </span>
    </span>
  )
}

// For the share cards (lib/og.tsx), which redraw the Breakout badge outside the page's CSS.
export { colorsOf as classColors, labelOf as classLabel, shapes as weaponShapes }
