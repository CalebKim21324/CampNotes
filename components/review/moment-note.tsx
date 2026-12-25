import { Rich } from "@/components/rich"
import type { Moment } from "@/components/review/types"

// The same scale as the turrets in jungle-map.tsx: Riot's map units onto the 1024 x 1024 map in public/rift.webp.
const spotOn = ([x, y]: [number, number]) => ({ left: `${(x / 14870) * 100}%`, top: `${(1 - y / 14980) * 100}%` })

/** The Rift with one square on it: where this happened. */
function Spot({ at }: { at: [number, number] }) {
  return (
    <span aria-hidden className="relative block aspect-square overflow-hidden rounded-lg border bg-rift-deep">
      {/* Plain <img>: a decorative local picture next/image would leave as it is (images are unoptimized here). */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/rift.webp" alt="" className="h-full w-full" loading="lazy" />
      <span className="absolute inset-0 bg-[#040c06]/40" />
      <span
        className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[3px] bg-rift-path outline outline-2 outline-[#040c06]"
        style={spotOn(at)}
      />
    </span>
  )
}

const DOUBT = {
  certain: null,
  likely: "Likely, but the game's data can't show it for sure.",
  guess: "A guess: the game's data doesn't show this. You'll know better from the recording.",
}

/** What the coach has to say about one moment. */
export default function MomentNote({ moment: m }: { moment: Moment }) {
  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-gray-700">
      <div className="flow-root">
        {m.spot && (
          <span className="float-right mb-1 ml-4 mt-1 block w-24 sm:w-28">
            <Spot at={m.spot} />
          </span>
        )}
        <p>
          <Rich text={m.what} />
        </p>
        {m.why && (
          <p className="mt-3">
            <span className="font-semibold text-gray-900">Why:</span> <Rich text={m.why} />
          </p>
        )}
      </div>
      {m.instead && (
        <p className="rounded-lg border border-brush/50 bg-brush/10 px-3.5 py-3">
          <span className="font-semibold text-gray-900">Better play:</span> <Rich text={m.instead} />
        </p>
      )}
      {m.next && (
        <p>
          <span className="font-semibold text-gray-900">What it led to:</span> <Rich text={m.next} />
        </p>
      )}
      {(m.evidence?.length > 0 || DOUBT[m.sure]) && (
        <div className="space-y-1 text-sm text-gray-500">
          {m.evidence?.map((e) => (
            <p key={e} className="flex gap-2.5">
              <span aria-hidden className="mt-[0.6em] h-1 w-1 shrink-0 rounded-[1px] bg-gray-400" />
              <span>
                <Rich text={e} />
              </span>
            </p>
          ))}
          {DOUBT[m.sure] && <p>{DOUBT[m.sure]}</p>}
        </div>
      )}
    </div>
  )
}
