import Image from "next/image"
import Link from "next/link"

import ClassTag from "@/components/class-tag"
import { DraftTag } from "@/components/fundamentals"
import { SplashArt } from "@/components/motion"
import { archetypeOf } from "@/lib/archetypes"
import { championSlug, getChampion, itemUrl, perkUrl, spellUrl } from "@/lib/champions"
import { ITEMS, RUNES, SPELLS } from "@/lib/guide-data"
import { glance, mainGuides, moreGuides, type Guide } from "@/lib/guides"
import { owner } from "@/lib/owner"
import { getSoloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

/*
 * Guide cards read like a champion's loadout screen: the art, the class, where it stands in solo queue, the plan in
 * one line, and the build as a row of slots along the bottom, the way the item bar sits at the bottom of the game.
 * Flat panels only: no gradients, no shadows.
 */

/** The win condition's first sentence, without its highlight marks. */
const hookOf = (text: string) => text.replace(/\*\*/g, "").split(/(?<=[.!?])\s/)[0]
/** Data Dragon writes some titles in lowercase ("the Monkey King"): start them all with a capital. */
const titleOf = (title: string) => title.charAt(0).toUpperCase() + title.slice(1)

/** One square slot: an item, the keystone or an ability. */
function Slot({ src, name, size, rune, label }: { src: string; name: string; size: number; rune?: boolean; label?: string }) {
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden rounded-[5px] border",
        // Rune icons are pale gold with no background of their own, so they sit on a dark slot in both themes.
        rune ? "border-white/10 bg-[#1a201b]" : "bg-gray-100",
      )}
      style={{ width: size, height: size }}
      title={name}
    >
      {/* Item and ability icons have a rim, so they're zoomed past it; rune icons float on their own. */}
      <Image src={src} alt={name} width={size} height={size} className={cn("block", rune ? "scale-[1.08]" : "scale-[1.14]")} />
      {label && (
        <span className="absolute bottom-0 right-0 rounded-tl-[4px] bg-black/75 px-[3px] text-[9px] font-semibold leading-[13px] text-white">
          {label}
        </span>
      )}
    </span>
  )
}

/** Caleb's mastery points on a champion, short: 1.65M, 449K. Only his most-played champions have them. */
function masteryOf(id: string) {
  const points = owner.champions.find((c) => c.id === id)?.points
  if (!points) return null
  return points >= 1e6 ? `${(points / 1e6).toFixed(2)}M` : `${Math.round(points / 1e3)}K`
}

/** The champion's solo queue tier as a tile, and its win rate. */
function Standing({ id, small }: { id: string; small?: boolean }) {
  const s = getSoloq(id)
  if (!s) return null
  return (
    <span className="flex shrink-0 items-center gap-2 text-sm tabular-nums text-gray-600">
      {!small && <span>{s.winRate.toFixed(1)}% WR</span>}
      <span
        title={`${s.tier} tier in solo queue`}
        className={cn(
          "flex items-center justify-center rounded-[5px] font-display font-bold leading-none",
          small ? "h-6 w-6 text-sm" : "h-7 w-7 text-base",
          s.tier === "S" ? "bg-brush text-white" : s.tier === "A" ? "bg-gray-900 text-paper" : "bg-gray-200 text-gray-900",
        )}
      >
        <span className="sr-only">Tier </span>
        {s.tier}
      </span>
    </span>
  )
}

/** The build along the bottom of a main card: keystone, core items in order, and which ability to max first. */
function Loadout({ guide }: { guide: Guide }) {
  const { keystone, items, max } = glance(guide)
  const rune = keystone ? RUNES[keystone] : undefined
  const spells = SPELLS[guide.championId]
  if (!rune && !items.length) return null
  const group = "flex flex-col gap-1.5"
  const label = "text-xs text-gray-500"
  return (
    <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
      {rune && (
        <div className={group}>
          <span className={label}>Keystone</span>
          <Slot src={perkUrl(rune.icon)} name={rune.name} size={34} rune />
        </div>
      )}
      {items.length > 0 && (
        <div className={group}>
          <span className={label}>Core build</span>
          <span className="flex gap-1">
            {items.map((id, i) => (
              <Slot key={`${id}-${i}`} src={itemUrl(id)} name={ITEMS[id]?.name ?? "Item"} size={34} />
            ))}
          </span>
        </div>
      )}
      {spells && max.length > 0 && (
        <div className={cn(group, "sm:ml-auto")}>
          <span className={label}>Skill order</span>
          <span className="flex gap-1" aria-label={`Max ${max.join(", then ")}`}>
            {max.map((key) => (
              <Slot key={key} src={spellUrl(spells[key].image)} name={spells[key].name} size={34} label={key} />
            ))}
          </span>
        </div>
      )}
    </div>
  )
}

