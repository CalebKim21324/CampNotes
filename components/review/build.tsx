import Link from "next/link"
import { Check } from "lucide-react"

import { RuneTile } from "@/components/guide-parts"
import ItemIcon from "@/components/item-icon"
import { clock } from "@/components/review/format"
import type { Build, BuildItem } from "@/components/review/types"
import { championSlug } from "@/lib/champions"
import { getDdragon } from "@/lib/ddragon"
import { ITEMS } from "@/lib/guide-data"
import { getGuide } from "@/lib/guides"
import { getSoloqBuild, parseRunes, type Choice } from "@/lib/soloq-builds"
import { cn } from "@/lib/utils"

const SLOTS = 6
const finishedAt = (i: BuildItem) => (i.kind !== "part" && i.at !== null ? `${i.name}, finished at ${clock(i.at)}` : i.name)

/** Keystone, second tree and the six item slots in one line, for the list of games. */
export function BuildStrip({ build: { runes, items }, className }: { build: Build; className?: string }) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <span className="flex gap-1">
        <RuneTile src={runes.primary[0].icon} name={runes.primary[0].name} size={26} />
        <RuneTile src={runes.secondaryTree.icon} name={runes.secondaryTree.name} size={26} />
      </span>
      <span className="flex gap-1">
        {Array.from({ length: SLOTS }, (_, i) =>
          items[i] ? (
            <ItemIcon key={i} id={String(items[i].id)} name={finishedAt(items[i])} src={items[i].icon} size={26} />
          ) : (
            <span key={i} aria-hidden className="h-[26px] w-[26px] rounded bg-ink/10" />
          ),
        )}
      </span>
    </span>
  )
}

/** The build chapter of the player's own guide for this champion, or null if there is none. */
function guideBuild(championId: string) {
  const parts = getGuide(championId)?.chapters.find((c) => c.id === "builds")?.parts ?? []
  const build = parts.find((p) => p.kind === "build")
  const runes = parts.find((p) => p.kind === "runes")
  if (!build && !runes) return null
  return {
    /** Each slot's options, the default first. */
    slots: build?.slots.map((options) => options.map((o) => o.id)) ?? [],
    later: build?.then?.ids ?? [],
    runes: runes ? [...runes.primary, ...runes.secondary] : null,
  }
}

const COLUMNS = "grid grid-cols-[minmax(0,1fr)_3rem_3.25rem] items-center gap-x-3 sm:grid-cols-[minmax(0,1fr)_3.5rem_3.5rem_3.5rem]"

function Head({ title }: { title: string }) {
  return (
    <div className={cn(COLUMNS, "border-b pb-2 text-xs text-gray-500")}>
      <h3 className="text-base text-gray-900">{title}</h3>
      <span className="text-right">Pick</span>
      <span className="text-right">WR</span>
      <span className="text-right max-sm:hidden">Games</span>
    </div>
  )
}

/** Tier list numbers for one choice. Below the tier list's own minimum they'd be chance, so none are given. */
function Numbers({ choice }: { choice?: Choice }) {
  if (!choice) return <span className="col-span-2 text-right text-xs text-gray-500 sm:col-span-3">Too few games</span>
  return (
    <>
      <span className="text-right text-sm text-gray-900">{choice.pick.toFixed(0)}%</span>
      <span className="text-right text-sm font-medium text-gray-900">{choice.winRate.toFixed(1)}%</span>
      <span className="text-right text-xs text-gray-500 max-sm:hidden">{choice.games.toLocaleString("en-US")}</span>
    </>
  )
}

const InGuide = () => (
  <span className="inline-flex items-center gap-1 text-brushink">
    <Check aria-hidden className="h-3.5 w-3.5" strokeWidth={2.5} />
    In your guide
  </span>
)

/** The two runes from the second tree can be picked in either order, and it's the same page both ways. */
function pageKey(key: string) {
  const { primary, secondary } = parseRunes(key)
  return [...primary.perks, ...[...(secondary?.perks ?? [])].sort()].join()
}

