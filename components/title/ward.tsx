import { useId } from "react"

import shapes from "@/components/title/ward.json"
import css from "@/components/title/ward.module.css"

/** The middle of the gem, seen from where the ward stands. */
export const GEM = -104

const { gem, collar, foot, post, wing } = shapes

/** One gold wing: the face, the bevel along its top edge, and the feathers carved into it. */
function drawWing(id: string) {
  return (
    <>
      <path d={wing.shape} fill={`url(#${id}-gold)`} />
      <path d={wing.shape} fill={`url(#${id}-shade)`} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" clipPath={`url(#${id}-wing)`}>
        <path d={wing.feathers + wing.curls} stroke="#FFE08A" strokeOpacity={0.55} strokeWidth={0.9} transform="translate(0.2 1.15)" />
        <path d={wing.feathers} stroke="#6E3F06" strokeWidth={1.35} />
        <path d={wing.curls} stroke="#6E3F06" strokeWidth={0.95} />
      </g>
      <path d={wing.bevel} fill={`url(#${id}-bevel)`} />
      <path d={wing.bevel} fill={`url(#${id}-cast)`} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={wing.inner} stroke="#8A5409" strokeOpacity={0.75} strokeWidth={0.7} />
        <path d={wing.notch} stroke="#FFF3C4" strokeWidth={0.7} />
        <path d={wing.shape} stroke="#4A2A05" strokeOpacity={0.55} strokeWidth={0.5} />
      </g>
    </>
  )
}

/**
 * The game's own ward: a cut green gem in a gold collar, on a twisted wooden post with two gold wings. The shapes come from
 * scripts/make-ward.mjs, so it's as sharp at any size. It stands on (0, 0). It drops in, opens its wings and lights up,
 * starting at `--at`; the gem then flares and the wings lift with every pulse (`--pulse` goes from 1 to 0).
 */
export default function Ward() {
  return drawWard(useId().replace(/\W/g, ""))
}

