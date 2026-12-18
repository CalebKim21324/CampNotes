import Image from "next/image"
import { Check } from "lucide-react"

import { Points } from "@/components/guide-parts"
import { SplashArt } from "@/components/motion"
import { Rich } from "@/components/rich"
import { itemUrl, spellUrl } from "@/lib/champions"
import { crabOptions, opening, pets, rules, smiteStages, type MapRule, type MapVisual, type Rule } from "@/lib/fundamentals"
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

const card = "rounded-xl border bg-paper/70 p-6 backdrop-blur-[2px] sm:p-7"

/** Marks a fundamental that is still a generic draft. Drafts only show in previews, never on the live site. */
export function DraftTag() {
  return (
    <span className="rounded border border-dashed border-gray-400 px-2 py-0.5 text-xs font-medium text-gray-600">
      Draft
    </span>
  )
}

/** Numbered steps down a line; the last one, where they lead, is filled in. */
function Route({ steps }: { steps: string[] }) {
  return (
    <ol className={card}>
      {steps.map((step, i) => {
        const last = i === steps.length - 1
        return (
          <li key={step} className="relative flex gap-4 pb-7 last:pb-0">
            {!last && <span aria-hidden className="absolute bottom-0 left-[15px] top-9 w-0.5 rounded-sm bg-gray-200" />}
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 font-display text-sm font-bold",
                last ? "border-brush bg-brush text-white" : "border-gray-300 bg-paper text-gray-900",
              )}
            >
              {i + 1}
            </span>
            <span className="pt-1 leading-snug text-gray-700">
              <Rich text={step} />
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** One lane from your tower to theirs, with the wave drawn where it sits (0 is your tower, 1 theirs). */
function Lane({ wave, good }: { wave: number; good: boolean }) {
  const tower = "absolute top-1/2 h-6 w-6 -translate-y-1/2 rounded-[5px] border-2 bg-paper"
  return (
    <div aria-hidden className="relative h-6">
      <span className="absolute inset-x-3 top-1/2 h-1.5 -translate-y-1/2 rounded-sm bg-gray-200" />
      <span className={cn(tower, "left-0 border-brush")} />
      <span className={cn(tower, "right-0 border-gray-900")} />
      <span className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-1" style={{ left: `${wave * 100}%` }}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("h-3 w-3 rounded-[3px]", good ? "bg-brush" : "bg-gray-400")} />
        ))}
      </span>
    </div>
  )
}

function Waves({ gank, skip }: { gank: string; skip: string }) {
  const lanes = [
    { label: "Gank", text: gank, wave: 0.32, good: true },
    { label: "Skip", text: skip, wave: 0.84, good: false },
  ]
  return (
    <div className={card}>
      <div className="mb-5 flex justify-between text-xs text-gray-500">
        <span>Your tower</span>
        <span>Their tower</span>
      </div>
      <ul className="space-y-7">
        {lanes.map((l) => (
          <li key={l.label}>
            <Lane wave={l.wave} good={l.good} />
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              <span className={cn("font-semibold", l.good ? "text-brushink" : "text-gray-900")}>{l.label}.</span>{" "}
              <Rich text={l.text} />
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Checklist({ items, otherwise }: { items: string[]; otherwise: string }) {
  return (
    <div className={card}>
      <ul className="space-y-4">
        {items.map((item) => (
          <li key={item} className="flex items-center gap-3.5 leading-snug text-gray-700">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brush text-white">
              <Check aria-hidden className="h-4 w-4" strokeWidth={3} />
            </span>
            <span>
              <Rich text={item} />
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-6 border-t pt-4 text-sm text-gray-500">{otherwise}</p>
    </div>
  )
}

/** What they take, and what you take on the other side, under the monsters, framed like the crab plays. */
function Trade({ theirs, yours }: { theirs: string; yours: string }) {
  const sides = [
    { label: "They take", text: theirs, art: [{ src: "/monsters/dragon.webp", alt: "Dragon", position: "100% 45%" }] },
    {
      label: "You take",
      text: yours,
      art: [
        { src: "/monsters/red-buff.webp", alt: "Red Brambleback", position: "38% 40%" },
        { src: "/monsters/blue-buff.webp", alt: "Blue Sentinel", position: "72% 35%" },
      ],
    },
  ]
  return (
    <ul className="grid grid-cols-2 gap-4">
      {sides.map((side, i) => (
        <li key={side.label}>
          <div className={cn("rounded-xl border-2 bg-paper/60 p-1.5", i ? "border-brush/50" : "border-gray-300")}>
            <div
              role="img"
              aria-label={side.art.map((a) => a.alt).join(" and ")}
              className="relative flex aspect-[4/3] gap-px overflow-hidden rounded-md bg-gray-300"
            >
              {side.art.map((a) => (
                <span key={a.src} className={cn("relative flex-1 overflow-hidden bg-gray-900", !i && "grayscale-[0.6]")}>
                  <SplashArt src={a.src} position={a.position} sizes="(min-width: 1024px) 240px, 50vw" />
                </span>
              ))}
            </div>
          </div>
          <p className={cn("mt-3 text-sm font-semibold", i ? "text-brushink" : "text-gray-500")}>{side.label}</p>
          <p className="mt-0.5 text-sm leading-relaxed text-gray-700">
            <Rich text={side.text} />
          </p>
        </li>
      ))}
    </ul>
  )
}

function SmiteHold({ hold, spend }: { hold: string; spend: string }) {
  const rows = [
    { label: "Hold it", text: hold, ready: true },
    { label: "Spend it", text: spend, ready: false },
  ]
  return (
    <ul className={cn(card, "space-y-5")}>
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-4">
          <span
            className={cn("block h-14 w-14 shrink-0 rounded-lg border-2 p-0.5", r.ready ? "border-brush" : "border-gray-300")}
          >
            <Image
              src={spellUrl("SummonerSmite.png")}
              alt=""
              width={56}
              height={56}
              className={cn("h-full w-full rounded", !r.ready && "opacity-60 grayscale")}
            />
          </span>
          <span className="leading-snug">
            <span className={cn("block font-display font-bold tracking-tight", r.ready ? "text-brushink" : "text-gray-900")}>
              {r.label}
            </span>
            <span className="text-sm text-gray-600">
              <Rich text={r.text} />
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

function MapVisualFor({ visual }: { visual: MapVisual }) {
  switch (visual.kind) {
    case "route":
      return <Route steps={visual.steps} />
    case "waves":
      return <Waves gank={visual.gank} skip={visual.skip} />
    case "checklist":
      return <Checklist items={visual.items} otherwise={visual.otherwise} />
    case "trade":
      return <Trade theirs={visual.theirs} yours={visual.yours} />
    case "smite":
      return <SmiteHold hold={visual.hold} spend={visual.spend} />
  }
}

/** One way to read the map: the rule and its points beside a picture of it. */
export function MapRuleSection({ rule }: { rule: MapRule }) {
  return (
    <section id={rule.id} className="grid scroll-mt-28 gap-10 lg:grid-cols-2 lg:gap-16">
      <div>
        {rule.draft && (
          <div className="mb-3">
            <DraftTag />
          </div>
        )}
        <h3 className="text-2xl sm:text-3xl">{rule.title}</h3>
        <p className="mb-5 mt-4 text-lg leading-snug text-gray-900">
          <Rich text={rule.summary} />
        </p>
        <Points items={rule.points} />
      </div>
      <div className="self-center">
        <MapVisualFor visual={rule.visual} />
      </div>
    </section>
  )
}
