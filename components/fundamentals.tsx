import Image from "next/image"

import { SplashArt } from "@/components/motion"
import { Rich } from "@/components/rich"
import { itemUrl } from "@/lib/champions"
import { crabOptions, opening, pets, rules, smiteStages, type Rule } from "@/lib/fundamentals"
import { cn } from "@/lib/utils"

/** The three jungle pets side by side, each framed in its own in-game color. */
export function Pets() {
  return (
    <ul className="grid divide-y rounded-xl border bg-paper/70 backdrop-blur-[2px] md:grid-cols-3 md:divide-x md:divide-y-0">
      {pets.map((p) => (
        <li key={p.itemId} className="flex gap-5 p-6 md:block md:p-7">
          <span
            className="block h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 p-0.5 md:h-20 md:w-20"
            style={{ borderColor: p.color }}
          >
            <Image src={itemUrl(p.itemId)} alt="" width={80} height={80} className="h-full w-full rounded" />
          </span>
          <div className="md:mt-5">
            <h3 className="text-xl">{p.name}</h3>
            <p className="mt-0.5 font-medium text-gray-900">{p.perk}</p>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              <Rich text={p.effect} />
            </p>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              <span className="font-medium text-gray-900">Good for:</span> <Rich text={p.goodFor} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Just the pets' names and what they give. Most junglers know them already. */
export function PetStrip() {
  return (
    <ul className="grid gap-5 sm:grid-cols-3">
      {pets.map((p) => (
        <li key={p.itemId} className="flex items-center gap-4">
          <span className="block h-14 w-14 shrink-0 rounded-lg border-2 p-0.5" style={{ borderColor: p.color }}>
            <Image src={itemUrl(p.itemId)} alt="" width={56} height={56} className="h-full w-full rounded" />
          </span>
          <span>
            <span className="block font-display font-bold tracking-tight text-gray-900">{p.name}</span>
            <span className="block text-sm text-gray-600">{p.perk}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** Ten squares, one for each tenth of your time: seven on camps, three on lanes. */
export function FarmSplit({ className }: { className?: string }) {
  return (
    <div className={className} role="img" aria-label="Seven tenths of your time farming, three tenths helping lanes">
      <div className="grid grid-cols-10 gap-1.5">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={cn("aspect-square rounded", i < 7 ? "bg-brush" : "border-2 border-gray-900")} />
        ))}
      </div>
      <div className="mt-2 grid grid-cols-10 gap-1.5 text-sm text-gray-600">
        <span className="col-span-7">70% farming</span>
        <span className="col-span-3 whitespace-nowrap">30% lanes</span>
      </div>
    </div>
  )
}

/** Smite damage at each pet stage, drawn to scale. */
export function SmiteStages({ stages = smiteStages, className }: { stages?: typeof smiteStages; className?: string }) {
  const max = Math.max(...stages.map((s) => s.damage))
  return (
    <ul className={cn("space-y-3", className)}>
      {stages.map((s) => (
        <li key={s.damage}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="font-display text-lg font-bold tabular-nums tracking-tight text-gray-900">
              {s.damage.toLocaleString("en-US")}
            </span>
            <span className="text-gray-600">{s.treats ? `${s.treats} treats` : "From the start"}</span>
          </div>
          <span
            className={cn("mt-1 block h-2.5 rounded-sm", s.damage === 1000 ? "bg-brush" : "bg-gray-300")}
            style={{ width: `${(s.damage / max) * 100}%` }}
          />
        </li>
      ))}
    </ul>
  )
}

const END = 420
const at = (seconds: number) => `${(seconds / END) * 100}%`
const clears = [
  { name: "First clear", from: 55, to: 190 },
  { name: "Second clear", from: 205, to: 330 },
]
// Where each label sits, so the three close together at the end don't collide.
const PLACE: Record<number, string> = {
  55: "bottom-[calc(50%+1.25rem)] border-l pl-3 pb-6",
  175: "top-[calc(50%+1.25rem)] border-l pl-3 pt-6",
  300: "bottom-[calc(50%+1.25rem)] -translate-x-full border-r pr-3 pb-6 text-right",
  330: "top-[calc(50%+1.25rem)] border-l pl-3 pt-6",
  345: "bottom-[calc(50%+1.25rem)] border-l pl-3 pb-6",
}

/** The first six minutes on a game clock. A list on small screens. */
export function OpeningTimeline() {
  return (
    <div className="rounded-xl border bg-paper/70 p-6 backdrop-blur-[2px] lg:px-8 lg:py-4">
      <ol className="space-y-5 lg:hidden">
        {opening.map((m) => (
          <li key={m.at} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4">
            <span className="font-medium tabular-nums text-brushink">{m.time}</span>
            <span>
              <span className="block font-medium text-gray-900">{m.title}</span>
              <span className="block text-sm text-gray-600">
                <Rich text={m.detail} />
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="relative hidden h-[320px] lg:block">
        <div className="absolute inset-x-0 top-1/2 h-10 -translate-y-1/2 rounded-lg bg-gray-100" aria-hidden="true">
          {clears.map((c) => (
            <span
              key={c.name}
              className="absolute inset-y-0 flex items-center rounded-lg bg-brush/25 px-4 text-sm font-medium text-gray-900"
              style={{ left: at(c.from), width: at(c.to - c.from) }}
            >
              {c.name}
            </span>
          ))}
        </div>
        <ol>
          {opening.map((m) => (
            <li key={m.at} className={cn("absolute w-44 border-gray-400", PLACE[m.at])} style={{ left: at(m.at) }}>
              <span className="block text-sm font-medium tabular-nums text-brushink">{m.time}</span>
              <span className="block font-display font-bold tracking-tight text-gray-900">{m.title}</span>
              <span className="mt-0.5 block text-sm leading-snug text-gray-600">
                <Rich text={m.detail} />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

/** Title and text of one rule. */
export function RuleText({ rule, full, className }: { rule: Rule; full?: boolean; className?: string }) {
  return (
    <div className={cn("space-y-4 leading-relaxed text-gray-700", className)}>
      {[...rule.body, ...((full && rule.more) || [])].map((p) => (
        <p key={p}>
          <Rich text={p} />
        </p>
      ))}
    </div>
  )
}

/** The three ways to play the second crab, each under the monster it's about, framed like the guide cards. */
export function CrabOptions() {
  return (
    <ul className="grid gap-x-6 gap-y-10 md:grid-cols-3">
      {crabOptions.map((o) => (
        <li key={o.title}>
          <div className="rounded-xl border-2 border-brush/50 bg-paper/60 p-1.5">
            <div
              role="img"
              aria-label={o.art.map((a) => a.alt).join(" and ")}
              className="relative flex aspect-[16/10] gap-px overflow-hidden rounded-md border border-brush/40 bg-brush/40"
            >
              {o.art.map((a) => (
                <span key={a.src} className="relative flex-1 overflow-hidden bg-gray-900">
                  <SplashArt src={a.src} position={a.position} sizes="(min-width: 768px) 340px, 100vw" />
                </span>
              ))}
            </div>
          </div>
          <h4 className="mt-4 font-display text-xl font-bold tracking-tight text-gray-900">{o.title}</h4>
          <p className="mt-1.5 leading-relaxed text-gray-600">
            <Rich text={o.when} />
          </p>
        </li>
      ))}
    </ul>
  )
}

const VISUALS: Record<Rule["id"], React.ReactNode> = {
  farm: <FarmSplit />,
  "second-crab": (
    <div className="flex items-center gap-5">
      <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg border-2 border-brush font-display text-6xl font-bold text-gray-900">
        6
      </span>
      <span className="text-gray-600">
        Second crab at
        <span className="block font-display text-3xl font-bold tabular-nums tracking-tight text-gray-900">about 5:45</span>
      </span>
    </div>
  ),
  smite: <SmiteStages stages={smiteStages.slice(0, 2)} />,
}

/** The three rules, one per row. */
export function Rules() {
  return (
    <ul className="divide-y">
      {rules.map((r) => (
        <li key={r.id} className="py-10 first:pt-0 last:pb-0">
          <div className="grid gap-x-16 gap-y-7 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="md:pt-1.5">{VISUALS[r.id]}</div>
            <div>
              <h3 className="text-2xl">{r.title}</h3>
              <RuleText rule={r} className="mt-3" />
            </div>
          </div>
          {r.id === "second-crab" && (
            <div className="mt-9">
              <CrabOptions />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
