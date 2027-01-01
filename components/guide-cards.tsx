import Image from "next/image"
import Link from "next/link"

import ClassTag from "@/components/class-tag"
import { DraftTag } from "@/components/fundamentals"
import { SplashArt } from "@/components/motion"
import Portrait from "@/components/portrait"
import TierLetter from "@/components/tier-letter"
import { archetypeOf } from "@/lib/archetypes"
import { championSlug, fullSplashUrl, getChampion, itemUrl, spellUrl } from "@/lib/champions"
import { ITEMS, SPELLS } from "@/lib/guide-data"
import { glance, guideSkin, mainGuides, moreGuides, STANDS, type Guide } from "@/lib/guides"
import { masteryOf } from "@/lib/owner"
import { getSoloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

/*
 * Guide cards read like a champion's loadout screen: the art, the class, its solo queue tier, the plan in one line,
 * and the build as a row of slots along the bottom, the way the item bar sits at the bottom of the game. Only the core
 * legendary items: no keystone, no boots, no win rate (Caleb keeps the cards simple). On /guides they're flat panels; the
 * homepage shows the mains as big loading-screen cards instead.
 */

/** The win condition's first sentence, without its highlight marks. */
const hookOf = (text: string) => text.replace(/\*\*/g, "").split(/(?<=[.!?])\s/)[0]
/** Data Dragon writes some titles in lowercase ("the Monkey King"): start them all with a capital. */
const titleOf = (title: string) => title.charAt(0).toUpperCase() + title.slice(1)

/** A main in their skin, head to toe, in a card that's taller than it is wide. */
const TallArt = ({ id }: { id: string }) => <SplashArt src={fullSplashUrl(id, guideSkin(id))} position={`${STANDS[id] ?? "50%"} 0`} still sizes="1215px" />

/** One square slot: an item or an ability. */
function Slot({ src, name, size, label }: { src: string; name: string; size: number; label?: string }) {
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-[5px] border bg-gray-100" style={{ width: size, height: size }} title={name}>
      {/* The icons have a rim of their own, so they're zoomed past it. */}
      <Image src={src} alt={name} width={size} height={size} className="block scale-[1.14]" />
      {label && (
        <span className="absolute bottom-0 right-0 rounded-tl-[4px] bg-black/75 px-[3px] text-[10px] font-semibold leading-[13px] text-white">
          {label}
        </span>
      )}
    </span>
  )
}

/** The champion's solo queue tier: its letter on a tile, then the word. */
export function Tier({ id, small }: { id: string; small?: boolean }) {
  const tier = getSoloq(id)?.tier
  if (!tier) return null
  return (
    <span className={cn("flex shrink-0 items-center gap-1.5 text-gray-600", small ? "text-xs" : "text-sm")} title="Solo queue tier this patch">
      <TierLetter tier={tier} className={small ? "text-lg leading-none" : "text-xl leading-none"} />
      tier
    </span>
  )
}

