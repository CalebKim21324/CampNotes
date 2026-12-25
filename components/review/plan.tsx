import Portrait from "@/components/portrait"
import { Points } from "@/components/guide-parts"
import { Rich } from "@/components/rich"
import { championOf } from "@/components/review/format"
import type { Comp, LaneCall, Position, Review } from "@/components/review/types"
import { cn } from "@/lib/utils"

const LANES: { lane: string; name: string; positions: Position[] }[] = [
  { lane: "top", name: "Top", positions: ["TOP"] },
  { lane: "jungle", name: "Jungle", positions: ["JUNGLE"] },
  { lane: "mid", name: "Mid", positions: ["MIDDLE"] },
  { lane: "bot", name: "Bot", positions: ["BOTTOM", "UTILITY"] },
]

const PRIO = {
  ours: { label: "Your prio", wave: "left-[80%]", fill: "bg-brush" },
  even: { label: "Even", wave: "left-1/2", fill: "bg-gray-400" },
  theirs: { label: "Their prio", wave: "left-[20%]", fill: "bg-gray-900" },
}

function Side({ comp, positions }: { comp: Comp; positions: Position[] }) {
  return (
    <span className="flex shrink-0 gap-1">
      {positions.flatMap((p) => {
        const id = comp[p]
        if (!id) return []
        const c = championOf(id)
        return (
          <span key={p} title={c.name}>
            <Portrait id={c.id} size={36} />
            <span className="sr-only">{c.name}</span>
          </span>
        )
      })}
    </span>
  )
}

/** The two sides of a lane with the wave between them, pushed toward whoever doesn't have prio. */
function Lane({ ours, theirs, positions, prio }: { ours: Comp; theirs: Comp; positions: Position[]; prio?: LaneCall["prio"] }) {
  const p = prio && PRIO[prio]
  return (
    <div>
      <div className="flex items-center gap-3">
        <Side comp={ours} positions={positions} />
        <span aria-hidden className="relative h-3 min-w-10 flex-1">
          <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-sm bg-gray-200" />
          {p && <span className={cn("absolute top-0 h-3 w-3 -translate-x-1/2 rounded-[3px]", p.wave, p.fill)} />}
        </span>
        <Side comp={theirs} positions={positions} />
      </div>
      {p && <p className="mt-1.5 text-center text-xs text-gray-500">{p.label}</p>}
    </div>
  )
}

/** How the game should have gone, from the two teams alone: who pushes which lane, and what that gives the jungler. */
export default function Plan({ plan, comps }: Pick<Review, "plan" | "comps">) {
  const rows = LANES.map((l) => ({ ...l, call: plan.lanes.find((c) => c.lane === l.lane) }))
    // The junglers are already at the top of the page, so they only get a row when there's something to say.
    .filter((l) => l.call || (l.lane !== "jungle" && l.positions.some((p) => comps.ours[p] || comps.theirs[p])))
  return (
    <>
      {plan.summary && (
        <p className="max-w-2xl text-base leading-relaxed text-gray-700">
          <Rich text={plan.summary} />
        </p>
      )}
      {rows.length > 0 && (
        <ul className="mt-8 divide-y border-y first:mt-0">
          {rows.map(({ lane, name, positions, call }) => (
            <li key={lane} className="grid gap-x-8 gap-y-4 py-5 md:grid-cols-[17rem_minmax(0,1fr)] md:items-center">
              <Lane ours={comps.ours} theirs={comps.theirs} positions={positions} prio={call?.prio} />
              <div>
                <p className="font-medium text-gray-900">
                  {name}
                  {call && (
                    <>
                      : <Rich text={call.call} />
                    </>
                  )}
                </p>
                {call?.why && (
                  <p className="mt-1 text-sm leading-relaxed text-gray-600">
                    <Rich text={call.why} />
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {plan.points.length > 0 && (
        <div className="mt-8 max-w-2xl first:mt-0">
          <Points items={plan.points} />
        </div>
      )}
    </>
  )
}