/** Rune pages with both orders added up, most picked first. The tier list counts each order on its own. */
function runePages(options: Choice[]): Choice[] {
  return [...Map.groupBy(options, (o) => pageKey(o.key)).values()]
    .map((orders) => {
      const games = orders.reduce((sum, o) => sum + o.games, 0)
      return {
        key: orders[0].key,
        games,
        pick: orders.reduce((sum, o) => sum + o.pick, 0),
        winRate: orders.reduce((sum, o) => sum + o.winRate * o.games, 0) / games,
      }
    })
    .sort((a, b) => b.games - a.games)
}

/** What was built, next to the player's own guide and what wins on the tier list. */
export async function BuildNotes({ build, championId, name }: { build: Build; championId: string; name: string }) {
  const [tier, guide, dd] = [getSoloqBuild(championId), guideBuild(championId), await getDdragon()]
  const { runes, items } = build
  const finished = items.filter((i) => i.kind !== "part")
  const suggested = new Set([...(guide?.slots.flat() ?? []), ...(guide?.later ?? [])])

  const pages = runePages(tier?.runes?.options ?? [])
  const page = pages.find((o) => pageKey(o.key) === pageKey(runes.page))
  const top = pages[0]
  const topPerks = top && top !== page && dd ? Object.values(parseRunes(top.key)).map((t) => t.perks.map((id) => dd.perks[id])) : null
  const mine = [...parseRunes(runes.page).primary.perks, ...parseRunes(runes.page).secondary.perks]
  const fromGuide = guide?.runes && [...guide.runes].sort().join() === mine.map(Number).sort().join()
  const missing = guide?.slots.filter((options) => !finished.some((i) => options.includes(String(i.id)))) ?? []

  const Tiles = ({ groups }: { groups: ({ name: string; icon: string } | undefined)[][] }) => (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {groups.map((group, g) => (
        <span key={g} className="flex items-center gap-1">
          {group.map((r, i) => r && <RuneTile key={i} src={r.icon} name={r.name} size={g === 0 && i === 0 ? 36 : 26} />)}
        </span>
      ))}
    </span>
  )

  return (
    <div className="max-w-2xl tabular-nums">
      <Head title="Items" />
      <ol className="divide-y">
        {finished.map((i, n) => (
          <li key={n} className={cn(COLUMNS, "py-2.5")}>
            <span className="flex min-w-0 items-center gap-3">
              <ItemIcon id={String(i.id)} name={i.name} src={i.icon} size={36} />
              <span className="min-w-0">
                <span className="block font-medium leading-snug text-gray-900">{i.name}</span>
                <span className="flex flex-wrap gap-x-3 text-sm text-gray-600">
                  {i.at !== null && <span>{clock(i.at)}</span>}
                  {suggested.has(String(i.id)) && <InGuide />}
                </span>
              </span>
            </span>
            <Numbers choice={tier?.[i.kind === "boots" ? "boots" : "items"]?.options.find((o) => o.key === String(i.id))} />
          </li>
        ))}
      </ol>
      {missing.length > 0 && (
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          In{" "}
          <Link href={`/guides/${championSlug(championId)}#builds`} className="text-gray-900 underline decoration-gray-300 underline-offset-4 hover:decoration-gray-900">
            your {name} guide
          </Link>{" "}
          but not finished here: {missing.map((options) => options.map((id) => ITEMS[id]?.name ?? `Item ${id}`).join(" or ")).join(", ")}.
        </p>
      )}

      <div className="mt-10">
        <Head title="Runes" />
        <ul className="divide-y">
          <li className={cn(COLUMNS, "py-3")}>
            <span>
              <Tiles groups={[runes.primary, runes.secondary]} />
              <span className="mt-1.5 flex flex-wrap gap-x-3 text-sm text-gray-600">
                <span>Your page</span>
                {fromGuide && <InGuide />}
              </span>
            </span>
            <Numbers choice={page} />
          </li>
          {top && topPerks && (
            <li className={cn(COLUMNS, "py-3")}>
              <span>
                <Tiles groups={topPerks} />
                <span className="mt-1.5 block text-sm text-gray-600">Most picked</span>
              </span>
              <Numbers choice={top} />
            </li>
          )}
        </ul>
      </div>
    </div>
  )
}