/** The build along the bottom of a main card: the core items in order, and which ability to max first. */
function Loadout({ guide, small }: { guide: Guide; small?: boolean }) {
  const { core, max } = glance(guide)
  const spells = SPELLS[guide.championId]
  if (!core.length && !max.length) return null
  const group = "flex flex-col gap-1.5"
  const label = cn("text-xs text-gray-500", small && "sr-only")
  const size = small ? 26 : 34
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      {core.length > 0 && (
        <div className={group}>
          <span className={label}>Core build</span>
          <span className="flex gap-1">
            {core.map((id, i) => (
              <Slot key={`${id}-${i}`} src={itemUrl(id)} name={ITEMS[id]?.name ?? "Item"} size={size} />
            ))}
          </span>
        </div>
      )}
      {spells && max.length > 0 && (
        <div className={group}>
          <span className={label}>Skill order</span>
          <span className="flex gap-1" aria-label={`Max ${max.join(", then ")}`}>
            {max.map((key) => (
              <Slot key={key} src={spellUrl(spells[key].image)} name={spells[key].name} size={size} label={key} />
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
          <div className="relative w-[28%] shrink-0 bg-gray-100 sm:w-[36%]">
            <TallArt id={c.id} />
            {mastery && (
              <span
                title={`My mastery points on ${c.name}`}
                className="absolute bottom-2.5 left-2.5 rounded-[5px] max-sm:hidden bg-[#090c0a]/85 px-2 py-1 text-xs text-white/75 backdrop-blur-sm"
              >
                <span className="font-display text-sm font-semibold tabular-nums text-white">{mastery}</span> mastery
              </span>
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-6">
            <div className="flex min-h-7 items-center justify-between gap-3">
              <ClassTag archetype={archetypeOf(c.id)} height={17} />
              <Tier id={c.id} small />
            </div>
            <h3 className="mt-1 text-lg leading-tight sm:mt-4 sm:text-2xl sm:leading-tight">{c.name}</h3>
            <p className="mt-0.5 text-sm text-gray-500 max-sm:hidden">{titleOf(c.title)}</p>
            <p className="mt-3.5 line-clamp-5 text-gray-700 max-sm:hidden sm:text-base sm:leading-relaxed">
              {hook ? hookOf(hook) : "Being written."}
            </p>
            {guide.draft && <DraftTag />}
            {/* On phones the build goes beside the art too, without its labels. */}
            <div className="mt-2.5 sm:hidden">
              <Loadout guide={guide} small />
            </div>
          </div>
        </div>
        <div className="border-t bg-gray-50/80 px-6 py-4 max-sm:hidden">
          <Loadout guide={guide} />
        </div>
      </Link>
    </li>
  )
}

/** Another champion in Caleb's pool on phones: a slim row, so the mains above stay the big ones. */
function PoolRow({ guide }: { guide: Guide }) {
  const c = getChampion(guide.championId)
  const { core } = glance(guide)
  return (
    <li>
      <Link href={`/guides/${championSlug(c.id)}`} className="flex items-center gap-3 px-3 py-2">
        <Portrait id={c.id} size={36} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{c.name}</span>
        {guide.draft && <DraftTag />}
        <span className="flex gap-1">
          {core.slice(0, 3).map((id, i) => (
            <Slot key={`${id}-${i}`} src={itemUrl(id)} name={ITEMS[id]?.name ?? "Item"} size={22} />
          ))}
        </span>
        <span className="flex w-11 justify-end">
          <Tier id={c.id} small />
        </span>
      </Link>
    </li>
  )
}

/** Another champion in Caleb's pool on wider screens: a smaller card with its tier and core items. */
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
          <SplashArt id={c.id} skin={guideSkin(c.id)} sizes="(min-width: 1024px) 460px, (min-width: 640px) 33vw, 1px" className="object-[50%_22%]" />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="truncate text-xl leading-tight">{c.name}</h3>
          <div className="mt-2 flex items-center justify-between gap-2">
            <ClassTag archetype={archetypeOf(c.id)} height={15} />
            <Tier id={c.id} small />
          </div>
          {guide.draft && <DraftTag />}
          <span className="mt-auto flex gap-1 pt-3">
            {core.slice(0, 3).map((id, i) => (
              <Slot key={`${id}-${i}`} src={itemUrl(id)} name={ITEMS[id]?.name ?? "Item"} size={26} />
            ))}
          </span>
        </div>
      </Link>
    </li>
  )
}

/**
 * A main as a loading-screen card, in the Master border Caleb earned on them (game files, via CommunityDragon). The art sits
 * inside the border's opening, measured on its 440 x 748 frame: 20px in at the sides, 14px at the top, 8px at the bottom, so
 * its edges hide under the border while the crest overlaps it, as in game. Only the name and mastery: the plan and the build
 * would cover the art.
 */
function FramedCard({ guide }: { guide: Guide }) {
  const c = getChampion(guide.championId)
  const mastery = masteryOf(c.id)
  return (
    <li>
      <Link href={`/guides/${championSlug(c.id)}`} className="group relative block aspect-[440/748] text-white transition-[translate] duration-500 ease-out hover:-translate-y-1.5 motion-reduce:transition-none">
        <span className="absolute inset-x-[4.55%] bottom-[1.07%] top-[1.87%] overflow-hidden rounded-[3%/1.8%] bg-[#0b100d]">
          <TallArt id={c.id} />
          <span className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/50 via-20% to-transparent to-45%" />
        </span>
        <Image src="/frames/master.png" alt="" fill sizes="290px" className="pointer-events-none select-none" />
        <span className="absolute inset-x-[10%] bottom-[6.5%] flex flex-col sm:bottom-[7.5%]">
          <ClassTag archetype={archetypeOf(c.id)} height={18} className="dark mb-2 self-start max-lg:hidden" />
          <span className="whitespace-nowrap font-display text-xs font-semibold leading-tight tracking-tight sm:text-xl sm:leading-tight lg:text-2xl lg:leading-tight">{c.name}</span>
          {/* Keeps its line without mastery, so the names stand level. */}
          <span className="mt-0.5 h-5 text-sm tabular-nums text-white/75 max-sm:hidden">{mastery && `${mastery} mastery`}</span>
        </span>
      </Link>
    </li>
  )
}

/** The mains in a row, on a phone's homepage. */
export function PhoneMains() {
  return (
    <ul className="grid grid-cols-4 gap-1.5">
      {mainGuides.map((g) => (
        <FramedCard key={g.championId} guide={g} />
      ))}
    </ul>
  )
}

/** The guides on the homepage: the mains in their frames, then the rest of the pool and the way to all of them. */
export function HomeGuides() {
  const all = [...mainGuides, ...moreGuides].map((g) => g.championId)
  const tile = "group relative flex h-16 items-end overflow-hidden rounded-lg p-2 text-[13px] font-semibold leading-tight sm:h-24 sm:p-3 sm:text-sm"
  return (
    <>
      <ul className="grid grid-cols-4 gap-1.5 sm:gap-3 lg:gap-5">
        {mainGuides.map((g) => (
          <FramedCard key={g.championId} guide={g} />
        ))}
      </ul>
      <ul className="mt-1.5 grid grid-cols-3 gap-1.5 sm:mt-4 sm:gap-3 lg:mt-6 lg:grid-cols-6">
        {moreGuides.map((g) => (
          <li key={g.championId}>
            <Link href={`/guides/${championSlug(g.championId)}`} className={cn(tile, "bg-[#0b100d] text-white")}>
              <SplashArt id={g.championId} skin={guideSkin(g.championId)} sizes="720px" className="object-[50%_20%]" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              <span className="relative">{getChampion(g.championId).name}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/guides" className={cn(tile, "bg-[#0b100d] text-white")}>
            {/* Every champion with a guide, as a leaning wall of portraits */}
            <span aria-hidden className="absolute -left-4 -top-7 flex w-[130%] -rotate-[9deg] flex-col gap-1.5 transition-transform duration-700 ease-out group-hover:-translate-x-3 motion-reduce:transition-none">
              {[0, 1, 2].map((row) => (
                <span key={row} className="flex gap-1.5" style={{ marginLeft: row * -22 }}>
                  {[...all, ...all].slice(row * 4, row * 4 + 7).map((id, i) => (
                    <span key={i} className="shrink-0 overflow-hidden rounded-md">
                      <Portrait id={id} size={46} />
                    </span>
                  ))}
                </span>
              ))}
            </span>
            <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />
            <span className="relative">See all {all.length} guides</span>
          </Link>
        </li>
      </ul>
    </>
  )
}

export default function GuideCards({ className }: { className?: string }) {
  return (
    <div className={className}>
      <h3 className="mb-3 font-sans text-sm font-medium text-gray-500 sm:mb-4 sm:text-base">My mains</h3>
      <ul className="grid gap-2 sm:gap-4 md:grid-cols-2">
        {mainGuides.map((g) => (
          <MainCard key={g.championId} guide={g} />
        ))}
      </ul>
      <h3 className="mb-2.5 mt-6 font-sans text-sm font-medium text-gray-500 sm:mb-4 sm:mt-12 sm:text-base">Also in my pool</h3>
      <ul className="divide-y rounded-xl border bg-paper/70 sm:hidden">
        {moreGuides.map((g) => (
          <PoolRow key={g.championId} guide={g} />
        ))}
      </ul>
      <ul className="grid grid-cols-3 gap-3 max-sm:hidden lg:grid-cols-5 lg:gap-4">
        {moreGuides.map((g) => (
          <PoolCard key={g.championId} guide={g} />
        ))}
      </ul>
    </div>
  )
}
