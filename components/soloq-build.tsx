import { Fragment } from "react"
import Image from "next/image"
import { ChevronRight } from "lucide-react"

import { AbilityTile, LevelGrid, RuneTile } from "@/components/guide-parts"
import ItemIcon from "@/components/item-icon"
import { Rich } from "@/components/rich"
import Updated from "@/components/updated"
import { getAbilities, getDdragon, shardOf, type Ddragon, type Named } from "@/lib/ddragon"
import type { Key } from "@/lib/guide-data"
import { getSoloqBuild, parseRunes, type BuildKind, type Choice } from "@/lib/soloq-builds"
import { SOLOQ_REFRESH, soloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

const Arrow = () => <ChevronRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-gray-400" />
const ids = (key: string) => key.split(",").filter(Boolean)

/** Solo queue runes, spells, skills and items for one champion, the way LOL.PS lays out a champion's build. */
export default async function SoloqBuild({ championId, name }: { championId: string; name: string }) {
  const build = getSoloqBuild(championId)
  if (!build || !soloq) return null
  const [dd, abilities] = await Promise.all([getDdragon(), getAbilities(championId)])
  if (!dd) return null

  const item = (id: string): Named => dd.items[id] ?? { name: `Item ${id}`, icon: "" }
  const games = Math.max(...Object.values(build).map((k) => k.games))
  const core = build.core?.options[0]
  // Items worth listing beyond the core build: anything in it is already on screen.
  const others = build.items && {
    ...build.items,
    options: build.items.options.filter((o) => !core || !ids(core.key).includes(o.key)).slice(0, 8),
  }

  /** About how tall a panel is with this many rows. */
  const rows = (kind: BuildKind, most: number, each: number) => 125 + each * Math.min(most, kind.options.length)
  const panels = [
    build.runes && {
      key: "runes",
      height: 340 + 50 * Math.min(2, build.runes.options.length - 1) + 200,
      panel: (
        <Panel title="Runes" kind={build.runes}>
          <RunePage dd={dd} choice={build.runes.options[0]} shards={build.shards?.options[0]?.key} />
          {build.runes.options.length > 1 && (
            <Choices label="Other rune pages" options={build.runes.options.slice(1, 3)} className="mt-4 sm:mt-6">
              {(c) => <RuneRow dd={dd} runeKey={c.key} />}
            </Choices>
          )}
          {build.shards && build.shards.options.length > 0 && (
            <Choices label="Shards" options={build.shards.options.slice(0, 3)} className="mt-4 sm:mt-6">
              {(c) => <Shards shardKey={c.key} size={24} />}
            </Choices>
          )}
        </Panel>
      ),
    },
    build.spells && {
      key: "spells",
      height: rows(build.spells, 3, 53),
      panel: (
        <Panel title="Summoner spells" kind={build.spells}>
          <Choices options={build.spells.options.slice(0, 3)}>
            {(c) =>
              ids(c.key).map((id) => {
                const s = dd.summoners[id]
                return <Icon key={id} src={s?.icon} name={s?.name ?? id} size={32} />
              })
            }
          </Choices>
        </Panel>
      ),
    },
    build.skills && {
      key: "skills",
      height: rows(build.skills, 3, 51) + (build.levels ? 170 : 0),
      panel: (
        <Panel title="Skill order" kind={build.skills}>
          <Choices options={build.skills.options.slice(0, 3)}>
            {(c) =>
              ([...c.key] as Key[]).map((key, i) => (
                <Fragment key={key}>
                  {i > 0 && <Arrow />}
                  <AbilityTile label={key} name={abilities?.[key].name} src={abilities?.[key].icon} size={30} />
                </Fragment>
              ))
            }
          </Choices>
          {build.levels && (
            <div className="mt-5">
              <p className="mb-2.5 flex items-baseline justify-between gap-3 text-xs text-gray-500">
                <span>Most taken order, levels 1 to {build.levels.options[0].key.length}</span>
                <span className="tabular-nums">{build.levels.options[0].pick.toFixed(1)}% pick</span>
              </p>
              <LevelGrid levels={build.levels.options[0].key} />
            </div>
          )}
        </Panel>
      ),
    },
    build.core && {
      key: "core",
      height: rows(build.core, 4, 76) + 16,
      panel: (
        <Panel title="Core build" note="First three items finished" kind={build.core}>
          <Choices options={build.core.options.slice(0, 4)}>
            {(c) => (
              <Named names={ids(c.key).map((id) => item(id).name)}>
                {ids(c.key).map((id, j) => (
                  <Fragment key={id}>
                    {j > 0 && <Arrow />}
                    <ItemIcon id={id} name={item(id).name} src={item(id).icon} size={32} />
                  </Fragment>
                ))}
              </Named>
            )}
          </Choices>
        </Panel>
      ),
    },
    build.starts && {
      key: "starts",
      height: rows(build.starts, 3, 76),
      panel: (
        <Panel title="Starting items" kind={build.starts}>
          <Choices options={build.starts.options.slice(0, 3)}>
            {(c) => (
              <Named names={counted(ids(c.key)).map(([id, n]) => (n > 1 ? `${n} ${item(id).name}` : item(id).name))}>
                {counted(ids(c.key)).map(([id, n]) => (
                  <span key={id} className="relative">
                    <ItemIcon id={id} name={item(id).name} src={item(id).icon} size={32} />
                    {n > 1 && <Count n={n} />}
                  </span>
                ))}
              </Named>
            )}
          </Choices>
        </Panel>
      ),
    },
    build.first && {
      key: "first",
      height: rows(build.first, 3, 53),
      panel: (
        <Panel title="First item" kind={build.first}>
          <Choices options={build.first.options.slice(0, 3)}>{(c) => <ItemName dd={dd} id={c.key} />}</Choices>
        </Panel>
      ),
    },
    build.boots && {
      key: "boots",
      height: rows(build.boots, 3, 53),
      panel: (
        <Panel title="Boots" kind={build.boots}>
          <Choices options={build.boots.options.slice(0, 3)}>{(c) => <ItemName dd={dd} id={c.key} />}</Choices>
        </Panel>
      ),
    },
  ].filter((p) => !!p)
  // Two columns that end about level: each panel goes under the shorter one, by its rough height, and the last in each fills
  // what's left. On phones they stay in this order.
  const columns: React.ReactNode[][] = [[], []]
  const heights = [0, 0]
  panels.forEach(({ key, height, panel }, order) => {
    const to = heights[0] <= heights[1] ? 0 : 1
    heights[to] += height
    columns[to].push(
      <div key={key} style={{ order }} className="grid md:last:flex-1">
        {panel}
      </div>,
    )
  })

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h2 className="text-xl sm:text-2xl">Solo queue build</h2>
        <Updated at={soloq.updated} every={SOLOQ_REFRESH} />
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-gray-500 max-sm:hidden">
        What {soloq.rank} players run on {name} on patch {soloq.patch}, from {games.toLocaleString("en-US")} games. Starting
        items, skill order and core builds come from the games read in full, so they rest on fewer.
      </p>
      <Summary dd={dd} build={build} />
      <div className="mt-4 flex flex-col gap-2 sm:mt-8 sm:gap-4 md:grid md:grid-cols-2">
        {columns.map((column, i) => (
          <div key={i} className="max-md:contents md:flex md:min-w-0 md:flex-col md:gap-4">
            {column}
          </div>
        ))}
        <div className="order-last empty:hidden md:col-span-2">
          {others && others.options.length > 0 && (
            <Panel key="items" title="Other items" note="Finished by the end of the game" kind={others}>
              <ul className="grid grid-cols-4 gap-x-3 gap-y-3 sm:grid-cols-8 sm:gap-y-5">
                {others.options.map((o) => (
                  <li key={o.key} className="flex flex-col items-center text-center">
                    <ItemIcon id={o.key} name={item(o.key).name} src={item(o.key).icon} size={40} />
                    <span className="mt-1.5 line-clamp-3 min-h-[2lh] text-xs leading-tight text-gray-700">
                      {item(o.key).name}
                    </span>
                    <span className="mt-1 text-xs font-semibold tabular-nums text-gray-900">{o.pick.toFixed(0)}% pick</span>
                    <span className="text-xs tabular-nums text-gray-500">{o.winRate.toFixed(1)}% WR</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </section>
  )
}

/** One sentence with the most picked choice of each kind, key terms highlighted. */
function Summary({ dd, build }: { dd: Ddragon; build: NonNullable<ReturnType<typeof getSoloqBuild>> }) {
  const parts: string[] = []
  const runes = build.runes?.options[0]
  if (runes) parts.push(`take **${dd.perks[parseRunes(runes.key).primary.perks[0]]?.name ?? "their keystone"}**`)
  const spells = build.spells?.options[0]
  if (spells)
    parts.push(
      `run **${ids(spells.key)
        .map((id) => dd.summoners[id]?.name ?? id)
        .join("** and **")}**`,
    )
  const skills = build.skills?.options[0]
  if (skills) parts.push(`max **${skills.key[0]}** first`)
  const core = build.core?.options[0]
  const first = build.first?.options[0]
  if (core)
    parts.push(
      `build **${ids(core.key)
        .map((id) => dd.items[id]?.name ?? id)
        .join("**, then **")}**`,
    )
  else if (first) parts.push(`rush **${dd.items[first.key]?.name ?? first.key}**`)
  if (!parts.length) return null
  const sentence = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0]
  return (
    <p className="mt-2.5 max-w-3xl leading-relaxed text-gray-700 max-sm:text-sm max-sm:leading-relaxed sm:mt-5">
      <Rich text={`Most players ${sentence}.`} />
    </p>
  )
}

function Panel({
  title,
  note,
  kind,
  className,
  children,
}: {
  title: string
  note?: string
  kind: BuildKind
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("rounded-xl border bg-paper/70 p-3 backdrop-blur-[2px] sm:p-6", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-base sm:text-lg">{title}</h3>
        <span className="text-xs tabular-nums text-gray-500">{kind.games.toLocaleString("en-US")} games</span>
      </div>
      {note && <p className="mt-0.5 text-xs text-gray-500">{note}</p>}
      <div className="mt-2 sm:mt-4">{children}</div>
    </div>
  )
}

/** Games drop out on phones and on tablets, where two panels share a row: the icons need the room. */
const ROOMY = "max-sm:hidden md:max-lg:hidden"

/** Options as rows of icons, with pick rate, WR and games lined up in columns. The most picked one leads. */
function Choices({
  label,
  options,
  className,
  children,
}: {
  label?: string
  options: Choice[]
  className?: string
  children: (c: Choice, i: number) => React.ReactNode
}) {
  return (
    <div className={className}>
      <div className="flex items-end gap-3 border-b pb-1.5 text-xs sm:pb-2 text-gray-500">
        <span className="flex-1 font-medium text-gray-900">{label}</span>
        <span className="w-12 text-right">Pick</span>
        <span className="w-12 text-right">WR</span>
        <span className={cn("w-11 text-right", ROOMY)}>Games</span>
      </div>
      <ul className="divide-y">
        {options.map((c, i) => (
          <li key={c.key} className="flex items-center gap-3 py-1.5 sm:py-2.5">
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children(c, i)}</span>
            <span
              className={cn(
                "w-12 text-right text-sm tabular-nums",
                i === 0 ? "font-semibold text-brushink" : "text-gray-900",
              )}
            >
              {c.pick.toFixed(1)}%
            </span>
            <span className="w-12 text-right text-sm tabular-nums text-gray-900">{c.winRate.toFixed(1)}%</span>
            <span className={cn("w-11 text-right text-xs tabular-nums text-gray-500", ROOMY)}>
              {c.games.toLocaleString("en-US")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The most picked page in full: both trees with names, then shards. */
function RunePage({ dd, choice, shards }: { dd: Ddragon; choice: Choice; shards?: string }) {
  const { primary, secondary } = parseRunes(choice.key)
  const perk = (id: string) => dd.perks[id] ?? { name: `Rune ${id}`, icon: "", tree: 0 }
  const [keystone, ...minor] = primary.perks
  const Tree = ({ id }: { id: string }) => {
    const t = dd.trees[id]
    return (
      <p className="flex items-center gap-2 text-sm font-medium text-gray-900">
        {t?.icon && (
          <Image src={t.icon} alt="" width={18} height={18} className="h-[18px] w-[18px] rounded-[4px] bg-black p-0.5" />
        )}
        {t?.name ?? id}
      </p>
    )
  }
  const Row = ({ id, size, strong }: { id: string; size: number; strong?: boolean }) => (
    <li className="flex items-center gap-2 sm:gap-3">
      <span className="shrink-0 max-sm:[zoom:0.75]">
        <RuneTile src={perk(id).icon} name={perk(id).name} size={size} />
      </span>
      <span className={strong ? "font-semibold text-gray-900 max-sm:text-sm" : "text-gray-700 max-sm:text-[13px] max-sm:leading-tight sm:text-sm"}>{perk(id).name}</span>
    </li>
  )
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">
        <div>
          <Tree id={primary.tree} />
          <ul className="mt-2 space-y-1.5 sm:mt-3 sm:space-y-2.5">
            <Row id={keystone} size={48} strong />
            {minor.map((id) => (
              <Row key={id} id={id} size={32} />
            ))}
          </ul>
        </div>
        <div className="space-y-3 sm:space-y-5">
          {secondary && (
            <div>
              <Tree id={secondary.tree} />
              <ul className="mt-2 space-y-1.5 sm:mt-3 sm:space-y-2.5">
                {secondary.perks.map((id) => (
                  <Row key={id} id={id} size={32} />
                ))}
              </ul>
            </div>
          )}
          {shards && (
            <div className="max-sm:hidden">
              <p className="text-sm font-medium text-gray-900">Shards</p>
              <ul className="mt-2.5 space-y-2">
                {ids(shards).map((id, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <RuneTile src={shardOf(id).icon} name={shardOf(id).name} size={24} />
                    <span className="text-sm text-gray-700">{shardOf(id).name}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums sm:mt-5">
        <span>
          <span className="font-semibold text-brushink">{choice.pick.toFixed(1)}%</span>{" "}
          <span className="text-gray-500">pick</span>
        </span>
        <span className="font-semibold text-gray-900">{choice.winRate.toFixed(1)}% WR</span>
        <span className="text-gray-500">{choice.games.toLocaleString("en-US")} games</span>
      </p>
    </div>
  )
}

/** A rune page in one line: keystone, its three runes, then the two from the other tree. */
function RuneRow({ dd, runeKey }: { dd: Ddragon; runeKey: string }) {
  const { primary, secondary } = parseRunes(runeKey)
  const tile = (id: string, size: number) => {
    const p = dd.perks[id]
    return <RuneTile key={id} src={p?.icon ?? ""} name={p?.name ?? id} size={size} />
  }
  return (
    <>
      {tile(primary.perks[0], 30)}
      <span className="flex gap-1">{primary.perks.slice(1).map((id) => tile(id, 20))}</span>
      {secondary && (
        <span className="flex gap-1 border-l pl-1.5 sm:ml-1.5 sm:pl-2.5">{secondary.perks.map((id) => tile(id, 20))}</span>
      )}
    </>
  )
}

function Shards({ shardKey, size }: { shardKey: string; size: number }) {
  return (
    <>
      {ids(shardKey).map((id, i) => (
        <RuneTile key={i} src={shardOf(id).icon} name={shardOf(id).name} size={size} />
      ))}
    </>
  )
}

/** Icons with their names in small type underneath, for rows whose icons alone don't say enough. */
function Named({ names, children }: { names: string[]; children: React.ReactNode }) {
  return (
    <span className="flex min-w-0 flex-col gap-1.5">
      <span className="flex items-center gap-1.5">{children}</span>
      <span className="text-xs leading-snug text-gray-500">{names.join(", ")}</span>
    </span>
  )
}

function ItemName({ dd, id }: { dd: Ddragon; id: string }) {
  const it = dd.items[id] ?? { name: `Item ${id}`, icon: "" }
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <ItemIcon id={id} name={it.name} src={it.icon} size={32} />
      <span className="text-sm font-medium leading-snug text-gray-900">{it.name}</span>
    </span>
  )
}

function Icon({ src, name, size }: { src?: string; name: string; size: number }) {
  return (
    <span className="block shrink-0 overflow-hidden rounded bg-gray-100" style={{ width: size, height: size }} title={name}>
      {src && <Image src={src} alt={name} width={size} height={size} />}
    </span>
  )
}

function Count({ n }: { n: number }) {
  return (
    <span className="absolute -bottom-1 -right-1 rounded-[4px] bg-paper px-1 text-[11px] font-semibold leading-4 text-gray-900 shadow-[0_0_0_1px_rgb(var(--gray-200))]">
      ×{n}
    </span>
  )
}

/** "2003,2003,1101" to [["2003", 2], ["1101", 1]], first seen first. */
function counted(list: string[]): [string, number][] {
  const m = new Map<string, number>()
  for (const id of list) m.set(id, (m.get(id) ?? 0) + 1)
  return [...m]
}
