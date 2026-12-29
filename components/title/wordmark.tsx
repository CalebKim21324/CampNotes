import data from "@/components/title/glyphs.json"
import { cn } from "@/lib/utils"

/*
 * "Camp Notes" as drawn letters, so each one can move by itself. The shapes in glyphs.json are cut from Google Fonts
 * under the SIL Open Font License 1.1, at 100 units to the font size, already in place on their two lines.
 */

export interface Glyph {
  /** The letter, and which of the two lines it's on. */
  c: string
  line: number
  d: string
  /** Left, top, right and bottom. */
  box: number[]
}

export const glyphs = data as unknown as Record<"eye" | "claw" | "brush" | "field" | "vine" | "smite", { box: number[]; letters: Glyph[] }>

/** The middle of a letter. */
export const center = (g: Glyph) => [(g.box[0] + g.box[2]) / 2, (g.box[1] + g.box[3]) / 2]

/** The drawing's frame. What moves past its edges still shows. */
export function Frame({ box, className, children, ...rest }: { box: number[]; className?: string; children: React.ReactNode } & React.ComponentProps<"svg">) {
  return (
    <svg {...rest} viewBox={box.join(" ")} aria-hidden className={cn("block h-auto w-full overflow-visible", className)}>
      {children}
    </svg>
  )
}

/** CSS variables for a letter's place in the sequence. */
export const vars = (v: Record<string, string | number>) => v as React.CSSProperties
