"use client"

import { useEffect, useImperativeHandle, useRef, useState } from "react"
import { ArrowDown, Maximize, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react"

import Segmented from "@/components/segmented"
import { clock, plain, stepClock } from "@/components/review/format"
import MomentNote from "@/components/review/moment-note"
import { usePlayer } from "@/components/review/player"
import Timeline, { type Pin } from "@/components/review/timeline"
import { CallMark, CALLS, ToneMark, TONES, TOPICS } from "@/components/review/tone"
import type { Fight, Review } from "@/components/review/types"
import { Rich } from "@/components/rich"
import { cn } from "@/lib/utils"

/** Seconds of run-up before a moment, enough to see the map it came from. */
const LEAD = 8
/** Seconds after a moment ends that it still counts as what's on screen. */
const LINGER = 15
const RATES = [1, 1.5, 2, 0.25, 0.5]
/** The same for a step of a fight, where the steps are only a second or two apart. */
const BEAT = 1

type View = "all" | "well" | "better"
const inView = (view: View, p: Pin) => view === "all" || (view === "well" ? p.tone === "good" : p.tone === "better" || p.tone === "lesson")

const control = "press flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-35"

/** A fight being played back, step by step. */
interface Replay {
  fight: Fight
  /** The step that was picked. It shows from the run-up on, before the video reaches it. */
  step: number
  /** The speed to go back to afterwards. */
  before: number
  /** The button that started it. */
  from: HTMLElement
}

/** The stretch of the game clock that still counts as the fight, so its last step isn't cut short. */
const stretch = ({ t, end, steps }: Fight) => [t - 6, Math.max(end, (steps.at(-1)?.t ?? t) + 2)] as const

/**
 * The top of a review: the recording with the coach's notes beside it. The two follow each other: picking a note plays
 * it, and a note opens when the video reaches it. Without a recording, the notes and the game clock still work on their
 * own. `intro` goes above the recording and `score` above the notes, so a tall score never pushes the video down.
 * `takeaways` go right under the recording, or under the intro when there is none.
 */
export default function Watch({
  id,
  duration,
  video,
  moments,
  intro,
  score,
  takeaways,
}: Pick<Review, "id" | "duration" | "video" | "moments"> & { intro: React.ReactNode; score?: React.ReactNode; takeaways?: React.ReactNode }) {
  const media = useRef<HTMLVideoElement>(null)
  const player = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLSpanElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const playButton = useRef<HTMLButtonElement>(null)
  const notes = useRef<HTMLOListElement>(null)
  /** Set when a pin was picked, so phones scroll down to its note. */
  const jump = useRef(false)

  const offset = video?.offset ?? 0
  const [at, setAt] = useState(0)
  const [started, setStarted] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [rate, setRate] = useState(1)
  const [failed, setFailed] = useState(false)
  /** The recording's own shape, since not every monitor is 16:9. */
  const [shape, setShape] = useState(16 / 9)
  /** The part of the game that was recorded, on the game clock. Null until the browser has read the file's length. */
  const [covered, setCovered] = useState<[number, number] | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const [peek, setPeek] = useState<Pin | null>(null)
  const [view, setView] = useState<View>("all")
  const [replay, setReplay] = useState<Replay | null>(null)

  const pins: Pin[] = moments.map((m, index) => ({ ...m, index })).sort((a, b) => a.t - b.t)
  const shown = (p: Pin) => inView(view, p)
  const visible = pins.filter(shown)
  const count = (v: View) => pins.filter((p) => inView(v, p)).length
  const watchable = Boolean(video) && !failed

  // The last moment the video has reached. A quarter second of slack, since seeking lands just short at times.
  const reached = watchable && started ? visible.findLast((p) => p.t - LEAD <= at + 0.25) : undefined
  const chosen = visible.find((p) => p.index === picked)
  // Two moments can share a time: the one that was picked wins.
  const now = !watchable || (chosen && chosen.t === reached?.t) ? chosen : reached
  const current = now?.index ?? null
  // Its note stays open until the next one, but it's only marked as playing while it is.
  const live = now && (!watchable || at <= Math.max(now.end ?? 0, now.t) + LINGER) ? now.index : null

  const onLength = () => {
    const v = media.current!
    setCovered([-offset, v.duration - offset])
    if (v.videoHeight) setShape(v.videoWidth / v.videoHeight)
    // Open on the first moment, or the start of the game: never on the loading screen.
    const first = Math.max(0, (pins[0]?.t ?? 0) - LEAD) + offset
    if (v.currentTime === 0 && first > 0 && first < v.duration) v.currentTime = first
  }

  // The browser may have read the file, or given up on it, before React was listening.
  useEffect(() => {
    const v = media.current
    if (v?.error) setFailed(true)
    else if (v && v.readyState >= 1) onLength()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the current note in sight.
  useEffect(() => {
    const list = notes.current
    const note = list?.querySelector<HTMLElement>(`[data-moment="${current}"]`)
    const jumped = jump.current
    jump.current = false
    if (!list || !note) return
    if (list.scrollHeight > list.clientHeight + 1) {
      // Beside the video, the notes scroll in their own box. Not under the pointer, though: someone is reading there.
      if (list.matches(":hover")) return
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
      list.scrollTo({ top: note.offsetTop, behavior: calm ? "auto" : "smooth" })
    } else if (jumped) {
      note.scrollIntoView({ block: "start" })
    }
  }, [current])

  const endReplay = () => {
    if (replay && media.current) media.current.playbackRate = replay.before
    setReplay(null)
  }
  const seek = (t: number) => {
    const v = media.current
    if (!v) return
    const to = covered ? Math.min(Math.max(t, covered[0]), covered[1]) : Math.max(t, -offset)
    if (replay) {
      const [first, last] = stretch(replay.fight)
      if (to < first || to >= last) endReplay()
    }
    v.currentTime = to + offset
    setAt(to)
    setStarted(true)
  }
  const recorded = (p: Pin) => !covered || (p.t >= covered[0] && p.t <= covered[1])
  const pick = (p: Pin) => {
    // With no video to move, picking an open note closes it.
    setPicked(!watchable && picked === p.index ? null : p.index)
    if (!watchable || !recorded(p)) return
    seek(p.t - LEAD)
    media.current?.play().catch(() => {})
  }

  useImperativeHandle(usePlayer(), () => ({
    replay: (fight, step, rate, from) => {
      const box = screen.current?.getBoundingClientRect()
      if (box && (box.top < 0 || box.bottom > innerHeight)) top.current?.scrollIntoView()
      const v = media.current
      if (!v || failed) return
      seek((fight.steps[step]?.t ?? fight.t) - BEAT)
      setPicked(null)
      setReplay({ fight, step, from, before: replay?.before ?? v.playbackRate })
      v.playbackRate = rate
      v.play().catch(() => {})
      // So Space and the arrow keys work on the video right away.
      playButton.current?.focus({ preventScroll: true })
    },
  }))
  // The step the video is at, or the picked one while its run-up plays.
  const steps = replay?.fight.steps ?? []
  const runUp = replay && at >= (steps[replay.step]?.t ?? 0) - BEAT - 0.5 ? replay.step : 0
  const step = steps[Math.max(runUp, steps.findLastIndex((s) => s.t <= at + 0.05))]

  const toggle = () => {
    const v = media.current
    if (!v || !watchable) return
    if (v.paused) v.play().catch(() => {})
    else v.pause()
  }
  const next = visible.find((p) => p.t - LEAD > at + 0.5)
  // Like a music player: a few seconds in, "previous" still means the one before.
  const previous = visible.findLast((p) => p.t - LEAD < at - 3)

  const keys = (e: React.KeyboardEvent) => {
    const button = (e.target as HTMLElement).closest("button")
    if (e.key === "k" || (e.key === " " && !button)) toggle()
    else if (e.key === "ArrowLeft") seek(at - 5)
    else if (e.key === "ArrowRight") seek(at + 5)
    else return
    e.preventDefault()
  }

  const caption = peek ?? (live === null || replay ? null : now)
  const timeline = (
    <Timeline
      pins={pins}
      shown={shown}
      current={live}
      duration={duration}
      at={watchable ? at : null}
      onPick={(p) => {
        jump.current = true
        pick(p)
      }}
      onPeek={setPeek}
      onSeek={seek}
    />
  )

  return (
    <div
      className={cn(
        "grid gap-y-5",
        // With a video, this part is wider than the rest of the page. The notes take the height that's left and scroll beside it.
        video &&
          "lg:mx-[calc((100%-min(100vw-4rem,84rem))/2)] lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-6 lg:gap-y-9 xl:grid-cols-[minmax(0,1fr)_26rem]",
      )}
    >
      <div className={cn("-order-2 min-w-0", video && !score && "lg:col-span-2")}>{intro}</div>
      {!video && takeaways && <div className="-order-1 mb-3 mt-5 min-w-0">{takeaways}</div>}

      {video ? (
        // On phones the player's parts are laid out on their own, so the video can stick to the top while the notes scroll by.
        <div
          ref={player}
          onKeyDown={keys}
          className="contents lg:relative lg:col-start-1 lg:row-start-2 lg:block lg:min-h-[36rem] [&:fullscreen]:flex [&:fullscreen]:flex-col [&:fullscreen]:bg-paper [&:fullscreen]:px-6 [&:fullscreen]:pb-4"
        >
          {/* Where to scroll to for the video, since a stuck one can't say where it belongs. On phones it's also the gap
              above it, with the gaps around it as tall as the strip of page the player hides behind the navbar. */}
          <span ref={top} aria-hidden className="block h-7 max-lg:-scroll-mt-[4.75rem] lg:absolute lg:top-0 lg:h-0 [:fullscreen>&]:hidden" />
          <div
            ref={screen}
            className={cn(
              "min-h-0 bg-paper max-lg:sticky max-lg:top-[4.25rem] max-lg:z-20 max-lg:-mx-5 max-lg:border-b max-lg:sm:-mx-8 lg:bg-transparent",
              // Covers what scrolls between the video and the top of the screen, behind the navbar.
              "max-lg:before:absolute max-lg:before:inset-x-0 max-lg:before:bottom-full max-lg:before:h-[4.25rem] max-lg:before:bg-paper",
              "[:fullscreen>&]:flex [:fullscreen>&]:flex-1 [:fullscreen>&]:flex-col",
            )}
          >
            <div
              style={{ "--shape": shape } as React.CSSProperties}
              className={cn(
                // Never taller than leaves room for the controls and the clock on the same screen.
                "relative aspect-[var(--shape)] min-h-0 w-full overflow-hidden bg-black max-lg:max-h-[50svh] lg:max-h-[calc(100svh-15rem)] lg:rounded-xl",
                "[:fullscreen_&]:-mx-6 [:fullscreen_&]:aspect-auto [:fullscreen_&]:max-h-none [:fullscreen_&]:w-auto [:fullscreen_&]:flex-1 [:fullscreen_&]:rounded-none",
              )}
            >
              {failed ? (
                <p className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center text-sm leading-relaxed text-white/70">
                  <span className="text-base font-medium text-white">The recording won&apos;t play</span>
                  <span className="break-all">Check that it&apos;s still at {video.file}</span>
                </p>
              ) : (
                <video
                  ref={media}
                  src={`/review/${id}/video`}
                  preload="metadata"
                  playsInline
                  aria-label="Recording of the game"
                  className="h-full w-full cursor-pointer object-contain"
                  onClick={toggle}
                  onLoadedMetadata={onLength}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget
                    const t = v.currentTime - offset
                    setAt(t)
                    // A fight stops when it's over, like a clip. Pressing play goes on with the game.
                    if (replay && !v.paused && t >= stretch(replay.fight)[1]) v.pause()
                  }}
                  onPlay={() => {
                    if (replay && at >= stretch(replay.fight)[1]) endReplay()
                    setPlaying(true)
                    setStarted(true)
                  }}
                  onPause={() => setPlaying(false)}
                  onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
                  onRateChange={(e) => setRate(e.currentTarget.playbackRate)}
                  onError={() => setFailed(true)}
                />
              )}
            </div>
            {/* Below the picture, not over it: paused on a fight is when the minimap matters most. */}
            <div className="flex items-center gap-0.5 px-2 py-1.5 lg:mt-1.5 lg:px-0">
              <button type="button" className={control} onClick={() => previous && pick(previous)} disabled={!watchable || !previous} aria-label="Previous moment">
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                ref={playButton}
                type="button"
                className={cn(control, "bg-gray-900 text-paper hover:bg-gray-900 hover:text-paper hover:opacity-85")}
                onClick={toggle}
                disabled={!watchable}
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button type="button" className={control} onClick={() => next && pick(next)} disabled={!watchable || !next} aria-label="Next moment">
                <SkipForward className="h-4 w-4" />
              </button>
              <span className="ml-2 whitespace-nowrap text-sm tabular-nums text-gray-500">
                <span className="font-semibold text-gray-900">{clock(at)}</span> / {clock(duration)}
              </span>
              <span className="mx-3 hidden min-w-0 flex-1 truncate text-sm text-gray-600 sm:block" aria-hidden>
                {caption && (
                  <>
                    <span className="font-medium tabular-nums text-gray-900">{clock(caption.t)}</span> {plain(caption.title)}
                  </>
                )}
              </span>
              <button
                type="button"
                className={cn(control, "ml-auto w-12 text-sm font-medium tabular-nums")}
                onClick={() => media.current && (media.current.playbackRate = RATES[(RATES.indexOf(rate) + 1) % RATES.length])}
                disabled={!watchable}
                aria-label={`Speed: ${rate}x`}
              >
                {rate}x
              </button>
              <button
                type="button"
                className={control}
                onClick={() => media.current && (media.current.muted = !muted)}
                disabled={!watchable}
                aria-label={muted ? "Unmute" : "Mute"}
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                className={control}
                onClick={() => (document.fullscreenElement ? document.exitFullscreen() : player.current?.requestFullscreen())?.catch(() => {})}
                disabled={!watchable}
                aria-label="Full screen"
              >
                <Maximize className="h-4 w-4" />
              </button>
            </div>
            {replay && (
              <div className="mx-2 mb-2 flex items-start gap-3 rounded-xl border bg-gray-50 px-3.5 py-3 lg:mx-0 lg:mt-1 [&_mark]:[animation:none]">
                {step && <CallMark call={step.call} />}
                {/* Two lines tall whatever the step, so the timeline below holds still. */}
                <p
                  aria-live="polite"
                  className={cn("min-h-[2.75rem] min-w-0 flex-1 text-sm leading-[1.375rem] text-gray-700", step?.call === "mistake" && "risk")}
                >
                  {step ? (
                    <>
                      <span className="mr-2 font-semibold tabular-nums text-gray-900">{stepClock(step, replay.fight)}</span>
                      {step.call !== "neutral" && <span className={cn("mr-2 font-medium", CALLS[step.call].text)}>{CALLS[step.call].label}</span>}
                      <Rich text={step.what} />
                    </>
                  ) : (
                    plain(replay.fight.title)
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    media.current?.pause()
                    replay.from.focus({ preventScroll: true })
                    replay.from.scrollIntoView({ block: "center" })
                  }}
                  className="press -my-1 inline-flex h-8 shrink-0 items-center gap-1.5 self-center rounded-lg border bg-paper px-3 text-sm font-medium text-gray-900 hover:bg-gray-100"
                >
                  <span className="max-sm:sr-only">Back to the fight</span>
                  <ArrowDown aria-hidden className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
          <div className="lg:mt-2">{timeline}</div>
        </div>
      ) : (
        <div className="mt-5">
          <p className="mb-4 text-sm text-gray-500">No recording is attached to this game, so there&apos;s nothing to play. The notes are all here.</p>
          {timeline}
        </div>
      )}

      {video && takeaways && <div className="mb-7 mt-3 min-w-0 lg:col-start-1 lg:row-start-3 lg:m-0">{takeaways}</div>}

      {/* The score and the notes are one column beside the video. Everywhere else they're on their own, with the score up top. */}
      <div className={cn("contents", video && "lg:col-start-2 lg:row-end-4 lg:flex lg:min-w-0 lg:flex-col lg:gap-5", video && (score ? "lg:row-start-1" : "lg:row-start-2"))}>
        {score && <div className={cn("-order-1 mt-3 min-w-0", video && "lg:mt-0")}>{score}</div>}
        <section aria-label="Moments" className={cn("flex min-w-0 flex-col", video && "lg:relative lg:min-h-[24rem] lg:flex-1")}>
          <div className={cn("flex flex-col", video && "lg:absolute lg:inset-0")}>
            <Segmented
              label="Which moments to show"
              value={view}
              onChange={setView}
              options={[
                { value: "all", label: `All ${count("all")}` },
                { value: "well", label: `Did well ${count("well")}` },
                { value: "better", label: `Could be better ${count("better")}` },
              ]}
              className="self-start"
            />
            {visible.length > 0 ? (
              <ol
                ref={notes}
                aria-label="Moments"
                // Highlights are drawn in by scrolling on the rest of the site, which would never finish at the end of this box.
                className={cn("relative mt-3 min-h-0 divide-y rounded-xl border bg-paper [&_mark]:[animation:none]", video && "lg:flex-1 lg:overflow-y-auto")}
              >
                {visible.map((p) => {
                  const open = p.index === current || p.index === picked
                  return (
                    <li
                      key={p.index}
                      data-moment={p.index}
                      className={cn(
                        // Room for the video stuck above it on phones, on top of the page's own 6rem.
                        "relative scroll-mt-[calc(min(62.5vw,50svh)+2rem)] transition-colors",
                        p.index === live && "bg-gray-100",
                      )}
                    >
                      {p.index === live && <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1", TONES[p.tone].fill)} />}
                      <button
                        type="button"
                        onClick={() => pick(p)}
                        aria-expanded={open}
                        aria-current={p.index === live ? "true" : undefined}
                        className="flex w-full items-start gap-3 px-4 py-3.5 text-left focus-visible:-outline-offset-2"
                      >
                        <ToneMark tone={p.tone} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium leading-snug text-gray-900">{plain(p.title)}</span>
                          <span className="mt-1 flex flex-wrap gap-x-2.5 text-sm text-gray-500">
                            <span className={cn("font-medium", TONES[p.tone].text)}>{TONES[p.tone].label}</span>
                            {TOPICS[p.topic] ?? p.topic}
                            {watchable && !recorded(p) && <span>Not in the recording</span>}
                          </span>
                        </span>
                        <span className="text-sm font-medium tabular-nums leading-snug text-gray-900">{clock(p.t)}</span>
                      </button>
                      {open && (
                        <div className="max-w-3xl px-4 pb-5 sm:pl-[3.25rem]">
                          <MomentNote moment={p} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="mt-3 rounded-xl border bg-paper p-5 text-sm text-gray-600">
                {pins.length ? "None of this game's moments fall under this." : "This review has no moments."}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
