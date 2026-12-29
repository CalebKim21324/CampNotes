import css from "@/components/title/ward.module.css"

/** The middle of the gem, seen from where the ward stands. */
export const GEM = -88

// One wing, in three feathers, from the post outwards.
const WING = "M3 -60C14 -66 24 -66 33 -71.5C42 -77 47.5 -86 50 -98C55 -83 52.5 -71 43.5 -63L40 -67.5C38.5 -59 32 -53.5 24.5 -52L22 -56.5C18.5 -51.5 11 -49.5 3 -50.5Z"
const FEATHERS = "M40 -67.5C44.5 -72.5 47.6 -79 49.2 -86M22 -56.5C27 -59 31.5 -62.5 35 -67"

/** From light to dark, the way the light falls from the top left. The edges between them stay visible, so it looks cut. */
const FACETS: [string, string][] = [
  ["-10.5,-111 10.5,-111 7,-101 -7,-101", "#D9FBA0"],
  ["10.5,-111 21.5,-99.5 12,-93 7,-101", "#8ADB4E"],
  ["21.5,-99.5 23.5,-85 11,-82 12,-93", "#4FAE33"],
  ["23.5,-85 11,-67 5.5,-74.5 11,-82", "#227A25"],
  ["11,-67 -11,-67 -5.5,-74.5 5.5,-74.5", "#1B641F"],
  ["-11,-67 -23.5,-85 -11,-82 -5.5,-74.5", "#36972F"],
  ["-23.5,-85 -21.5,-99.5 -12,-93 -11,-82", "#74CF44"],
  ["-21.5,-99.5 -10.5,-111 -7,-101 -12,-93", "#BDF07C"],
  ["-7,-101 7,-101 12,-93 11,-82 5.5,-74.5 -5.5,-74.5 -11,-82 -12,-93", "#7FDC45"],
]

/**
 * The game's own ward: a green gem on a post, with two gold wings. As a letter, its post is as dark and as thick as the
 * others; on its own it's wood. It stands on (0, 0). It drops in, opens its wings and lights up, starting at `--at`.
 */
export default function Ward({ letter }: { letter?: boolean }) {
  return (
    <g className={css.drop}>
      <g className={css.squash}>
        <circle cy={GEM} r={40} className={css.glow} />
        <g className={css.left}>
          <g transform="scale(-1 1)">
            <path d={WING} fill="#E5A91E" />
            <path d={FEATHERS} className={css.feathers} />
          </g>
        </g>
        <g className={css.right}>
          <path d={WING} fill="#F0BC3A" />
          <path d={FEATHERS} className={css.feathers} />
        </g>
        <path d="M-12.5 0C-7.5 -4.5 -5.6 -13 -5.2 -24L-5 -54L-10.5 -68H10.5L5 -54L5.2 -24C5.6 -13 7.5 -4.5 12.5 0Z" className={letter ? css.letter : css.wood} />
        <g className={css.gem}>
          {FACETS.map(([points, fill]) => (
            <polygon key={points} points={points} fill={fill} stroke="#1F6E22" strokeWidth={0.7} strokeLinejoin="round" />
          ))}
          <path d="M-7 -98.5H0.5L-9.5 -84.5L-10.2 -92.6Z" fill="#fff" opacity={0.8} />
        </g>
      </g>
    </g>
  )
}
