"use client"

import { useState } from "react"
import { CircleHelp, Lightbulb, Play, Repeat, TriangleAlert } from "lucide-react"

import Segmented from "@/components/segmented"
import { clock, plain, stepClock } from "@/components/review/format"
import { usePlayer } from "@/components/review/player"
import { CallMark, CALLS } from "@/components/review/tone"
import type { Fight, FightStep } from "@/components/review/types"
import { Rich } from "@/components/rich"
import { cn } from "@/lib/utils"

type Speed = "1" | "0.5" | "0.25"

/** What to take from the fight, each in its own color and with its own icon and name. */
function Lesson({ Icon, label, text, className, ink }: { Icon: typeof Repeat; label: string; text: string; className: string; ink: string }) {
  return (
    <div className={cn("rounded-lg border px-4 py-3.5", className)}>
      <h4 className="flex items-center gap-2 text-[15px] font-semibold text-gray-900">
        <Icon aria-hidden className={cn("h-4 w-4 shrink-0", ink)} strokeWidth={2.5} />
        {label}
      </h4>
      <p className="mt-1.5 text-[15px] leading-relaxed text-gray-700">
        <Rich text={text} />
      </p>
    </div>
  )
}

/** One step, joined to the next by a line. Its time plays the recording from there. */
function Step({
  step: s,
  time,
  last,
  picked,
  onPlay,
}: {
  step: FightStep
  time: string
  last: boolean
  picked: boolean
  onPlay?: (from: HTMLElement) => void
}) {
  return (
    <li className="relative flex gap-3 pb-5 last:pb-0 sm:gap-4">
      {onPlay ? (
        <button
          type="button"
          onClick={(e) => onPlay(e.currentTarget)}
          aria-label={`Play from ${time}`}
          aria-current={picked ? "true" : undefined}
          className={cn(
            "press -mt-1 inline-flex h-8 min-w-[4.75rem] shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-sm font-medium tabular-nums",
            picked ? "border-gray-900 bg-gray-900 text-paper hover:opacity-85" : "bg-paper text-gray-900 hover:bg-gray-100",
          )}
        >
          <Play aria-hidden className="h-3 w-3 fill-current" />
          {time}
        </button>
      ) : (
        <span className="min-w-12 shrink-0 text-sm font-medium tabular-nums leading-6 text-gray-900">{time}</span>
      )}
      <span className="relative">
        {!last && <span aria-hidden className="absolute -bottom-4 left-1/2 top-7 w-0.5 -translate-x-1/2 rounded-[1px] bg-gray-200" />}
        <CallMark call={s.call} />
      </span>
      <p className={cn("min-w-0 flex-1 text-[15px] leading-6 text-gray-700", s.call === "mistake" && "risk")}>
        {s.call !== "neutral" && <span className={cn("mr-2 font-semibold", CALLS[s.call].text)}>{CALLS[s.call].label}</span>}
        <Rich text={s.what} />
      </p>
    </li>
  )
}

/** The fights that went badly: what happened when, where it turned, and what to do next time. */
export default function Fights({ fights, playable }: { fights: Fight[]; playable: boolean }) {
  const player = usePlayer()
  const [speed, setSpeed] = useState<Speed>("0.5")
  /** The step last played, to find your way back to it. */
  const [picked, setPicked] = useState<string | null>(null)

  const play = (fight: number, step: number) => (from: HTMLElement) => {
    setPicked(`${fight}-${step}`)
    player?.current?.replay(fights[fight], step, Number(speed), from)
  }

  return (
    <>
      {playable && (
        <div className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-gray-600">
          Play fights at
          <Segmented
            label="Speed for fights"
            value={speed}
            onChange={setSpeed}
            options={[
              { value: "0.25", label: "0.25x" },
              { value: "0.5", label: "0.5x" },
              { value: "1", label: "1x" },
            ]}
          />
        </div>
      )}
      <ul className="space-y-14">
        {fights.map((f, i) => (
          <li key={f.t} className="border-t pt-10 first:border-t-0 first:pt-0">
            <article aria-label={plain(f.title)}>
              <h3 className="text-xl leading-snug">{plain(f.title)}</h3>
              <p className="mt-1.5 leading-relaxed text-gray-600">
                <span className="mr-2.5 font-medium tabular-nums text-gray-900">
                  {clock(f.t)} to {clock(f.end)}
                </span>
                <Rich text={f.result} />
              </p>
              <ol className="mt-6">
                {f.steps.map((s, j) => (
                  <Step
                    key={j}
                    step={s}
                    time={stepClock(s, f)}
                    last={j === f.steps.length - 1}
                    picked={picked === `${i}-${j}`}
                    onPlay={playable ? play(i, j) : undefined}
                  />
                ))}
              </ol>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <Lesson Icon={TriangleAlert} label="Turning point" text={f.turning} className="risk border-danger/50 bg-danger/[0.06]" ink="text-dangerink" />
                <Lesson Icon={Lightbulb} label="Better play" text={f.instead} className="border-brush/50 bg-brush/10" ink="text-brushink" />
                <div className="sm:col-span-2">
                  <Lesson Icon={Repeat} label="Habit for your next game" text={f.habit} className="border-gray-300 bg-paper" ink="text-gray-900" />
                </div>
              </div>
              {f.unsure.length > 0 && (
                <div className="mt-4 flex gap-2 text-sm leading-relaxed text-gray-500">
                  <CircleHelp aria-hidden className="mt-[0.25em] h-4 w-4 shrink-0" />
                  <div>
                    <p>What the recording can&apos;t settle:</p>
                    <ul>
                      {f.unsure.map((u) => (
                        <li key={u}>
                          <Rich text={u} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </article>
          </li>
        ))}
      </ul>
    </>
  )
}
