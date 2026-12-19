import Image from "next/image"
import Link from "next/link"

import ClassTag from "@/components/class-tag"
import { DraftTag } from "@/components/fundamentals"
import { SplashArt } from "@/components/motion"
import { archetypeOf } from "@/lib/archetypes"
import { championSlug, getChampion, itemUrl, spellUrl } from "@/lib/champions"
import { ITEMS, SPELLS } from "@/lib/guide-data"
import { glance, mainGuides, moreGuides, type Guide } from "@/lib/guides"
import { owner } from "@/lib/owner"
import { getSoloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

/*
 * Guide cards read like a champion's loadout screen: the art, the class, its solo queue tier, the plan in one line,
 * and the build as a row of slots along the bottom, the way the item bar sits at the bottom of the game. Only the core
 * legendary items: no keystone, no boots, no win rate (Caleb keeps the cards simple). Flat panels only: no gradients,
 * no shadows.
 */

/** The win condition's first sentence, without its highlight marks. */
const hookOf = (text: string) => text.replace(/\*\*/g, "").split(/(?<=[.!?])\s/)[0]
/** Data Dragon writes some titles in lowercase ("the Monkey King"): start them all with a capital. */
const titleOf = (title: string) => title.charAt(0).toUpperCase() + title.slice(1)

/** One square slot: an item or an ability. */
function Slot({ src, name, size, label }: { src: string; name: string; size: number; label?: string }) {
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-[5px] border bg-gray-100" style={{ width: size, height: size }} title={name}>
      {/* The icons have a rim of their own, so they're zoomed past it. */}
      <Image src={src} alt={name} width={size} height={size} className="block scale-[1.14]" />
      {label && (
        <span className="absolute bottom-0 right-0 rounded-tl-[4px] bg-black/75 px-[3px] text-[9px] font-semibold leading-[13px] text-white">
          {label}
        </span>
      )}
    </span>
  )
}

/**
 * Caleb's mastery points on a champion (the cards speak as him: "My mains"), kept to two figures and rounded down so it never says more than he has:
 * 1.6M, 440K. Only his most-played champions have them.
 */
function masteryOf(id: string) {
  const points = owner.champions.find((c) => c.id === id)?.points
  if (!points) return null
  const scale = 10 ** (Math.floor(Math.log10(points)) - 1)
  const shown = Math.floor(points / scale) * scale
  return shown >= 1e6 ? `${shown / 1e6}M` : `${shown / 1e3}K`
}

/** The champion's solo queue tier: its letter on a tile, then the word. */
function Tier({ id, small }: { id: string; small?: boolean }) {
  const tier = getSoloq(id)?.tier
  if (!tier) return null
  return (
    <span className={cn("flex shrink-0 items-center gap-1.5 text-gray-600", small ? "text-xs" : "text-sm")} title="Solo queue tier this patch">
      <span
        className={cn(
          "flex items-center justify-center rounded-[5px] font-display font-bold leading-none",
          small ? "h-6 w-6 text-sm" : "h-7 w-7 text-base",
          tier === "S" ? "bg-brush text-white" : tier === "A" ? "bg-gray-900 text-paper" : "bg-gray-200 text-gray-900",
        )}
      >
        {tier}
      </span>
      tier
    </span>
  )
}

/** The build along the bottom of a main card: the core items in order, and which ability to max first. */
function Loadout({ guide }: { guide: Guide }) {
  const { core, max } = glance(guide)
  const spells = SPELLS[guide.championId]
  if (!core.length && !max.length) return null
  const group = "flex flex-col gap-1.5"
  const label = "text-xs text-gray-500"
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      {core.length > 0 && (
        <div className={group}>
          <span className={label}>Core build</span>
          <span className="flex gap-1">
            {core.map((id, i) => (
              <Slot key={`${id}-${i}`} src={itemUrl(id)} name={ITEMS[id]?.name ?? "Item"} size={34} />
            ))}
          </span>
        </div>
      )}
      {spells && max.length > 0 && (
        <div className={group}>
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
                title={`My mastery points on ${c.name}`}
                className="absolute bottom-2.5 left-2.5 rounded-[5px] bg-[#090c0a]/85 px-2 py-1 text-xs text-white/75 backdrop-blur-sm"
              >
                <span className="font-display text-sm font-bold tabular-nums text-white">{mastery}</span> mastery
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
            <div className="flex min-h-7 items-center justify-between gap-3">
              <ClassTag archetype={archetypeOf(c.id)} height={18} />
              <Tier id={c.id} />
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

/** Another champion in Caleb's pool: a smaller card with its tier and core items. */
function PoolCard({ guide }: { guide: Guide }) {
  const c = getChampion(guide.championId)
  const { core } = glance(guide)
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
          <h3 className="truncate text-xl leading-tight">{c.name}</h3>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <ClassTag archetype={archetypeOf(c.id)} height={15} />
            <Tier id={c.id} small />
          </div>
          {guide.draft && <DraftTag />}
          <span className="mt-auto flex gap-1 pt-4">
            {core.slice(0, 3).map((id, i) => (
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
      <h3 className="mb-4 font-sans text-base font-medium text-gray-500">My mains</h3>
      <ul className="grid gap-4 md:grid-cols-2">
        {mainGuides.map((g) => (
          <MainCard key={g.championId} guide={g} />
        ))}
      </ul>
      <h3 className="mb-4 mt-12 font-sans text-base font-medium text-gray-500">Also in my pool</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {moreGuides.map((g) => (
          <PoolCard key={g.championId} guide={g} />
        ))}
      </ul>
    </div>
  )
}
