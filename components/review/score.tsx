import Portrait from "@/components/portrait"
import { championOf, SCORE_PARTS } from "@/components/review/format"
import { STANDING } from "@/components/review/tone"
import type { Review, Score, ScorePart } from "@/components/review/types"
import { cn } from "@/lib/utils"

/** 50 is a typical Challenger game, so anything near it is even, not half marks. */
export const standing = (score: number) => (score >= 60 ? "good" : score >= 40 ? "even" : "behind")

/** A score between 0 and 100, drawn out from the middle, where a typical Challenger game sits. */
export function ScoreLine({ score, foe, index = 0, className }: { score: number; foe?: number; index?: number; className?: string }) {
  const { fill, stroke } = STANDING[standing(score)]
  return (
    <span aria-hidden className={cn("relative block h-4", className)}>
      <span className="absolute inset-x-0 top-1/2 h-px bg-gray-300" />
      <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 rounded-[1px] bg-gray-400" />
      <svg viewBox="0 0 100 3" preserveAspectRatio="none" className="absolute inset-x-0 top-1/2 h-[3px] w-full -translate-y-1/2" fill="none">
        <path
          d={`M50 1.5H${score}`}
          strokeWidth={3}
          pathLength={100}
          strokeDasharray="100 100"
          className={cn("ring-sweep", stroke)}
          style={{ "--i": index * 3 } as React.CSSProperties}
        />
      </svg>
      {foe !== undefined && (
        <span
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] border-2 border-gray-500 bg-paper"
          style={{ left: `${foe}%` }}
        />
      )}
      <span
        className={cn("absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[3px] outline outline-2 outline-paper", fill)}
        style={{ left: `${score}%` }}
      />
    </span>
  )
}

/** How wide a portrait is on the field, in points, on the narrowest screens. */
const WIDE = 9

/** Where two portraits go so they neither overlap nor hang over an end. The line under each still marks its real score. */
function places(you: number, foe: number) {
  const [first, last] = [WIDE / 2, 100 - WIDE / 2]
  let [low, high] = [Math.max(Math.min(you, foe), first), Math.min(Math.max(you, foe), last)]
  if (high - low < WIDE) {
    const middle = Math.min(Math.max((low + high) / 2, WIDE), 100 - WIDE)
    ;[low, high] = [middle - WIDE / 2, middle + WIDE / 2]
  }
  return you < foe ? { you: low, foe: high } : { you: high, foe: low }
}

/** All the Challenger games side by side, worst to best, with the ones this game beats filled in. */
function Field({ score: s, champion, foe }: { score: Score; champion: string; foe: string }) {
  const at = places(s.total, s.foe)
  const players = [
    { id: foe, score: s.foe, left: at.foe },
    { id: champion, score: s.total, left: at.you },
  ]
  return (
    <div aria-hidden>
      <div className="relative h-8">
        {players.map((p) => (
          <span key={p.id} className="absolute top-0 -translate-x-1/2" style={{ left: `${p.left}%` }}>
            <Portrait id={p.id} size={26} />
          </span>
        ))}
      </div>
      <div className="relative h-5">
        <svg
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          fill="none"
          strokeWidth={10}
          className="absolute inset-0 h-full w-full [mask-image:repeating-linear-gradient(to_right,#000_0_1.25%,transparent_1.25%_2%)]"
        >
          <path d="M0 5H100" className="stroke-gray-200" />
          <path d="M0 5H100" pathLength={100} strokeDasharray={`${s.total} 100`} className="ring-sweep stroke-brush" />
        </svg>
        {players.map((p) => (
          <span
            key={p.id}
            className="absolute -top-1.5 bottom-0 w-0.5 -translate-x-1/2 rounded-[1px] bg-gray-900 outline outline-2 outline-paper"
            style={{ left: `${p.score}%` }}
          />
        ))}
      </div>
      <div className="relative h-7 text-xs tabular-nums text-gray-500">
        {[
          { name: "Typical loss", score: s.typicalLoss },
          { name: "Typical win", score: s.typicalWin },
        ].map((t) => (
          <span key={t.name} className="absolute top-1 -translate-x-1/2 whitespace-nowrap" style={{ left: `${t.score}%` }}>
            <span className="mx-auto mb-0.5 block h-1.5 w-0.5 rounded-[1px] bg-gray-500" />
            {t.name} {t.score}
          </span>
        ))}
      </div>
    </div>
  )
}