/** One of Caleb's mains: art beside the champion and the plan, the build along the bottom. */
function MainCard({ guide }: { guide: Guide }) {
  const c = getChampion(guide.championId)
  const { hook } = glance(guide)
  const mastery = masteryOf(c.id)
  return (
    <li>
      <Link
        href={`/guides/${championSlug(c.id)}`}
        className="group flex h-full flex-col overflow-hidden rounded-xl border bg-paper/70 backdrop-blur-[2px] transition-colors duration-300 hover:border-brush/70"
      >
        <div className="flex flex-1">
          <div className="relative w-[36%] shrink-0 bg-gray-100">
            <SplashArt id={c.id} sizes="(min-width: 768px) 170px, 36vw" className="object-[50%_18%]" />
            {mastery && (
              <span
                title={`${guide.author.name}'s mastery points on ${c.name}`}
                className="absolute bottom-2.5 left-2.5 rounded-[5px] bg-[#090c0a]/85 px-2 py-1.5 leading-none text-white backdrop-blur-sm"
              >
                <span className="block font-display text-base font-bold tabular-nums">{mastery}</span>
                <span className="mt-0.5 block text-[11px] text-white/70">mastery</span>
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
            <div className="flex min-h-7 items-center justify-between gap-3">
              <ClassTag archetype={archetypeOf(c.id)} height={18} />
              <Standing id={c.id} />
            </div>
            <h3 className="mt-5 text-[1.75rem] leading-none sm:text-3xl">{c.name}</h3>
            <p className="mt-1.5 text-sm text-gray-500">{titleOf(c.title)}</p>
            <p className="mt-4 line-clamp-4 leading-relaxed text-gray-700">
              {hook ? hookOf(hook) : "Being written."}
            </p>
            {guide.draft && <DraftTag />}
          </div>
        </div>
        <div className="border-t bg-gray-50/80 px-5 py-4 sm:px-6">
          <Loadout guide={guide} />
        </div>
      </Link>
    </li>
  )
}

/** Another champion in Caleb's pool: a smaller card with the keystone and the first items. */
function PoolCard({ guide }: { guide: Guide }) {
  const c = getChampion(guide.championId)
  const { keystone, items } = glance(guide)
  const rune = keystone ? RUNES[keystone] : undefined
  const winRate = getSoloq(c.id)?.winRate
  return (
    <li>
      <Link
        href={`/guides/${championSlug(c.id)}`}
        className="group flex h-full flex-col overflow-hidden rounded-xl border bg-paper/70 backdrop-blur-[2px] transition-colors duration-300 hover:border-brush/70"
      >
        <div className="relative aspect-[3/2] bg-gray-100">
          <SplashArt id={c.id} sizes="(min-width: 1024px) 180px, (min-width: 640px) 33vw, 50vw" className="object-[50%_22%]" />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="truncate text-xl leading-tight">{c.name}</h3>
            <Standing id={c.id} small />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <ClassTag archetype={archetypeOf(c.id)} height={15} />
            {winRate !== undefined && <span className="text-xs tabular-nums text-gray-500">{winRate.toFixed(1)}% WR</span>}
          </div>
          {guide.draft && <DraftTag />}
          <span className="mt-auto flex gap-1 pt-4">
            {rune && <Slot src={perkUrl(rune.icon)} name={rune.name} size={26} rune />}
            {items.slice(0, 3).map((id, i) => (
              <Slot key={`${id}-${i}`} src={itemUrl(id)} name={ITEMS[id]?.name ?? "Item"} size={26} />
            ))}
          </span>
        </div>
      </Link>
    </li>
  )
}

export default function GuideCards({ className }: { className?: string }) {
  return (
    <div className={className}>
      <h3 className="mb-4 font-sans text-base font-medium text-gray-500">Caleb&apos;s mains</h3>
      <ul className="grid gap-4 md:grid-cols-2">
        {mainGuides.map((g) => (
          <MainCard key={g.championId} guide={g} />
        ))}
      </ul>
      <h3 className="mb-4 mt-12 font-sans text-base font-medium text-gray-500">Also in his pool</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {moreGuides.map((g) => (
          <PoolCard key={g.championId} guide={g} />
        ))}
      </ul>
    </div>
  )
}
