import Image from "next/image"

import { portraitUrl } from "@/lib/champions"
import { framePath } from "@/lib/frame"
import { cn } from "@/lib/utils"

/** Champion portrait. With `ring` (0 to 100), the border around it fills up to show pick and ban presence, in green or `ringColor`. */
export default function Portrait({
  id,
  size,
  ring,
  ringColor,
  index = 0,
  className,
}: {
  id: string
  size: number
  ring?: number
  ringColor?: string
  /** Position in a list, so borders sweep in one after another. */
  index?: number
  className?: string
}) {
  const stroke = Math.max(2.5, size * 0.045)
  const gap = ring === undefined ? 0 : stroke + Math.max(2, size * 0.035)
  const radius = Math.max(4, size * 0.11)
  const frame = framePath(stroke / 2, stroke / 2, size - stroke, radius)
  return (
    <span className={cn("relative block shrink-0", className)} style={{ width: size, height: size }}>
      {ring !== undefined && (
        <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0" aria-hidden="true" fill="none" strokeWidth={stroke}>
          <path d={frame} className="stroke-gray-200" />
          <path
            d={frame}
            pathLength={100}
            strokeDasharray={`${ring} 100`}
            className={cn("ring-sweep", !ringColor && "stroke-brush")}
            stroke={ringColor}
            style={{ "--i": index } as React.CSSProperties}
          />
        </svg>
      )}
      <span
        className="absolute overflow-hidden bg-gray-100"
        style={{ inset: gap, borderRadius: ring === undefined ? radius : Math.max(3, radius - gap / 2) }}
      >
        {/* Riot's square icons have a dark border; scaling slightly crops it out. */}
        <Image
          src={portraitUrl(id)}
          alt=""
          width={size}
          height={size}
          className="h-full w-full scale-[1.14] object-cover transition-transform duration-500 ease-out group-hover:scale-[1.26] motion-reduce:transition-none"
        />
      </span>
    </span>
  )
}
