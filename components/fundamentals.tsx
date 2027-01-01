import Image from "next/image"
import { ArrowLeftRight, Check, Play, TriangleAlert, X } from "lucide-react"

import { Points, Steps } from "@/components/guide-parts"
import { Monster } from "@/components/monster/monster"
import { SplashArt } from "@/components/motion"
import PhoneMore from "@/components/phone-more"
import Portrait from "@/components/portrait"
import { Rich } from "@/components/rich"
import { getChampion, itemUrl, portraitUrl, spellUrl } from "@/lib/champions"
import {
  crabOptions,
  firstCamp,
  opening,
  pets,
  smiteStages,
  type ChampionGroup,
  type ClockEvent,
  type MapRule,
  type Rule,
  type Start,
} from "@/lib/fundamentals"
import { cn } from "@/lib/utils"

/** The three jungle pets side by side, each framed in its own in-game color. */
export function Pets() {
  return (
    <ul className="grid divide-y rounded-xl border bg-paper/70 backdrop-blur-[2px] md:grid-cols-3 md:divide-x md:divide-y-0">
      {pets.map((p) => (
        <li key={p.itemId} className="flex gap-4 p-5 md:block md:p-7">
          <span
            className="block h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 p-0.5 md:h-16 md:w-16"
            style={{ borderColor: p.color }}
          >
            <Image src={itemUrl(p.itemId)} alt="" width={80} height={80} className="h-full w-full rounded" />
          </span>
          <div className="md:mt-5">
            <h3 className="text-base sm:text-lg">{p.name}</h3>
            <p className="text-sm font-medium text-gray-900">{p.perk}</p>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              <Rich text={p.effect} />
            </p>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              <span className="font-medium text-gray-900">Good for:</span> <Rich text={p.goodFor} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Just the pets' names and what they give. Most junglers know them already. */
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
            <span className="font-display text-lg font-semibold tabular-nums tracking-tight text-gray-900">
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
    <div className="rounded-xl border bg-paper/70 p-5 backdrop-blur-[2px] lg:px-8 lg:py-4">
      <ol className="space-y-4 lg:hidden">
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
              <span className="block font-display font-semibold tracking-tight text-gray-900">{m.title}</span>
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
    <ul className="grid gap-x-6 gap-y-7 md:grid-cols-3">
      {crabOptions.map((o) => (
        <li key={o.title}>
          <div className="rounded-xl border-2 border-brush/50 bg-paper/60 p-1.5">
            <div
              role="img"
              aria-label={o.art.map((a) => a.alt).join(" and ")}
              className="relative flex aspect-[2/1] gap-px md:aspect-[16/10] overflow-hidden rounded-md border border-brush/40 bg-brush/40"
            >
              {o.art.map((a) => (
                <span key={a.src} className="relative flex-1 overflow-hidden bg-gray-900">
                  <SplashArt src={a.src} position={a.position} sizes="(min-width: 768px) 340px, 100vw" />
                </span>
              ))}
            </div>
          </div>
          <h4 className="mt-3 font-display text-base font-semibold tracking-tight text-gray-900">{o.title}</h4>
          <p className="mt-1 leading-relaxed text-gray-600">
            <Rich text={o.when} />
          </p>
        </li>
      ))}
    </ul>
  )
}

const card = "rounded-xl border bg-paper/70 backdrop-blur-[2px]"
const pad = "p-5 sm:p-7"

/** Marks a fundamental that is still a generic draft. Drafts only show in previews, never on the live site. */
export function DraftTag() {
  return (
    <span className="rounded border border-dashed border-gray-400 px-2 py-0.5 font-sans text-xs font-medium text-gray-600">
      Draft
    </span>
  )
}

/** A section's number within its part, like "03", and a Draft mark while it is one. */
export function SectionNumber({ n, draft }: { n: number; draft?: boolean }) {
  return (
    <p className="mb-2 flex items-center gap-3 font-display text-sm font-semibold tabular-nums tracking-tight text-brushink">
      {String(n).padStart(2, "0")}
      {draft && <DraftTag />}
    </p>
  )
}

function RuleHeader({ rule, n, className }: { rule: MapRule; n: number; className?: string }) {
  return (
    <div className={className}>
      <SectionNumber n={n} draft={rule.draft} />
      <h3 className="text-lg sm:text-xl">{rule.title}</h3>
      <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-gray-700">
        <Rich text={rule.summary} />
      </p>
    </div>
  )
}

/** Short points side by side, for a row under a wide picture. */
function PointRow({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn("grid gap-x-8 gap-y-4 leading-relaxed text-gray-700", className)}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-brush" />
          <span>
            <Rich text={item} />
          </span>
        </li>
      ))}
    </ul>
  )
}

