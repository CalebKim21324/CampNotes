import { Rich } from "@/components/rich"
import { amount } from "@/components/review/format"
import { STANDING } from "@/components/review/tone"
import type { Measure } from "@/components/review/types"
import { cn } from "@/lib/utils"

/**
 * One number on its own scale. Right is always better, so a time where sooner is better runs backwards and every row
 * reads the same way.
 */
function Strip({ m }: { m: Measure }) {
  const all = [m.you, m.typical, m.low ?? m.typical, m.high ?? m.typical]
  const [min, max] = [Math.min(...all), Math.max(...all)]
  const pad = (max - min || 1) * 0.14
  const at = (v: number) => {
    const share = (v - min + pad) / (max - min + pad * 2)
    return (m.better === "higher" ? share : 1 - share) * 100
  }
  const band = m.low !== null && m.high !== null && [at(m.low), at(m.high)].sort((a, b) => a - b)
  return (
    <div aria-hidden className="relative h-5">
      <span className="absolute inset-x-0 top-1/2 h-px bg-gray-200" />
      {band && (
        <span className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-[3px] bg-gray-200" style={{ left: `${band[0]}%`, width: `${band[1] - band[0]}%` }} />
      )}
      <span className="absolute inset-y-0.5 w-0.5 -translate-x-1/2 rounded-[1px] bg-gray-500" style={{ left: `${at(m.typical)}%` }} />
      <span
        className={cn("absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-[3px] outline outline-2 outline-paper", STANDING[m.tone].fill)}
        style={{ left: `${at(m.you)}%` }}
      />
    </div>
  )
}

/** What each mark on the strips means. */
function Key() {
  return (
    <ul aria-hidden className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
      <li className="flex items-center gap-2">
        <span className="flex gap-0.5">
          {Object.values(STANDING).map((t) => (
            <span key={t.label} className={cn("h-3.5 w-3.5 rounded-[3px]", t.fill)} />
          ))}
        </span>
        You: ahead, even or behind
      </li>
      <li className="flex items-center gap-2">
        <span className="h-4 w-0.5 rounded-[1px] bg-gray-500" />
        Typical Challenger
      </li>
      <li className="flex items-center gap-2">
        <span className="h-2.5 w-7 rounded-[3px] bg-gray-200" />
        Middle half of Challenger games
      </li>
      <li>Further right is better</li>
    </ul>
  )
}

/** The game's numbers next to the same numbers from Challenger junglers. */
export default function Measures({ measures }: { measures: Measure[] }) {
  return (
    <>
      <Key />
      <ul className="mt-6 divide-y border-y">
        {measures.map((m) => {
          const tone = STANDING[m.tone]
          return (
            <li key={m.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 py-4 md:grid-cols-[11rem_minmax(0,1fr)_7.5rem]">
              <div>
                <p className="font-medium leading-snug text-gray-900">{m.label}</p>
                <p className={cn("text-sm font-medium", tone.text)}>{tone.label}</p>
              </div>
              <p className="text-right leading-tight md:order-last">
                <span className="block font-display text-xl font-semibold tracking-tight text-gray-900">
                  <span className="sr-only">You: </span>
                  {amount(m.you, m.unit)}
                </span>
                <span className="block text-sm text-gray-500">typical {amount(m.typical, m.unit)}</span>
                {m.low !== null && m.high !== null && (
                  <span className="sr-only">
                    , middle half {amount(m.low, m.unit)} to {amount(m.high, m.unit)}
                  </span>
                )}
              </p>
              <div className="col-span-full md:col-span-1">
                <Strip m={m} />
              </div>
              {m.note && (
                <p className="col-span-full max-w-2xl text-sm leading-relaxed text-gray-600 md:order-last">
                  <Rich text={m.note} />
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
