import { Fragment } from "react"
import Image from "next/image"
import { Check, ChevronRight, TriangleAlert, X } from "lucide-react"

import FootageVideo from "@/components/home/footage-video"
import ItemIcon from "@/components/item-icon"
import JungleMap from "@/components/jungle-map"
import Portrait from "@/components/portrait"
import { Rich } from "@/components/rich"
import { getChampion, perkUrl, spellUrl } from "@/lib/champions"
import { ITEMS, RUNE_TREES, RUNES, SHARDS, SPELLS, type Key } from "@/lib/guide-data"
import type { Part } from "@/lib/guides"
import { cn } from "@/lib/utils"

export { Rich }

const Arrow = () => <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-gray-400" />
const Heading = ({ children }: { children: React.ReactNode }) => <h3 className="text-base">{children}</h3>

/** Rune art is drawn for Riot's dark client, so it sits on a dark tile. Champion pages use it too. */
export function RuneTile({ src, name, size }: { src: string; name: string; size: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-md bg-black" style={{ width: size, height: size }} title={name}>
      {src && <Image src={src} alt={name} width={size} height={size} className="h-[82%] w-[82%]" />}
    </span>
  )
}

const PerkTile = ({ icon, name, size }: { icon: string; name: string; size: number }) => (
  <RuneTile src={perkUrl(icon)} name={name} size={size} />
)

/** An ability icon with its key in the corner. Champion pages use it too. */
export function AbilityTile({ label, name, src, size = 40 }: { label: Key; name?: string; src?: string; size?: number }) {
  return (
    <span className="relative block shrink-0" style={{ width: size, height: size }} title={name ? `${label}: ${name}` : label}>
      <span className="block h-full w-full overflow-hidden rounded-md bg-gray-900">
        {src && <Image src={src} alt={name ?? label} width={size} height={size} className="scale-[1.08]" />}
      </span>
      <span className="absolute -bottom-1 -right-1 rounded-[4px] bg-paper px-1 text-[11px] font-semibold leading-4 text-gray-900 shadow-[0_0_0_1px_rgb(var(--gray-200))]">
        {label}
      </span>
    </span>
  )
}

function SpellIcon({ championId, spell, size = 40 }: { championId: string; spell: Key; size?: number }) {
  const s = SPELLS[championId]?.[spell]
  return <AbilityTile label={spell} name={s?.name} src={s && spellUrl(s.image)} size={size} />
}

/**
 * Which ability was taken at each level, one column per level. Eighteen columns are too thin to read on a phone, so there
 * it's the levels in order, nine to a row, with the ultimate filled in. Champion pages use it too.
 */
