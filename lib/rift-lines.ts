import routes from "@/data/rift-routes.json"

/*
 * Summoner's Rift as a line drawing, on the same 1024 x 1024 map as public/rift.webp and data/rift-routes.json: the
 * three lanes, the river with its two pits, both bases, and both junglers' full clears along their real paths. The
 * site's background and the fundamentals share card draw it.
 */

export type Point = [number, number]

/** Red side is blue side turned half a circle. */
export const flip = ([x, y]: Point): Point => [1024 - x, 1024 - y]

const spots = routes.camps as unknown as Record<string, Point>
const legs = (routes.legs as unknown as Record<"blue", Point[][]>).blue

/** Top lane up the left and along the top, bot lane along the bottom and up the right, mid lane across. */
export const LANES = ["M85 640V150Q85 85 150 85H640", "M384 939H874Q939 939 939 874V384", "M296 728L728 296"]

/** The river's two halves, either side of mid lane; each is drawn twice, once per bank. */
export const RIVER = ["M150 196C250 286 380 396 474 474", "M550 550C644 634 752 724 852 828"]
export const BANKS = ["translate(-17 19)", "translate(17 -19)"]

/** Baron's pit, then Dragon's. */
export const PITS: Point[] = [
  [342, 286],
  [688, 730],
]

/** Each base's edge, and its nexus. */
export const BASES = ["M0 664A360 360 0 0 1 360 1024", "M1024 360A360 360 0 0 1 664 0"]
export const NEXUS: Point[] = [
  [44, 980],
  [980, 44],
]

/** The usual blue-side full clear, top side to bottom, then the bottom scuttle; red side mirrors it. */
const CLEAR = ["blue", "gromp", "wolves", "raptors", "red", "krugs"]
const blueTrail = legs.flatMap((leg, i) => (i ? leg.slice(1) : leg))
const path = (points: Point[]) => "M" + points.map((p) => p.join(" ")).join("L")

/** Both clears along the paths junglers walk, from the homepage map. */
export const TRAILS = [path(blueTrail), path(blueTrail.map(flip))]

/** Each side's camps in clear order. */
export const CAMPS: Point[][] = [CLEAR.map((c) => spots[c]), CLEAR.map((c) => flip(spots[c]))]

/** The two scuttle crabs. */
export const SCUTTLES: Point[] = [spots.top, spots.bot]
