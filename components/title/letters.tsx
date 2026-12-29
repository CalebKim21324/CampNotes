import data from "@/components/title/letters.json"
import { cn } from "@/lib/utils"

/*
 * "Camp Notes" exactly as the site's own font sets it, but as drawn letters, so each one can move by itself. letters.json is
 * cut from Manrope (SIL Open Font License 1.1) at the weight and spacing of the homepage's title, at 100 units to the font
 * size. The letters stand on y = 0.
 */

export interface Letter {
  c: string
  d: string
  /** Left, top, right and bottom. */
  box: number[]
  /** Where the letter starts, and how much room it takes until the next one. */
  x: number
  room: number
}

export const { width, letters } = data as { width: number; letters: Letter[] }

/** The middle of a letter. */
export const center = ({ box }: Letter) => [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2]

/** CSS variables for a letter's place in the sequence. */
export const vars = (v: Record<string, string | number>) => v as React.CSSProperties

/**
 * The drawing, sized by the font size around it like real text, with the letters where real ones would be. `right` is room for something after the last letter. What
 * moves past the edges still shows.
 */
export function Drawing({ right = 0, className, children, ...rest }: { right?: number; children: React.ReactNode } & React.ComponentProps<"svg">) {
  return (
    <svg
      {...rest}
      viewBox={`0 -89.4 ${width + right} 105`}
      aria-hidden
      className={cn("block overflow-visible", className)}
      style={{ width: `${(width + right) / 100}em`, height: "1.05em" }}
    >
      {children}
    </svg>
  )
}
