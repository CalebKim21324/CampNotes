import Link from "next/link"
import { Video } from "lucide-react"

import Portrait from "@/components/portrait"
import { BuildStrip } from "@/components/review/build"
import { championOf, clock, plain, timeOf } from "@/components/review/format"
import Matchup from "@/components/review/matchup"
import ResultTag, { resultOf } from "@/components/review/result"
import { standing } from "@/components/review/score"
import { STANDING } from "@/components/review/tone"
import type { Comp, Game, Position, ScorePart } from "@/components/review/types"
import { cn } from "@/lib/utils"

/** The parts of the score in their column order, with names short enough to sit above a column. */
const PARTS: { key: ScorePart["key"]; label: string }[] = [
  { key: "early", label: "Early" },
  { key: "farm", label: "Farm" },
  { key: "fights", label: "Fights" },
  { key: "objectives", label: "Objectives" },
  { key: "survival", label: "Survival" },
]
const ROLES: Position[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"]

/** Shared by the averages and every game, so each part of the score lines up from top to bottom. */
const COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 pl-5 pr-4 sm:pl-6 lg:grid-cols-[4.25rem_minmax(0,1fr)_5.25rem_8.5rem_20rem_3.25rem]"
const SCORE = "col-start-2 row-start-1 justify-self-end lg:col-start-6"

/** The whole game's score, colored by how it compares with a typical Challenger game. */
export function Total({ score, label, className }: { score: number; label: string; className?: string }) {
  const { fill, on } = STANDING[standing(score)]
  return (
    <span className={cn("flex h-11 w-[3.25rem] items-center justify-center rounded-lg font-display text-[1.375rem] font-semibold leading-none tracking-tight", fill, on, className)}>
      <span className="sr-only">{label} </span>
      {score}
    </span>
  )
}

function Parts({ scores, details, named }: { scores: Partial<Record<ScorePart["key"], number>>; details?: NonNullable<Game["score"]>["parts"]; named?: boolean }) {
  return (
    <span className="col-span-2 grid grid-cols-[repeat(3,minmax(0,1fr))_minmax(0,1.3fr)_minmax(0,1fr)] gap-x-2 lg:col-span-1 lg:col-start-5 lg:gap-x-3">
      {PARTS.map(({ key, label }) => {
        const score = scores[key]
        if (score === undefined) return <span key={key} />
        const detail = details?.find((p) => p.key === key)?.detail
        return (
          <span key={key} className="min-w-0" title={detail}>
            {/* On wide screens the column names above do this for every game. */}
            <span className={cn("block truncate text-xs text-gray-600", !named && "lg:sr-only")}>{label}</span>
            <span className={cn("block font-display text-base font-semibold leading-tight tracking-tight text-gray-900", named && "lg:mt-0.5")}>{score}</span>
            <span aria-hidden className="mt-1 block h-1 overflow-hidden rounded-sm bg-ink/10">
              <span className={cn("block h-full rounded-sm", STANDING[standing(score)].fill)} style={{ width: `${score}%` }} />
            </span>
          </span>
        )
      })}
    </span>
  )
}

const mean = (numbers: number[]) => Math.round(numbers.reduce((sum, n) => sum + n, 0) / numbers.length)
export const averageScore = (games: Game[]) => {
  const totals = games.flatMap((r) => r.score?.total ?? [])
  return totals.length ? mean(totals) : null
}

/** Every scored game averaged, part by part. It doubles as the column names for the games under it. */
export function Averages({ games }: { games: Game[] }) {
  const scored = games.flatMap((r) => r.score ?? [])
  const total = averageScore(games)
  if (total === null) return null
  const scores = Object.fromEntries(
    PARTS.flatMap(({ key }) => {
      const all = scored.flatMap((s) => s.parts.find((p) => p.key === key)?.score ?? [])
      return all.length ? [[key, mean(all)]] : []
    }),
  )
  return (
    <section aria-label="Average scores" className={cn(COLUMNS, "rounded-lg bg-paper py-3.5 tabular-nums ring-1 ring-inset ring-gray-200")}>
      <span className="lg:col-span-4">
        <span className="block font-display text-lg font-semibold leading-snug tracking-tight text-gray-900">
          Average of {scored.length} {scored.length === 1 ? "game" : "games"}
        </span>
        <span className="block text-sm text-gray-600">50 is a typical Challenger game</span>
      </span>
      <Parts scores={scores} named />
      <Total score={total} label="Overall" className={SCORE} />
    </section>
  )
}

function Team({ comp }: { comp: Comp }) {
  return (
    <span className="flex gap-1">
      {ROLES.map((role) => {
        const c = comp[role] ? championOf(comp[role]) : null
        return (
          <span key={role} title={c?.name} className="block h-6 w-6">
            {c && <Portrait id={c.id} size={24} />}
          </span>
        )
      })}
    </span>
  )
}

/** The one line a review leads with: its first takeaway's **opening words**, or all of it if nothing is marked. */
export const lesson = (r: Game) => r.takeaways[0]?.match(/^\*\*(.+?)\*\*/)?.[1] ?? (r.takeaways[0] && plain(r.takeaways[0]))

/** One game, laid out the way trackers do it, with what to work on where they put badges. With `href` it links to its review. */
export default function GameCard({ game: r, href }: { game: Game; href?: string }) {
  const [champion, foe] = [championOf(r.champion), championOf(r.foe)]
  const { edge, row } = resultOf(r.win)
  const [kills, deaths, assists] = r.kda
  const takeaway = lesson(r)
  const card = "relative block overflow-hidden rounded-lg bg-paper"
  const content = (
    <>
      <span aria-hidden className={cn("absolute inset-0 transition-colors", row)} />
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1.5", edge)} />
      <span className={cn(COLUMNS, "relative py-3.5 tabular-nums")}>
        <span className="flex items-center gap-x-3 text-sm text-gray-600 lg:flex-col lg:items-start lg:gap-y-1.5">
          <ResultTag win={r.win} />
          <span className="lg:leading-tight">
            <span className="font-medium text-gray-900">{clock(r.duration)}</span>
            <span className="ml-3 lg:ml-0 lg:block lg:text-[13px]">{timeOf(r.start)}</span>
          </span>
        </span>

        <span className="flex min-w-0 items-center gap-4">
          <Matchup champion={champion.id} foe={foe.id} size={52} />
          <span className="min-w-0">
            <span className="block font-display text-lg font-semibold leading-tight tracking-tight text-gray-900">{champion.name}</span>
            <span className="mt-0.5 block text-sm text-gray-600">vs {foe.name}</span>
          </span>
        </span>

        <span className="whitespace-nowrap text-right lg:text-left">
          <span className="block font-semibold text-gray-900">
            {kills} <span className="font-normal text-gray-500">/</span> <span className="text-dangerink">{deaths}</span>{" "}
            <span className="font-normal text-gray-500">/</span> {assists}
          </span>
          <span className="mt-0.5 block text-sm text-gray-600">{deaths ? `${((kills + assists) / deaths).toFixed(2)} KDA` : "No deaths"}</span>
        </span>

        <span aria-hidden className="hidden space-y-1 lg:block">
          <Team comp={r.comps.ours} />
          <Team comp={r.comps.theirs} />
        </span>

        {r.score && (
          <>
            <Parts scores={Object.fromEntries(r.score.parts.map((p) => [p.key, p.score]))} details={r.score.parts} />
            <Total score={r.score.total} label="Score" className={SCORE} />
          </>
        )}

        {r.build && <BuildStrip build={r.build} className="col-span-2 row-start-3 lg:col-start-2 lg:row-start-2" />}

        {(takeaway || r.video) && (
          <span
            className={cn(
              "col-span-2 flex items-baseline justify-between gap-x-6 text-[15px] leading-snug",
              r.build ? "lg:col-span-3 lg:col-start-4" : "lg:col-span-5 lg:col-start-2",
            )}
          >
            {takeaway && (
              <span className="text-gray-900">
                <span className="text-gray-600">Takeaway: </span>
                <span className="font-medium group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{takeaway}</span>
              </span>
            )}
            {r.video && (
              <span className="ml-auto inline-flex shrink-0 items-center gap-1.5 text-sm text-gray-600">
                <Video aria-hidden className="h-4 w-4" />
                Recording
              </span>
            )}
          </span>
        )}
      </span>
    </>
  )
  return href ? (
    <Link href={href} className={cn("group", card)}>
      {content}
    </Link>
  ) : (
    <div className={card}>{content}</div>
  )
}
