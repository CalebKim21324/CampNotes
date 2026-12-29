import { ViewTransition } from "react"
import Image from "next/image"

import { splashUrl } from "@/lib/champions"
import { cn } from "@/lib/utils"

/**
 * Wraps a page's content so it fades out on the way out and rises in on the way in (see the view transition
 * rules in globals.css). Pages with params pass `id` so moving between, say, two guides still animates.
 */
export function PageTransition({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <ViewTransition key={id} enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  )
}

/**
 * Splash art filling its frame, drifting a little as the page scrolls past: a champion's by `id`, or any other by `src`.
 * The frame needs `relative` and rounded corners.
 */
export function SplashArt({
  id,
  src,
  sizes,
  position,
  eager,
  className,
}: {
  id?: string
  src?: string
  sizes: string
  /** CSS object-position, to keep the subject in frame. */
  position?: string
  /** For art at the top of a page, which shouldn't wait until it's scrolled to. */
  eager?: boolean
  className?: string
}) {
  return (
    <span className="absolute inset-0 overflow-hidden rounded-[inherit]">
      <span className="drift absolute inset-x-0 -inset-y-[6%]">
        <Image
          src={src ?? splashUrl(id!)}
          alt=""
          fill
          sizes={sizes}
          loading={eager ? "eager" : undefined}
          style={position ? { objectPosition: position } : undefined}
          className={cn(
            "object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none",
            className,
          )}
        />
      </span>
    </span>
  )
}
