import Image from "next/image"
import Link from "next/link"
import { ChevronRight, Info, MessageCircle, Route, Swords } from "lucide-react"

import Gold from "@/components/gold"
import ItemIcon from "@/components/item-icon"
import { PhoneMains } from "@/components/guide-cards"
import { PhoneFundamentals } from "@/components/home/fundamentals"
import LookupDemo from "@/components/lookup/demo"
import LookupField from "@/components/lookup/field"
import Portrait from "@/components/portrait"
import TierLetter, { TIER_COLORS } from "@/components/tier-letter"
import { championSlug, getChampion, splashUrl } from "@/lib/champions"
import { getDdragon } from "@/lib/ddragon"
import { ASK_IS_OPEN, LOOKUP_IS_OPEN } from "@/lib/drafts"
import { contents } from "@/lib/fundamentals"
import { guides, mainGuides } from "@/lib/guides"
import { examplePath } from "@/lib/lookup/made-up"
import { getSoloqBuild } from "@/lib/soloq-builds"
import { cn } from "@/lib/utils"

interface Pick {
  id: string
  name: string
  slug: string
  winRate: number
  /** Share of games they're picked or banned in, in % */
  presence: number
}

/** A section's title, and the way to all of it on the same line. */
function Row({ title, href, all }: { title: React.ReactNode; href: string; all: string }) {
  return (
    <div className="mb-3.5 flex items-center justify-between">
      <h2 className="section-title">{title}</h2>
      <Link href={href} className="-my-2 -mr-1 flex items-center gap-0.5 py-2 text-[13px] text-gray-500">
        {all}
        <ChevronRight aria-hidden className="h-3.5 w-3.5" />
      </Link>
    </div>
  )
}

/**
 * The homepage on phones, under its title. It's a screen of its own rather than the wide page squeezed in: the one jungler to
 * know about, the next few, then each part of the site at the size of a thumb. What a wide page shows at length is a button here.
 */
export default async function PhoneHome({ picks, where }: { picks: Pick[]; where: string }) {
  const [best, ...next] = picks
  const build = getSoloqBuild(best.id)
  const dd = build && (await getDdragon())
  const core = build?.core?.options[0]?.key.split(",").filter(Boolean) ?? []
  const max = build?.skills?.options[0]?.key
  const main = getChampion(mainGuides[0].championId)
  const lessons = contents().reduce((n, part) => n + part.entries.length, 0)
  const ways = [
    ...(ASK_IS_OPEN ? [{ href: "/ask", title: "Ask", line: "Quick answers", Icon: MessageCircle }] : []),
    { href: "/tierlist/pro", title: "Pro play", line: "What pros pick", Icon: Swords },
    { href: `/guides/${championSlug(main.id)}#first-clear`, title: "First clear", line: `${main.name}'s route`, Icon: Route },
    { href: "/about", title: "About", line: "How it works", Icon: Info },
  ]
  return (
    <div className="wide !mt-6 space-y-11 md:hidden">
      <Link href={`/champions/${best.slug}`} className="press block overflow-hidden rounded-xl border bg-paper/70">
        <span className="relative flex h-40 items-end overflow-hidden bg-rift-deep text-white">
          <Image src={splashUrl(best.id)} alt="" fill loading="eager" fetchPriority="high" sizes="(max-width: 767px) 100vw, 1px" className="object-cover object-[50%_22%]" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
          <span className="dark relative flex w-full items-end justify-between p-3.5">
            <span>
              <span className="flex items-center gap-1.5 text-xs text-white/75">
                <span>
                  <TierLetter tier="S" className="text-base leading-none" /> tier, best jungler right now
                </span>
              </span>
              <span className="mt-1 block font-display text-2xl font-semibold leading-none tracking-tight">{best.name}</span>
            </span>
            <span className="text-right">
              <span className="block font-display text-2xl font-semibold leading-none tracking-tight tabular-nums">{best.winRate.toFixed(1)}%</span>
              <span className="mt-1 block text-[11px] leading-none text-white/75">win rate</span>
            </span>
          </span>
        </span>
        {/* Who to pick, and right under it what to build */}
        {dd && core.length > 0 && (
          <span className="flex items-center justify-between px-3.5 py-3 text-[13px] text-gray-600">
            <span className="flex items-center gap-2.5">
              Build
              <span className="flex gap-1">
                {core.map((id) => (
                  <ItemIcon key={id} id={id} name={dd.items[id]?.name ?? "Item"} src={dd.items[id]?.icon} size={28} />
                ))}
              </span>
            </span>
            {max && (
              <span>
                Max <span className="font-semibold text-gray-900">{[...max].join(", ")}</span>
              </span>
            )}
          </span>
        )}
      </Link>

      <section>
        <Row title={<>More <Gold>S tier</Gold> {where}</>} href="/tierlist" all="Tier list" />
        <ul className={cn("grid grid-cols-4", TIER_COLORS.S)}>
          {next.slice(0, 4).map((c) => (
            <li key={c.id} className="min-w-0">
              <Link href={`/champions/${c.slug}`} className="press flex flex-col items-center text-center">
                <Portrait id={c.id} size={62} ring={c.presence} ringColor="var(--t2)" />
                <span className="mt-2 w-full truncate text-[13px] font-medium leading-tight text-gray-900">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <ul className="grid grid-cols-2 gap-2.5">
        {ways.map(({ href, title, line, Icon }) => (
          <li key={href} className="min-w-0 [&:last-child:nth-child(odd)]:col-span-2">
            <Link href={href} className="press flex items-center gap-2.5 rounded-xl border bg-paper/70 px-3 py-3.5">
              <Icon aria-hidden className="h-5 w-5 shrink-0 text-brushink" strokeWidth={1.75} />
              <span className="min-w-0 leading-tight">
                <span className="block text-sm font-semibold text-gray-900">{title}</span>
                <span className="mt-0.5 block text-xs text-gray-500">{line}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <section>
        <Row title={<>My <Gold>guides</Gold></>} href="/guides" all={`All ${guides.length}`} />
        <PhoneMains />
      </section>

      <section>
        <Row title={<Gold>Fundamentals</Gold>} href="/fundamentals" all={`All ${lessons}`} />
        <PhoneFundamentals />
      </section>

      <section>
        <Row title={<>Your <Gold>own games</Gold></>} href={examplePath} all="Full example" />
        {LOOKUP_IS_OPEN ? (
          <LookupField className="mb-3 [&>label]:sr-only" />
        ) : (
          <p className="mb-3 text-[13px] text-gray-500">Every jungle game scored against Challenger. Opens once Riot approves it.</p>
        )}
        <LookupDemo />
      </section>
    </div>
  )
}
