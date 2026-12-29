/**
 * Logo ideas drawn for Camp Notes, on a 100 x 100 grid. The body takes the text color and the gem its own green, with a
 * lighter half so it reads as the cut gem of the homepage's ward.
 */
const MARKS = {
  camp: {
    body: "M50 47 95 95H68L50 74 32 95H5Z",
    gem: [50, 0, 18, 20],
  },
  brush: {
    body: "M44.500 53h11c0 16-2 30-5.500 44-3.500-14-5.500-28-5.500-44ZM41 94C39 68 29 47 5 35c4 26 13 46 36 59ZM59 94c2-26 12-47 36-59-4 26-13 46-36 59Z",
    gem: [50, 2, 17, 22],
  },
  vision: {
    body: "M83.200 26.700A7 7 0 0 0 83.200 16.800 47 47 0 1 0 83.200 83.200 7 7 0 0 0 73.300 73.300 33 33 0 1 1 73.300 26.700 7 7 0 0 0 83.200 26.700Z",
    gem: [54, 27, 18, 23],
  },
} as const

export type MarkId = keyof typeof MARKS

export function Mark({ id, className, light = "#8be886", dark = "#4fb34c" }: { id: MarkId; className?: string; light?: string; dark?: string }) {
  const { body, gem } = MARKS[id]
  const [x, y, w, h] = gem
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className}>
      <path d={body} fill="currentColor" stroke="currentColor" strokeWidth={id === "camp" ? 5 : 0} strokeLinejoin="round" />
      <path d={`M${x} ${y} ${x + w} ${y + h} ${x} ${y + 2 * h} ${x - w} ${y + h}Z`} fill={dark} />
      <path d={`M${x} ${y} ${x} ${y + 2 * h} ${x - w} ${y + h}Z`} fill={light} />
    </svg>
  )
}