/** One part of the score. The columns match the portraits above them. */
const COLUMNS = "grid grid-cols-[6rem_minmax(0,1fr)_1.75rem_1.75rem] items-center gap-x-3"

function Part({ part: p, foe, index }: { part: ScorePart; foe: string; index: number }) {
  return (
    <li className={cn(COLUMNS, "py-1.5")}>
      <span className="text-sm font-medium text-gray-900">{SCORE_PARTS.find((x) => x.key === p.key)?.label}</span>
      <ScoreLine score={p.score} foe={p.foe} index={index + 1} />
      <span className="text-right font-display text-lg font-semibold leading-none tracking-tight text-gray-900">
        <span className="sr-only">You: </span>
        {p.score}
        <span className="sr-only">, {STANDING[standing(p.score)].label.toLowerCase()} next to a typical Challenger game. </span>
      </span>
      <span className="text-right text-sm leading-none text-gray-500">
        <span className="sr-only">{foe}: </span>
        {p.foe}
      </span>
      <span className="col-span-full mt-0.5 text-[13px] leading-snug text-gray-500">{p.detail}</span>
    </li>
  )
}

/** How the whole game ranks among Challenger jungle games, and the five parts it's made of. */
export default function ScoreCard({ score: s, champion, foe }: { score: Score } & Pick<Review, "champion" | "foe">) {
  const [you, them] = [championOf(champion), championOf(foe)]
  return (
    <section aria-labelledby="score" className="rounded-xl border bg-paper [container-type:inline-size]">
      {/* As wide as the page on tablets and without a recording, so the two halves then sit side by side. */}
      <div className="px-5 pb-3 pt-4 [@container(min-width:38rem)]:grid [@container(min-width:38rem)]:grid-cols-2 [@container(min-width:38rem)]:items-center [@container(min-width:38rem)]:gap-x-10">
        <div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="score" className="text-sm font-medium tracking-normal text-gray-600">
                Your score
              </h2>
              <p className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-[3.25rem] font-semibold leading-[0.9] tracking-tighter text-gray-900">{s.total}</span>
                <span className="text-sm text-gray-500">out of 100</span>
              </p>
            </div>
            <p className="text-right">
              <span className="block text-sm text-gray-500">{them.name}</span>
              <span className="mt-1 block font-display text-3xl font-semibold leading-none tracking-tight text-gray-500">{s.foe}</span>
            </p>
          </div>
          <p className="mt-3 text-sm font-medium leading-relaxed text-gray-900">
            Better than {s.total}% of {s.games.toLocaleString("en-US")} Challenger jungle games
          </p>
          <div className="mt-3">
            <Field score={s} champion={you.id} foe={them.id} />
          </div>
        </div>
        <div className="mt-3 border-t pt-3 [@container(min-width:38rem)]:mt-0 [@container(min-width:38rem)]:border-t-0 [@container(min-width:38rem)]:pt-0">
          <div aria-hidden className={cn(COLUMNS, "text-center text-xs text-gray-500")}>
            <span className="col-start-2">50 is typical</span>
            <span className="justify-self-end">
              <Portrait id={you.id} size={20} />
            </span>
            <span className="justify-self-end">
              <Portrait id={them.id} size={20} />
            </span>
          </div>
          <ul className="tabular-nums">
            {s.parts.map((p, i) => (
              <Part key={p.key} part={p} foe={them.name} index={i} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
