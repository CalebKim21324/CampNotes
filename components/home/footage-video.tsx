"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"

import { cn } from "@/lib/utils"

/** Whose fight is on, from which second. */
export type Shot = { name: string; from: number }

const AV1 = 'video/mp4; codecs="av01.0.08M.08"'

/**
 * Silent footage behind a section. It's only downloaded close to the screen, plays while it's on it, and can always be
 * paused. Visitors who'd rather have less motion get the still until they press play. The names jump to that champion.
 * `src` and `phone` are the files' paths without their endings. A single fight needs no `shots`, and no `phone` when it's small.
 */
export default function FootageVideo({ src, phone, poster, shots = [], className }: { src: string; phone?: string; poster: string; shots?: Shot[]; className?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  /** Paused by the visitor, so scrolling back to it doesn't start it again. */
  const stopped = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [on, setOn] = useState(shots[0]?.name)
  const names = [...new Set(shots.map((s) => s.name))]

  useEffect(() => {
    const el = video.current!
    stopped.current = matchMedia("(prefers-reduced-motion: reduce)").matches
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) el.pause()
        else if (!stopped.current) el.play().catch(() => {})
      },
      { threshold: 0.15 },
    )
    seen.observe(el)
    return () => seen.disconnect()
  }, [])

  const start = () => {
    stopped.current = false
    video.current!.play().catch(() => {})
  }

  return (
    <>
      <video
        ref={video}
        poster={poster}
        aria-hidden
        tabIndex={-1}
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime
          setOn((shots.findLast((s) => s.from <= t) ?? shots[0])?.name)
        }}
        className={cn("h-full w-full object-cover", className)}
      >
        {/* AV1 looks sharper at the same size; browsers that can't play it take the H.264 one after it. */}
        {phone && <source src={`${phone}-av1.mp4`} type={AV1} media="(max-width: 639.98px)" />}
        {phone && <source src={`${phone}.mp4`} type="video/mp4" media="(max-width: 639.98px)" />}
        <source src={`${src}-av1.mp4`} type={AV1} />
        <source src={`${src}.mp4`} type="video/mp4" />
      </video>
      <div className={cn("absolute z-10 flex items-center text-sm", names.length ? "right-3 top-3 sm:right-6 sm:top-6" : "bottom-2 right-2")}>
        {names.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={`Play the ${name} fight`}
            onClick={() => {
              video.current!.currentTime = shots.find((s) => s.name === name)!.from
              setOn(name)
              start()
            }}
            className={cn("h-11 px-2 font-medium transition-colors [text-shadow:0_1px_6px_#000] sm:px-2.5", on === name ? "text-white" : "text-white/55 hover:text-white")}
          >
            {name}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            if (!video.current!.paused) {
              stopped.current = true
              video.current!.pause()
            } else start()
          }}
          aria-label={playing ? "Pause the footage" : "Play the footage"}
          className="press ml-1.5 flex h-11 w-11 items-center justify-center rounded-lg bg-black/50 text-white backdrop-blur hover:bg-black/75"
        >
          {playing ? <Pause aria-hidden className="h-4 w-4" /> : <Play aria-hidden className="h-4 w-4" />}
        </button>
      </div>
    </>
  )
}