export function LevelGrid({ levels }: { levels: string }) {
  return (
    <>
      <ol className="grid grid-cols-9 gap-x-1 gap-y-2.5 text-center sm:hidden" aria-label="Ability taken at each level">
        {[...levels].map((key, level) => (
          <li key={level}>
            <span className="block text-[11px] leading-none tabular-nums text-gray-500">{level + 1}</span>
            <span className={cn("mt-1 block rounded-md py-1 text-sm font-semibold leading-5", key === "R" ? "bg-brushink text-paper" : "bg-gray-100 text-gray-900")}>{key}</span>
          </li>
        ))}
      </ol>
      <div
        className="grid gap-[3px] text-[11px] max-sm:hidden"
        style={{ gridTemplateColumns: `1.5rem repeat(${levels.length}, minmax(0, 1fr))` }}
        role="table"
        aria-label="Ability taken at each level"
      >
        {(["Q", "W", "E", "R"] as Key[]).map((key) => (
          <Fragment key={key}>
            <span role="rowheader" className="grid place-items-center font-semibold text-gray-900">
              {key}
            </span>
            {[...levels].map((taken, level) => (
              <span
                key={level}
                role="cell"
                className={cn(
                  "grid aspect-square place-items-center rounded-[3px] tabular-nums",
                  taken === key ? "bg-brushink font-semibold text-paper" : "bg-gray-100",
                )}
              >
                {taken === key ? level + 1 : ""}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
    </>
  )
}

/** Short points, each with its key terms highlighted. Also used by the fundamentals. */
export function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5 leading-relaxed text-gray-700">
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

/** A route or other order of steps; the last one, the goal, is filled in. Also used by the fundamentals. */
export function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2 text-sm">
      {steps.map((step, i) => (
        <li key={i} className="flex items-center gap-1.5">
          <span
            className={cn(
              "rounded-md border px-2.5 py-1",
              i === steps.length - 1 ? "border-brushink bg-brushink font-semibold text-paper" : "bg-paper text-gray-900",
            )}
          >
            {step}
          </span>
          {i < steps.length - 1 && <Arrow />}
        </li>
      ))}
    </ol>
  )
}

function Clear({ championId, start, caption }: { championId: string; start: "blue" | "red" | "raptors"; caption: string }) {
  return (
    <figure>
      <div className="max-w-[26rem]">
        <JungleMap champion={{ id: championId, name: getChampion(championId)?.name ?? championId }} route={start} />
      </div>
      <figcaption className="mt-3 max-w-[26rem] text-sm leading-relaxed text-gray-600">
        <Rich text={caption} />
      </figcaption>
    </figure>
  )
}

function Combo({ championId, keys }: { championId: string; keys: (Key | "Auto")[] }) {
  return (
    <div>
      <Heading>Combo</Heading>
      <ol className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-3" aria-label={keys.join(", ")}>
        {keys.map((key, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {key === "Auto" ? (
              <span className="grid h-10 place-items-center rounded-md border px-2.5 text-sm text-gray-700">Auto</span>
            ) : (
              <SpellIcon championId={championId} spell={key} />
            )}
            {i < keys.length - 1 && <Arrow />}
          </li>
        ))}
      </ol>
    </div>
  )
}

function Swap({ from, to }: { from: string; to: string }) {
  const [a, b] = [ITEMS[from], ITEMS[to]]
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <span className="flex items-center gap-2.5 text-gray-500">
        <span className="opacity-45 grayscale">
          <ItemIcon id={from} name={a.name} size={36} />
        </span>
        <span>
          <span className="block line-through decoration-gray-400">{a.name}</span>
          <span className="tabular-nums">{a.gold.toLocaleString("en-US")} gold</span>
        </span>
      </span>
      <Arrow />
      <span className="flex items-center gap-2.5">
        <ItemIcon id={to} name={b.name} size={36} />
        <span>
          <span className="block font-semibold text-gray-900">{b.name}</span>
          <span className="tabular-nums text-gray-600">{b.gold.toLocaleString("en-US")} gold</span>
        </span>
      </span>
    </div>
  )
}

function Build({ slots, then }: Extract<Part, { kind: "build" }>) {
  const choices = slots.flat().filter((s) => s.when)
  return (
    <div>
      <Heading>Items</Heading>
      <ol className="mt-3 flex flex-wrap items-start gap-x-1 gap-y-4 sm:gap-x-2">
        {slots.map((slot, i) => (
          <li key={i} className="flex items-start gap-1 sm:gap-2">
            <span className="flex items-start gap-1.5">
              {slot.map((s, j) => (
                <Fragment key={s.id}>
                  {j > 0 && <span className="mt-3 text-xs text-gray-500">or</span>}
                  <span className="flex w-[4.5rem] flex-col items-center gap-1.5 text-center">
                    <ItemIcon id={s.id} name={ITEMS[s.id].name} size={44} />
                    <span className="text-xs leading-tight text-gray-700">{ITEMS[s.id].name}</span>
                  </span>
                </Fragment>
              ))}
            </span>
            {i < slots.length - 1 && (
              <span className="mt-3.5">
                <Arrow />
              </span>
            )}
          </li>
        ))}
      </ol>
      {choices.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm leading-relaxed text-gray-700">
          {choices.map((s) => (
            <li key={s.id} className="flex items-start gap-2.5">
              <ItemIcon id={s.id} name={ITEMS[s.id].name} size={22} />
              <span>
                <span className="font-semibold text-gray-900">{ITEMS[s.id].name}:</span> <Rich text={s.when!} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {then && (
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-gray-600">
          {then.label}
          {then.ids.map((id) => (
            <span key={id} className="flex items-center gap-1.5 font-semibold text-gray-900">
              <ItemIcon id={id} name={ITEMS[id].name} size={22} />
              {ITEMS[id].name}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}

function Runes({ primary, secondary, shards }: Extract<Part, { kind: "runes" }>) {
  const TreeName = ({ ids }: { ids: number[] }) => {
    const t = RUNE_TREES[RUNES[ids[0]].tree]
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-gray-900">
        <Image src={perkUrl(t.icon)} alt="" width={18} height={18} className="h-[18px] w-[18px] rounded-[4px] bg-black p-0.5" />
        {t.name}
      </p>
    )
  }
  const Row = ({ icon, name, size, strong }: { icon: string; name: string; size: number; strong?: boolean }) => (
    <li className="flex items-center gap-3">
      <PerkTile icon={icon} name={name} size={size} />
      <span className={strong ? "font-semibold text-gray-900" : "text-sm text-gray-700"}>{name}</span>
    </li>
  )
  const [keystone, ...minor] = primary
  return (
    <div>
      <Heading>Runes</Heading>
      <div className="mt-3 grid gap-6 sm:grid-cols-2">
        <div>
          <TreeName ids={primary} />
          <ul className="mt-3 space-y-2.5">
            <Row icon={RUNES[keystone].icon} name={RUNES[keystone].name} size={52} strong />
            {minor.map((id) => (
              <Row key={id} icon={RUNES[id].icon} name={RUNES[id].name} size={34} />
            ))}
          </ul>
        </div>
        <div className="space-y-5">
          <div>
            <TreeName ids={secondary} />
            <ul className="mt-3 space-y-2.5">
              {secondary.map((id) => (
                <Row key={id} icon={RUNES[id].icon} name={RUNES[id].name} size={34} />
              ))}
            </ul>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-900">Shards</p>
            <ul className="mt-2.5 space-y-2">
              {shards.map((s, i) => (
                <Row key={i} icon={SHARDS[s].icon} name={SHARDS[s].name} size={26} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

function Skills({ championId, max, levels }: { championId: string; max: Key[]; levels?: string }) {
  return (
    <div>
      <Heading>Skill order</Heading>
      <div className="mt-3 flex items-center gap-2" aria-label={`Max ${max.join(", then ")}`}>
        {max.map((key, i) => (
          <Fragment key={key}>
            {i > 0 && <Arrow />}
            <SpellIcon championId={championId} spell={key} />
          </Fragment>
        ))}
      </div>
      {levels && (
        <div className="mt-5">
          <LevelGrid levels={levels} />
        </div>
      )}
    </div>
  )
}

function Champions({ label, ids }: { label: string; ids: string[] }) {
  return (
    <div>
      <Heading>{label}</Heading>
      <ul className="mt-3 flex flex-wrap gap-x-2.5 gap-y-3 sm:gap-x-3">
        {ids.map((id) => (
          <li key={id} className="flex w-14 flex-col items-center gap-1.5 text-center">
            <Portrait id={id} size={48} />
            <span className="text-xs leading-tight text-gray-700">{getChampion(id)?.name ?? id}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** When to leave the clear, when to ignore the pings, and when to be careful, one row each. */
function Calls({ go, ignore, careful }: Extract<Part, { kind: "calls" }>) {
  const rows = [
    { label: "Go", text: go, Icon: Check, mark: "bg-brushink text-paper", tone: "text-brushink" },
    { label: "Ignore", text: ignore, Icon: X, mark: "border-2 border-gray-300 text-gray-500", tone: "text-gray-900" },
    { label: "Be careful", text: careful, Icon: TriangleAlert, mark: "bg-danger text-white", tone: "text-dangerink" },
  ]
  return (
    <dl className="divide-y rounded-xl border bg-paper/70">
      {rows.map(({ label, text, Icon, mark, tone }) => (
        <div key={label} className="flex gap-3.5 p-4 sm:px-5">
          <span aria-hidden className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-md", mark)}>
            <Icon className="h-4 w-4" strokeWidth={2.75} />
          </span>
          <div className="min-w-0 pt-0.5">
            <dt className={cn("font-semibold leading-snug", tone)}>{label}</dt>
            <dd className="mt-1 leading-relaxed text-gray-700">
              <Rich text={text} />
            </dd>
          </div>
        </div>
      ))}
    </dl>
  )
}

/** A fight from the author's own games, playing silently next to the advice it shows. */
function GuideClip({ name, caption }: { name: string; caption: string }) {
  return (
    <figure>
      <div className="relative aspect-[12/5] overflow-hidden rounded-xl bg-[#090c0a]">
        <FootageVideo src={`/clips/${name}`} poster={`/clips/${name}.webp`} />
      </div>
      <figcaption className="mt-2.5 text-sm leading-relaxed text-gray-600">
        <Rich text={caption} />
      </figcaption>
    </figure>
  )
}

export function GuidePart({ part, championId }: { part: Part; championId: string }) {
  switch (part.kind) {
    case "points":
      return <Points items={part.items} />
    case "clear":
      return <Clear championId={championId} start={part.start} caption={part.caption} />
    case "steps":
      return <Steps steps={part.steps} />
    case "combo":
      return <Combo championId={championId} keys={part.keys} />
    case "swap":
      return <Swap from={part.from} to={part.to} />
    case "build":
      return <Build {...part} />
    case "runes":
      return <Runes {...part} />
    case "skills":
      return <Skills championId={championId} max={part.max} levels={part.levels} />
    case "champions":
      return <Champions label={part.label} ids={part.ids} />
    case "calls":
      return <Calls {...part} />
    case "clip":
      return <GuideClip name={part.name} caption={part.caption} />
  }
}
