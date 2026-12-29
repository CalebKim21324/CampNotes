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
 * Splash art filling its frame, drifting a little as the page scrolls past: a champion's by `id` and `skin`, or any other by `src`.
 * The frame needs `relative` and rounded corners.
 */
export function SplashArt({
  id,
  skin,
  src,
  sizes,
  position,
  still,
  eager,
  className,
  children,
}: {
  id?: string
  skin?: number
  src?: string
  sizes: string
  /** CSS object-position, to keep the subject in frame. */
  position?: string
  /** Keeps the art in place, for a tight frame that shows all of it. */
  still?: boolean
  /** For art at the top of a page, which shouldn't wait until it's scrolled to. */
  eager?: boolean
  className?: string
  /** What lies right over the art, like a monster that moves */
  children?: React.ReactNode
}) {
  // The monsters and the scenes for the tips come in two sizes.
  const sharp = /^\/(monsters|tips)\//.test(src ?? "") && `${src} 1280w, ${src!.replace(".webp", "-2x.webp")} 2560w`
  return (
    <span className="absolute inset-0 overflow-hidden rounded-[inherit]">
      <span className={still ? "absolute inset-0" : "drift absolute inset-x-0 -inset-y-[6%]"}>
        <span className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none">
          {sharp ? (
            <img
              src={src}
              srcSet={sharp}
              alt=""
              sizes={sizes}
              loading={eager ? "eager" : "lazy"}
              decoding="async"
              style={{ objectPosition: position }}
              className={cn("absolute inset-0 h-full w-full object-cover", className)}
            />
          ) : (
            <Image
              src={src ?? splashUrl(id!, skin)}
              alt=""
              fill
              sizes={sizes}
              loading={eager ? "eager" : undefined}
              style={position ? { objectPosition: position } : undefined}
              className={cn("object-cover", className)}
            />
          )}
          {children}
        </span>
      </span>
    </span>
  )
}