// Pixels on the 1024 x 1024 map in public/rift.webp, seen from blue side. The map is point-symmetric, so red side's
// raptors sit opposite blue side's (data/rift-routes.json), and the ward goes right on them.
const WARD: [number, number] = [1024 - 479, 1024 - 654]
const VISION = 150

/** The Rift from blue side, darkened except where a ward on their raptors sees. */
function WardMap() {
  return (
    <div className="rounded-xl border-2 border-brush/50 bg-paper/60 p-1.5">
      <WardView className="rift-whole aspect-square rounded-md" />
    </div>
  )
}

/** The ward map's picture; `box` crops it to a part of the map. */
export function WardView({ box = "0 0 1024 1024", className }: { box?: string; className?: string }) {
  const [wx, wy] = WARD
  return (
    <svg
      viewBox={box}
      preserveAspectRatio="xMidYMid slice"
      className={cn("block w-full select-none", className)}
      role="img"
      aria-label="Summoner's Rift with a ward on the enemy raptors, lighting up the camp and the paths around it."
    >
      <defs>
        <radialGradient id="ward-light">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.7" stopColor="#000" stopOpacity="0.85" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <mask id="ward-fog" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
          <rect width="1024" height="1024" fill="#fff" />
          <circle cx={wx} cy={wy} r={VISION * 1.25} fill="url(#ward-light)" />
        </mask>
      </defs>
      <image href="/rift.webp" width="1024" height="1024" />
      <rect width="1024" height="1024" fill="#040c06" opacity="0.62" mask="url(#ward-fog)" />
      <circle cx={wx} cy={wy} r={VISION} fill="none" stroke="#e4f5c4" strokeOpacity="0.6" strokeWidth="3" strokeDasharray="4 12" />
      <g transform={`translate(${wx} ${wy})`}>
        <rect x="-22" y="-22" width="44" height="44" rx="6" transform="rotate(45)" className="rift-pulse fill-rift-path" />
        <rect x="-15" y="-15" width="30" height="30" rx="4" transform="rotate(45)" className="fill-rift-path" stroke="#040c06" strokeWidth="3" />
        <text x="0" y="-44" textAnchor="middle" className="rift-label">
          Their raptors
        </text>
      </g>
    </svg>
  )
}

/** One lane from your tower to theirs, with the wave drawn where it sits (0 is your tower, 1 theirs). */
function Lane({ wave, good }: { wave: number; good: boolean }) {
  const tower = "absolute top-1/2 h-7 w-7 -translate-y-1/2 rounded-md border-2 bg-paper"
  return (
    <div aria-hidden className="relative h-7">
      <span className="absolute inset-x-3 top-1/2 h-1.5 -translate-y-1/2 rounded-sm bg-gray-200" />
      <span className={cn(tower, "left-0 border-brush")} />
      <span className={cn(tower, "right-0 border-gray-900")} />
      <span className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-1" style={{ left: `${wave * 100}%` }}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn("h-3.5 w-3.5 rounded-[3px]", good ? "bg-brush" : "bg-gray-400")} />
        ))}
      </span>
    </div>
  )
}

/** A check, a cross, or, for real danger, a red warning sign. */
function Mark({ good, danger }: { good: boolean; danger?: boolean }) {
  const Icon = good ? Check : danger ? TriangleAlert : X
  return (
    <span
      className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
        good ? "bg-brushink text-paper" : danger ? "bg-danger text-white" : "border-2 border-gray-300 text-gray-500",
      )}
    >
      <Icon aria-hidden className="h-4 w-4" strokeWidth={good || !danger ? 3 : 2.5} />
    </span>
  )
}