/** The ward's shapes, their gradients named after `id`. The share card draws it too (lib/og.tsx), where hooks don't work. */
export function drawWard(id: string) {
  const across = { gradientUnits: "userSpaceOnUse" as const, y1: 0, y2: 0 }
  const metal = (r: number) => (
    <linearGradient id={`${id}-metal${r}`} {...across} x1={-r} x2={r}>
      <stop offset="0" stopColor="#7A4A0A" />
      <stop offset="0.16" stopColor="#D2931F" />
      <stop offset="0.34" stopColor="#FFEFB2" />
      <stop offset="0.5" stopColor="#EDB436" />
      <stop offset="0.78" stopColor="#A9690F" />
      <stop offset="0.92" stopColor="#D79A2C" />
      <stop offset="1" stopColor="#6B3F08" />
    </linearGradient>
  )
  return (
    <g className={css.drop}>
      <defs>
        <clipPath id={`${id}-wing`}>
          <path d={wing.shape} />
        </clipPath>
        <clipPath id={`${id}-post`}>
          <path d={post.shape} />
        </clipPath>
        <linearGradient id={`${id}-gold`} gradientUnits="userSpaceOnUse" x1={62} y1={-100} x2={26} y2={-56}>
          <stop offset="0" stopColor="#F9D264" />
          <stop offset="0.5" stopColor="#E3A62F" />
          <stop offset="1" stopColor="#B9760F" />
        </linearGradient>
        <linearGradient id={`${id}-shade`} {...across} x1={6} x2={40}>
          <stop offset="0" stopColor="#4A2A05" stopOpacity="0.65" />
          <stop offset="1" stopColor="#4A2A05" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-bevel`} gradientUnits="userSpaceOnUse" x1={76} y1={-104} x2={8} y2={-74}>
          <stop offset="0" stopColor="#FFF6CF" />
          <stop offset="0.45" stopColor="#FFDD7C" />
          <stop offset="0.72" stopColor="#F4BE45" />
          <stop offset="1" stopColor="#C98A1E" />
        </linearGradient>
        {/* The gem's light on the part of the wing next to it. */}
        <linearGradient id={`${id}-cast`} {...across} x1={8} x2={36}>
          <stop offset="0" stopColor="#4DE65E" stopOpacity="0.1" />
          <stop offset="0.6" stopColor="#6BF070" stopOpacity="0.5" />
          <stop offset="1" stopColor="#6BF070" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}-wood`} {...across} x1={-13} x2={13}>
          <stop offset="0" stopColor="#3A1E10" />
          <stop offset="0.26" stopColor="#9A5A36" />
          <stop offset="0.42" stopColor="#B87147" />
          <stop offset="0.7" stopColor="#7A4326" />
          <stop offset="1" stopColor="#32190D" />
        </linearGradient>
        <linearGradient id={`${id}-under`} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={-80} y2={0}>
          <stop offset="0" stopColor="#0E2A12" stopOpacity="0.75" />
          <stop offset="0.16" stopColor="#1A1009" stopOpacity="0.12" />
          <stop offset="0.6" stopColor="#1A1009" stopOpacity="0" />
          <stop offset="1" stopColor="#1A1009" stopOpacity="0.5" />
        </linearGradient>
        {metal(15)}
        <radialGradient id={`${id}-core`} gradientUnits="userSpaceOnUse" cx={-1} cy={-103} r={24}>
          <stop offset="0" stopColor="#FFFFF4" />
          <stop offset="0.4" stopColor="#EAFFDA" stopOpacity="0.62" />
          <stop offset="1" stopColor="#8CFF8C" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-halo`}>
          <stop offset="0" stopColor="#FFF9DC" stopOpacity="0.85" />
          <stop offset="0.3" stopColor="#FFF0B8" stopOpacity="0.3" />
          <stop offset="1" stopColor="#FFF0B8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className={css.squash}>
        <circle cy={GEM} r={78} fill={`url(#${id}-halo)`} className={css.glow} />
        <g className={css.left}>
          <g transform="scale(-1 1)">{drawWing(id)}</g>
        </g>
        <g className={css.right}>{drawWing(id)}</g>

        <path d={post.shape} fill={`url(#${id}-wood)`} />
        <g fill="none" strokeLinecap="round" clipPath={`url(#${id}-post)`}>
          <path d={post.ridges} stroke="#E0A172" strokeOpacity={0.5} strokeWidth={0.9} />
          <path d={post.grooves} stroke="#2A130A" strokeOpacity={0.9} strokeWidth={1.3} />
        </g>
        <path d={post.shape} fill={`url(#${id}-under)`} />

        <path d={foot.upper} fill={`url(#${id}-metal15)`} />
        <path d={foot.lower} fill={`url(#${id}-metal15)`} />
        <path d={foot.lower} fill="#3E2204" fillOpacity={0.38} />
        <path d={foot.rim} fill="none" stroke="#FFF1BD" strokeOpacity={0.8} strokeWidth={0.45} />

        <path d={collar.lower} fill={`url(#${id}-metal15)`} />
        <path d={collar.lower} fill="#3E2204" fillOpacity={0.34} />
        <path d={collar.lip} fill="#1C5A26" />
        <path d={collar.upper} fill={`url(#${id}-metal15)`} />
        <path d={collar.rim} fill="none" stroke="#FFF1BD" strokeOpacity={0.85} strokeWidth={0.45} />

        <g className={css.gem}>
          {gem.facets.map((f) => (
            <path key={f.d} d={f.d} fill={f.fill} />
          ))}
          <path d={gem.table} fill="#D9FFC0" />
          <path d={gem.silhouette} fill={`url(#${id}-core)`} className={css.core} />
          <path d={gem.edges} fill="none" stroke="#EDFFDC" strokeOpacity={0.62} strokeWidth={0.55} strokeLinejoin="round" strokeLinecap="round" />
          <path d={gem.table} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinejoin="round" />
        </g>
      </g>
    </g>
  )
}