/** Numbered steps down a line; the last one, where they lead, is filled in. */
function Route({ steps }: { steps: string[] }) {
  return (
    <ol>
      {steps.map((step, i) => {
        const last = i === steps.length - 1
        return (
          <li key={step} className="relative flex gap-4 pb-5 last:pb-0">
            {!last && <span aria-hidden className="absolute bottom-0 left-[15px] top-9 w-0.5 rounded-sm bg-gray-200" />}
            <span
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-2 font-display text-sm font-semibold",
                last ? "border-brushink bg-brushink text-paper" : "border-gray-300 bg-paper text-gray-900",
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

/** Monster art filling its frame, with a caption over the bottom like the S tier cards. */
function ArtPanel({ art, label, text, ours }: { art: { src: string; alt: string; position: string }[]; label: string; text: string; ours?: boolean }) {
  return (
    <div className={cn("rounded-xl border-2 bg-paper/60 p-1.5", ours ? "border-brush/60" : "border-gray-300")}>
      <div
        role="img"
        aria-label={`${label}: ${text}`}
        className="relative flex aspect-[16/9] gap-px overflow-hidden rounded-md bg-gray-900 sm:aspect-[4/3]"
      >
        {art.map((a) => (
          <span key={a.src} className={cn("relative flex-1 overflow-hidden", !ours && "grayscale-[0.5]")}>
            <SplashArt src={a.src} position={a.position} sizes="(min-width: 1024px) 440px, (min-width: 640px) 50vw, 100vw" />
          </span>
        ))}
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-4 pt-16 sm:p-5 sm:pt-20">
          <span className={cn("block text-sm font-semibold", ours ? "text-[#b5e08f]" : "text-white/70")}>{label}</span>
          <span className="mt-0.5 block font-display text-lg font-semibold leading-snug tracking-tight text-white sm:text-xl">{text}</span>
        </span>
      </div>
    </div>
  )
}

/** The monster a tip is about, across the top of its card. */
function Picture({ alt, className, children }: { alt: string; className: string; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={alt} className={cn("relative overflow-hidden bg-[#0b100d]", className)}>
      {children}
    </div>
  )
}

/** One way to read the map. Each kind gets its own layout. */
export function MapRuleSection({ rule, n }: { rule: MapRule; n: number }) {
  switch (rule.kind) {
    case "ward":
      return (
        <section id={rule.id} className="grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <div className="lg:order-2">
            <RuleHeader rule={rule} n={n} className="sm:mb-6" />
            <PhoneMore label="How to track them">
              <div className="max-sm:pt-5">
                <Points items={rule.points} />
              </div>
            </PhoneMore>
          </div>
          <div className="mx-auto w-full max-w-md lg:order-1 lg:max-w-none">
            <WardMap />
          </div>
        </section>
      )

    case "waves":
      return (
        <section id={rule.id}>
          <RuleHeader rule={rule} n={n} className="mb-6 sm:mb-8" />
          <div className={cn(card, "divide-y")}>
            {[
              { label: "Gank", text: rule.gank, wave: 0.3, good: true },
              { label: "Skip", text: rule.skip, wave: 0.76, good: false },
            ].map((l) => (
              <div key={l.label} className={cn(pad, "grid items-center gap-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:gap-12")}>
                <div>
                  <div className="mb-3 flex justify-between text-xs text-gray-500">
                    <span>Your tower</span>
                    <span>Their tower</span>
                  </div>
                  <Lane wave={l.wave} good={l.good} />
                </div>
                <p className="flex gap-3.5 leading-relaxed text-gray-700">
                  <Mark good={l.good} />
                  <span>
                    <span className={cn("font-semibold", l.good ? "text-brushink" : "text-gray-900")}>{l.label}.</span>{" "}
                    <Rich text={l.text} />
                  </span>
                </p>
              </div>
            ))}
          </div>
          <PhoneMore label="What else a gank needs">
            <PointRow items={rule.tips} className="mt-5 sm:mt-8 md:grid-cols-2" />
          </PhoneMore>
        </section>
      )

    case "checks":
      return (
        <section id={rule.id}>
          <RuleHeader rule={rule} n={n} className="mb-6 sm:mb-8" />
          <ol className="grid gap-2.5 sm:gap-4 md:grid-cols-3">
            {rule.checks.map((c) => (
              <li key={c.title} className={cn(card, "flex gap-3.5 p-4 md:block md:p-7")}>
                <Mark good />
                <div className="md:mt-4">
                  <p className="font-display text-base font-semibold leading-snug tracking-tight text-gray-900 sm:text-lg">{c.title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-gray-600 md:mt-1.5">
                    <Rich text={c.text} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className={cn(card, "mt-2.5 overflow-hidden sm:mt-4 sm:flex sm:items-stretch")}>
            <div className="flex h-28 gap-px sm:h-auto sm:w-72 sm:shrink-0">
              <Picture alt="Red Brambleback" className="flex-1">
                <SplashArt src="/monsters/red-buff.webp" position="50% 50%" sizes="420px" />
              </Picture>
              <Picture alt="Blue Sentinel" className="flex-1">
                <SplashArt src="/monsters/blue-buff.webp" position="50% 50%" sizes="420px" />
              </Picture>
            </div>
            <div className={cn(pad, "sm:py-8")}>
              <span className="font-display text-2xl font-semibold tabular-nums tracking-tight text-brushink sm:text-3xl">{rule.timer.time}</span>
              <p className="mt-1 leading-relaxed text-gray-700">
                <Rich text={rule.timer.text} />
              </p>
            </div>
          </div>
        </section>
      )

    case "plan":
      return (
        <section id={rule.id}>
          <RuleHeader rule={rule} n={n} className="mb-6 sm:mb-8" />
          <div className={cn(card, "overflow-hidden")}>
            {rule.id === "baron" && (
              <div className="relative">
                <Picture alt="Baron Nashor" className="h-52 sm:h-72 lg:h-[340px]">
                  <Monster name="baron" className="object-[96%_18%]" sizes="(min-width: 1024px) 832px, (min-width: 480px) 100vw, 480px" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent to-50% sm:bg-gradient-to-r sm:from-black/60 sm:via-black/20 sm:to-60%" />
                </Picture>
                {/* What to know about it, in the empty half of the picture. On phones only the name fits there. */}
                <div className="sm:absolute sm:inset-y-0 sm:left-0 sm:flex sm:flex-col sm:justify-center sm:p-8 lg:p-10">
                  <p className="font-display text-xl font-semibold leading-none tracking-tight text-white max-sm:absolute max-sm:left-5 max-sm:top-52 max-sm:-translate-y-[calc(100%+1rem)] sm:text-3xl lg:text-4xl">
                    Baron Nashor
                  </p>
                  <dl className="text-sm max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-3 max-sm:border-b max-sm:px-5 max-sm:py-4 sm:mt-6 sm:grid sm:grid-cols-[auto_auto] sm:justify-start sm:gap-x-6 sm:gap-y-2">
                    {rule.timers?.map(([what, time]) => (
                      <div key={what} className="sm:contents">
                        <dt className="text-gray-600 max-sm:text-[13px] sm:text-white/70">{what}</dt>
                        <dd className="font-semibold tabular-nums text-gray-900 max-sm:mt-0.5 sm:text-white">{time}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            )}
            <div className="grid divide-y md:grid-cols-2 md:divide-x md:divide-y-0">
              <div className={pad}>
                <p className="mb-4 text-sm font-semibold text-brushink">Do</p>
                <Route steps={rule.steps} />
              </div>
              <div className={pad}>
                <p className="mb-4 text-sm font-semibold text-gray-900">Avoid</p>
                <ul className="space-y-4">
                  {rule.avoid.map((a) => (
                    <li key={a} className="flex gap-4 leading-snug text-gray-700">
                      <Mark good={false} />
                      <span className="pt-0.5">
                        <Rich text={a} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )

    case "trade":
      return (
        <section id={rule.id}>
          <RuleHeader rule={rule} n={n} className="mb-6 sm:mb-8" />
          <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-5">
            <ArtPanel art={[{ src: "/monsters/drake.webp", alt: "Infernal Drake", position: "42% 50%" }]} label="They take" text={rule.theirs} />
            <span className="flex h-9 w-9 items-center justify-center justify-self-center rounded-md border bg-paper text-gray-700 sm:h-11 sm:w-11">
              <ArrowLeftRight aria-hidden className="h-4 w-4 rotate-90 sm:h-5 sm:w-5 sm:rotate-0" />
            </span>
            <ArtPanel
              art={[
                { src: "/monsters/red-buff.webp", alt: "Red Brambleback", position: "50% 50%" },
                { src: "/monsters/blue-buff.webp", alt: "Blue Sentinel", position: "50% 50%" },
              ]}
              label="You take"
              text={rule.yours}
              ours
            />
          </div>
          <PhoneMore label="How to make the trade">
            <PointRow items={rule.points} className="mt-5 sm:mt-8 md:grid-cols-3" />
          </PhoneMore>
        </section>
      )

    case "smite":
      return (
        <section id={rule.id}>
          <RuleHeader rule={rule} n={n} className="mb-6 sm:mb-8" />
          <div className="grid gap-2.5 sm:gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className={cn(card, "overflow-hidden")}>
              <Picture alt="Elder Dragon" className="h-44 sm:h-56">
                <Monster name="elder" className="object-[50%_50%]" sizes="(min-width: 1024px) 480px, 100vw" />
              </Picture>
              <div className={pad}>
                <p className="font-display text-base font-semibold tracking-tight text-gray-900 sm:text-lg">Press it last</p>
                <div className="relative mb-3 mt-10" aria-hidden>
                  <span className="absolute bottom-full left-[30%] mb-2 -translate-x-1/2 whitespace-nowrap text-xs font-semibold text-brushink">
                    Your Smite
                  </span>
                  <div className="h-5 overflow-hidden rounded-md bg-gray-200">
                    <div className="h-full w-[24%] bg-brush" />
                  </div>
                  <span className="absolute -bottom-1.5 -top-1.5 left-[30%] w-0.5 -translate-x-1/2 rounded-sm bg-gray-900" />
                </div>
                <p className="text-xs text-gray-500">Monster health</p>
                <p className="mt-5 leading-relaxed text-gray-700">
                  <Rich text={rule.last} />
                </p>
              </div>
            </div>
            <ul className="grid gap-2.5 sm:gap-4">
              {[
                { label: "Hold it", text: rule.hold, ready: true },
                { label: "Spend it", text: rule.spend, ready: false },
              ].map((r) => (
                <li key={r.label} className={cn(card, pad, "flex items-center gap-4")}>
                  <span className={cn("block h-12 w-12 shrink-0 rounded-lg border-2 p-0.5", r.ready ? "border-brush" : "border-gray-300")}>
                    <Image
                      src={spellUrl("SummonerSmite.png")}
                      alt=""
                      width={56}
                      height={56}
                      className={cn("h-full w-full rounded", !r.ready && "opacity-60 grayscale")}
                    />
                  </span>
                  <span className="leading-snug">
                    <span className={cn("block font-display text-base font-semibold tracking-tight", r.ready ? "text-brushink" : "text-gray-900")}>
                      {r.label}
                    </span>
                    <span className="text-sm text-gray-600">
                      <Rich text={r.text} />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )
  }
}

/** Champions in a row, portrait over name. */
function ChampionRow({ ids, danger, compact, buys }: { ids: string[]; danger?: boolean; compact?: boolean; buys?: ChampionGroup["buys"] }) {
  return (
    <ul className={cn("flex flex-wrap", compact ? "gap-2" : "gap-3")}>
      {ids.map((id) => {
        const buy = buys?.find((b) => b.champions.includes(id))
        return (
          <li key={id} className={cn("flex flex-col items-center gap-1.5 text-center", compact ? "w-12" : "w-14")}>
            <span className="relative">
              <Portrait id={id} size={compact ? 42 : 48} className={cn(danger && "rounded-[6px] ring-2 ring-danger ring-offset-2 ring-offset-paper")} />
              {buy && (
                <span className="absolute -bottom-1.5 -right-1.5 overflow-hidden rounded-[4px] ring-2 ring-paper" title={buy.name}>
                  <Image src={itemUrl(buy.item)} alt={buy.name} width={20} height={20} className="block scale-[1.14]" />
                </span>
              )}
            </span>
            <span className="text-xs leading-tight text-gray-700">{getChampion(id)?.name ?? id}</span>
          </li>
        )
      })}
    </ul>
  )
}

function Group({ group, danger, compact }: { group: ChampionGroup; danger?: boolean; compact?: boolean }) {
  return (
    <div>
      <p className={cn("font-display text-base font-semibold tracking-tight sm:text-lg", danger ? "text-dangerink" : "text-gray-900")}>{group.label}</p>
      <p className="mb-3 mt-1 text-sm leading-relaxed text-gray-600 sm:mb-4">
        <Rich text={group.text} />
      </p>
      {group.buys && (
        <ul className="-mt-1 mb-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-gray-900">
          {group.buys.map((b) => (
            <li key={b.item} className="flex items-center gap-2">
              <span className="overflow-hidden rounded-[4px]">
                <Image src={itemUrl(b.item)} alt="" width={22} height={22} className="block scale-[1.14]" />
              </span>
              {b.name}
            </li>
          ))}
        </ul>
      )}
      <ChampionRow ids={group.ids} danger={danger} compact={compact} buys={group.buys} />
    </div>
  )
}

function Checks({ good, danger, items }: { good: boolean; danger?: boolean; items: string[] }) {
  return (
    <ul className={cn("space-y-3.5", danger && "risk")}>
      {items.map((item) => (
        <li key={item} className="flex gap-3.5 leading-snug text-gray-700">
          <Mark good={good} danger={danger} />
          <span className="pt-0.5">
            <Rich text={item} />
          </span>
        </li>
      ))}
    </ul>
  )
}

function StartCard({ start }: { start: Start }) {
  return (
    <li className={cn(card, "overflow-hidden", start.standard && "border-brush/60")}>
      <div role="img" aria-label={start.art.map((a) => a.alt).join(" and ")} className="relative flex aspect-[16/7] gap-px bg-gray-900">
        {start.art.map((a) => (
          <span key={a.src} className="relative flex-1 overflow-hidden">
            <SplashArt src={a.src} position={a.position} sizes="(min-width: 768px) 520px, 100vw" />
          </span>
        ))}
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 pt-12 sm:p-5">
          {start.standard && <span className="mb-1 block text-xs font-semibold text-[#b5e08f]">The default</span>}
          <span className="block font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">{start.name}</span>
          <span className="block text-sm text-white/75">{start.camp}</span>
        </span>
      </div>
      <div className={cn(pad, "space-y-6")}>
        <div className="space-y-5">
          {start.routes.map((r) => (
            <div key={r.steps.join()}>
              {r.when && (
                <p className="mb-2.5 leading-snug text-gray-700">
                  <Rich text={r.when} />
                </p>
              )}
              <Steps steps={r.steps} />
            </div>
          ))}
        </div>
        <PhoneMore label="Upsides and downsides">
          <div className="space-y-6 max-sm:pt-5">
            <Checks good items={start.good} />
            <Checks good={false} items={start.bad} />
            {start.danger && <Checks good={false} danger items={start.danger} />}
          </div>
        </PhoneMore>
      </div>
    </li>
  )
}

const subhead = "font-display text-base font-semibold tracking-tight text-gray-900 sm:text-lg"

// The example on public/rift.webp, drawn from blue side as always (see WARD). You're red side, so your raptors are the
// top-side camp; you're at the bot scuttle, their jungler at the top one, and the fight is where the river meets bot lane.
const YOU: [number, number] = [723, 671]
const THEM: [number, number] = [303, 368]
const RAPTORS: [number, number] = [1024 - 479, 1024 - 654]
const FIGHT: [number, number] = [905, 865]
const ROUTES = {
  back: "M 706 628 Q 612 522 556 414",
  gank: "M 748 696 Q 820 760 868 828",
  steal: "M 346 362 Q 430 328 500 362",
}

/** A champion's portrait on the map, framed in its side's color. */
function MapChampion({ id, at: [x, y], className }: { id: string; at: [number, number]; className: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={`map-${id}`}>
        <rect x="-40" y="-40" width="80" height="80" rx="10" />
      </clipPath>
      <image href={portraitUrl(id)} x="-46" y="-46" width="92" height="92" clipPath={`url(#map-${id})`} />
      <rect x="-40" y="-40" width="80" height="80" rx="10" fill="none" strokeWidth="6" className={className} />
    </g>
  )
}

/** A numbered choice on a route, matching the cards under the map. */
function MapBadge({ n, at: [x, y], className, textClass }: { n: number; at: [number, number]; className: string; textClass: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-23" y="-23" width="46" height="46" rx="8" className={className} stroke="#040c06" strokeWidth="3" />
      <text y="10" textAnchor="middle" className={textClass} style={{ font: "700 28px var(--font-body), sans-serif" }}>
        {n}
      </text>
    </g>
  )
}

/** The moment it goes wrong: you at bot scuttle, your raptors about to respawn, a fight below, their jungler coming. */
function ExampleMap() {
  const { you, them } = firstCamp.scenario
  return (
    <div className="rounded-xl border-2 border-gray-300 bg-paper/60 p-1.5">
      {/* Zoomed in on the middle of the map and bot lane, where this plays out. */}
      <svg
        viewBox="224 200 800 800"
        className="block aspect-square w-full select-none rounded-md"
        role="img"
        aria-label="Summoner's Rift, you on red side: you at the bottom scuttle, with one long route up to your raptors on the top side and one short route down to a fight in bot lane. Their jungler, at the top scuttle, walks straight into your raptors."
      >
        <defs>
          {[
            ["back", "fill-rift-path"],
            ["gank", "fill-brush"],
            ["steal", "fill-danger"],
          ].map(([id, fill]) => (
            <marker key={id} id={`arrow-${id}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className={fill} />
            </marker>
          ))}
        </defs>
        <image href="/rift.webp" width="1024" height="1024" />
        <rect width="1024" height="1024" fill="#040c06" opacity="0.4" />

        <path d={ROUTES.steal} fill="none" strokeWidth="7" strokeDasharray="16 12" className="stroke-danger" markerEnd="url(#arrow-steal)" />
        <path d={ROUTES.back} fill="none" strokeWidth="7" strokeDasharray="2 14" strokeLinecap="round" className="stroke-rift-path" markerEnd="url(#arrow-back)" />
        <path d={ROUTES.gank} fill="none" strokeWidth="8" className="stroke-brush" markerEnd="url(#arrow-gank)" />

        {/* Your raptors, empty and counting down. */}
        <g transform={`translate(${RAPTORS[0]} ${RAPTORS[1]})`}>
          <rect x="-34" y="-34" width="68" height="68" rx="10" fill="#040c06" fillOpacity="0.7" stroke="#e4f5c4" strokeWidth="4" strokeDasharray="10 7" />
          <text y="9" textAnchor="middle" fill="#fff" style={{ font: "600 24px var(--font-body), sans-serif" }}>
            3:30
          </text>
          <text y="-52" textAnchor="middle" className="rift-label">
            Your raptors
          </text>
        </g>

        {/* The fight in bot lane. */}
        <g transform={`translate(${FIGHT[0]} ${FIGHT[1]})`}>
          <rect x="-36" y="-36" width="72" height="72" rx="12" className="rift-pulse fill-danger" />
          <rect x="-30" y="-30" width="60" height="60" rx="10" className="fill-danger" stroke="#040c06" strokeWidth="3" />
          <g transform="translate(-21 -21) scale(1.75)" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5" />
            <line x1="13" x2="19" y1="19" y2="13" />
            <line x1="16" x2="20" y1="16" y2="20" />
            <line x1="19" x2="21" y1="21" y2="19" />
            <polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5" />
            <line x1="5" x2="9" y1="14" y2="18" />
            <line x1="7" x2="4" y1="17" y2="20" />
            <line x1="3" x2="5" y1="19" y2="21" />
          </g>
          <text y="78" textAnchor="middle" className="rift-label">
            Fight
          </text>
        </g>

        <MapChampion id={them} at={THEM} className="stroke-danger" />
        <text x={THEM[0] - 44} y={THEM[1] + 78} className="rift-label">
          Their jungler
        </text>
        <MapChampion id={you} at={YOU} className="stroke-brush" />
        <text x={YOU[0] + 58} y={YOU[1] + 11} className="rift-label">
          You
        </text>

        <MapBadge n={1} at={[622, 522]} className="fill-rift-path" textClass="fill-[#040c06]" />
        <MapBadge n={2} at={[814, 762]} className="fill-brush" textClass="fill-white" />
      </svg>
    </div>
  )
}

/** The game clock down to the moment you have to choose. */
function Clock({ events }: { events: ClockEvent[] }) {
  return (
    <ol className="space-y-4 border-l-2 border-gray-200 pl-6 sm:space-y-6">
      {events.map((e) => (
        <li key={e.time} className="relative">
          <span
            aria-hidden
            className={cn("absolute -left-[1.95rem] top-1.5 h-3 w-3 rounded-[3px] ring-4 ring-paper", e.alert ? "bg-danger" : "bg-gray-400")}
          />
          <span className={cn("text-sm font-semibold tabular-nums", e.alert ? "text-dangerink" : "text-brushink")}>{e.time}</span>
          <p className="font-display text-base font-semibold tracking-tight text-gray-900 sm:text-lg">{e.title}</p>
          <p className="mt-0.5 leading-snug text-gray-700">
            <Rich text={e.text} />
          </p>
        </li>
      ))}
    </ol>
  )
}

/** A numbered choice, matching its badge on the map. */
function Choice({ n, label, filled, children }: { n: number; label: string; filled?: boolean; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border bg-paper/60 p-4 sm:p-5">
      <p className="mb-3 flex items-center gap-2.5 font-semibold text-gray-900">
        <span
          className={cn(
            "flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold",
            filled ? "bg-brushink text-paper" : "bg-[#e4f5c4] text-[#040c06]",
          )}
        >
          {n}
        </span>
        {label}
      </p>
      {children}
    </div>
  )
}

/** Caleb's example of the raptor start's real cost: you can't answer when a lane needs you. */
function RealGame() {
  const { scenario } = firstCamp
  const last = scenario.clock[scenario.clock.length - 1]
  return (
    <div id="raptor-example" className={cn(card, "mt-9 scroll-mt-28 overflow-hidden sm:mt-14")}>
      <div className="flex items-center justify-between border-b px-5 py-3 sm:px-7">
        <span className="flex items-center gap-2 text-sm font-semibold text-brushink">
          <Play aria-hidden className="h-3.5 w-3.5 fill-current" />A real game
        </span>
        <span className="rounded-md bg-gray-900 px-2 py-0.5 text-sm font-semibold tabular-nums text-paper">{last.time}</span>
      </div>
      <div className={pad}>
        <h4 className={subhead}>{scenario.title}</h4>
        <p className="mt-2 max-w-2xl leading-relaxed text-gray-700">
          <Rich text={scenario.setup} />
        </p>
        <div className="mt-5 grid items-center gap-6 sm:mt-7 sm:gap-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <ExampleMap />
          <Clock events={scenario.clock} />
        </div>

        <p className="mt-7 font-display text-base font-semibold tracking-tight text-gray-900 sm:mt-10 sm:text-lg">What do you do?</p>
        <div className="mt-3 grid items-start gap-2.5 sm:mt-4 sm:gap-4 md:grid-cols-2">
          <Choice n={1} label="Go back to raptors">
            <p className="flex gap-3.5 leading-snug text-gray-700">
              <Mark good={false} />
              <span className="pt-0.5">
                <Rich text={scenario.stay} />
              </span>
            </p>
          </Choice>
          <Choice n={2} label="Gank bot" filled>
            <dl className="space-y-4">
              {[
                { label: "Best case", text: scenario.best, danger: false },
                { label: "Worst case", text: scenario.worst, danger: true },
              ].map((o) => (
                <div key={o.label} className={cn("flex gap-3.5", o.danger && "risk")}>
                  <Mark good={false} danger={o.danger} />
                  <div className="leading-snug">
                    <dt className={cn("font-semibold", o.danger ? "text-dangerink" : "text-gray-900")}>{o.label}</dt>
                    <dd className="mt-0.5 text-gray-700">
                      <Rich text={o.text} />
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </Choice>
        </div>
      </div>
      <p className="flex gap-3.5 border-t bg-brush/10 px-5 py-4 sm:py-5 leading-snug text-gray-900 sm:px-7">
        <Mark good />
        <span className="pt-0.5">
          <Rich text={scenario.lesson} />
        </span>
      </p>
    </div>
  )
}

/** Buff start against raptor start: what each one wins and costs, who starts raptors, and how it goes wrong. */
export function FirstCampSection({ n }: { n: number }) {
  const { risk } = firstCamp
  return (
    <section id={firstCamp.id}>
      <SectionNumber n={n} draft={firstCamp.draft} />
      <h3 className="text-lg sm:text-xl">{firstCamp.title}</h3>
      <p className="mb-6 mt-2.5 max-w-2xl text-base sm:mb-8 leading-relaxed text-gray-700">
        <Rich text={firstCamp.summary} />
      </p>

      <ul className="grid items-start gap-3 sm:gap-4 md:grid-cols-2">
        {firstCamp.starts.map((s) => (
          <StartCard key={s.name} start={s} />
        ))}
      </ul>

      <PhoneMore label="Who starts raptors, and the risks">
      <h4 className={cn(subhead, "mb-4 mt-6 sm:mb-5 sm:mt-14")}>Who starts raptors</h4>
      <div className="grid gap-2.5 sm:gap-4 md:grid-cols-2 lg:grid-cols-3">
        {firstCamp.who.map((g) => (
          <div key={g.label} className={cn(card, pad)}>
            <Group group={g} compact />
          </div>
        ))}
      </div>

      <RealGame />

      <div id="raptor-risk" className="mt-9 sm:mt-14 scroll-mt-28 overflow-hidden rounded-xl border-2 border-danger/60 bg-danger/[0.06]">
        {/* Caution tape along the top edge. */}
        <div
          aria-hidden
          className="h-2 opacity-80"
          style={{ background: "repeating-linear-gradient(135deg, rgb(var(--danger)) 0 12px, transparent 12px 24px)" }}
        />
        <div className={cn(pad, "risk")}>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-danger text-white">
              <TriangleAlert aria-hidden className="h-5 w-5" strokeWidth={2.5} />
            </span>
            <h4 className={cn(subhead, "text-dangerink")}>{risk.title}</h4>
          </div>
          <p className="mt-3 max-w-2xl leading-relaxed text-gray-700">
            <Rich text={risk.summary} />
          </p>
          <div className="mt-5 grid gap-6 sm:mt-7 sm:gap-8 md:grid-cols-2">
            {risk.groups.map((g) => (
              <Group key={g.label} group={g} danger />
            ))}
          </div>
          <ul className="mt-6 space-y-3 border-t border-danger/30 pt-5 leading-relaxed text-gray-700">
            {risk.points.map((p) => (
              <li key={p} className="flex gap-3">
                <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-[2px] bg-danger" />
                <span>
                  <Rich text={p} />
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="flex gap-3.5 border-t border-danger/30 bg-paper/60 px-5 py-4 sm:py-5 leading-snug text-gray-900 sm:px-7">
          <Mark good />
          <span className="pt-0.5">
            <Rich text={risk.fix} />
          </span>
        </p>
      </div>
      </PhoneMore>
    </section>
  )
}
