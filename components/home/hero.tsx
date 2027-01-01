import Link from "next/link"

import Gold from "@/components/gold"
import HeroSearch from "@/components/home/hero-search"
import { AskIcon, GuideIcon, LearnIcon, LookupIcon, TierIcon } from "@/components/home/way-icons"
import JungleMap from "@/components/jungle-map"
import LiveMonster from "@/components/monster/live-monster"
import { ASK_IS_OPEN, LOOKUP_IS_OPEN } from "@/lib/drafts"
import { contents } from "@/lib/fundamentals"
import { writtenGuides } from "@/lib/guides"
import { getSlice } from "@/lib/pro"
import { soloq } from "@/lib/soloq"
import { cn } from "@/lib/utils"

/** Where to go from here, each with something true today rather than a slogan. */
function Ways() {
  const best = soloq?.champions[0]
  const lessons = contents().reduce((n, part) => n + part.entries.length, 0)
  const ways = [
    {
      href: "/tierlist",
      title: "Tier list",
      line: best ? `${best.name} leads at ${best.winRate.toFixed(1)}%` : `${getSlice("all").games} pro games ranked`,
      Icon: TierIcon,
    },
    { href: "/guides", title: "Guides", line: `${writtenGuides().length} champions`, Icon: GuideIcon },
    {
      href: "/fundamentals",
      title: "Learn",
      line: `${lessons} short lessons`,
      Icon: LearnIcon,
    },
    {
      href: "/players",
      title: "Lookup",
      line: LOOKUP_IS_OPEN ? "Your games, scored" : "See an example",
      Icon: LookupIcon,
    },
    ...(ASK_IS_OPEN ? [{ href: "/ask", title: "Ask", line: "Quick answers", Icon: AskIcon }] : []),
  ]
  return (
    <nav aria-label="Start here" className="band max-md:hidden">
      <ul className={cn("wide grid", ways.length > 4 ? "grid-cols-5" : "grid-cols-4")}>
        {ways.map(({ href, title, line, Icon }) => (
          <li key={href} className="border-l first:border-l-0 [&:first-child>a]:pl-0">
            <Link href={href} className="group flex h-full items-center gap-3.5 px-4 py-5 transition-colors hover:bg-ink/[0.04] lg:px-5">
              <span className="max-lg:hidden">
                <Icon />
              </span>
              <span className="min-w-0">
                <span className="block font-display font-semibold leading-tight tracking-tight text-gray-900 underline-offset-4 group-hover:underline">{title}</span>
                <span className="mt-1 block text-[13px] leading-snug text-gray-600">{line}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/**
 * The homepage's opening: what the site gives you, the search, Baron roaring beside them, and the ways into the site. The name
 * stays in the menu bar, with the logo. Then a full first clear to play through. Phones get only the headline and what it rests
 * on: PhoneHome goes on from there.
 */
export default function Hero() {
  return (
    <>
      <section className="wide grid items-center max-md:pt-1 md:!mb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="relative z-10">
          <h1 className="page-title settle lg:text-[2.75rem]">
            <Gold>Jungle</Gold> with a plan.
          </h1>
          <p className="settle mt-1 max-w-[27rem] leading-relaxed text-gray-600 [--d:90ms] md:mt-3 md:text-lg md:leading-relaxed">
            Tier lists, builds and guides for ranked.
          </p>
          <div className="settle mt-7 [--d:130ms] max-md:hidden">
            <HeroSearch />
          </div>
          {soloq && (
            <p className="settle mt-2 text-[13px] text-gray-500 [--d:170ms] md:mt-4 md:text-sm">
              <span className="font-semibold tabular-nums text-gray-900">{soloq.games.toLocaleString("en-US")}</span> ranked games on patch {soloq.patch}
            </p>
          )}
        </div>
        <div className="settle relative -ml-32 -mr-8 -mt-10 h-[30rem] [--d:130ms] [mask-composite:intersect] [mask-image:linear-gradient(#000_72%,transparent_98%),linear-gradient(to_top_right,transparent_23%,#000_30%)] max-md:hidden lg:h-[35rem]">
          <picture className="absolute inset-0 transition-opacity duration-300 [transition-delay:300ms]">
            {/* An empty picture, so phones don't download one they never show. */}
            <source media="(max-width: 767.98px)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" />
            <img
              src="/monsters/hero.webp"
              srcSet="/monsters/hero.webp 1280w, /monsters/hero-2x.webp 2560w"
              sizes="1200px"
              alt="Baron Nashor, roaring"
              className="h-full w-full object-cover"
            />
          </picture>
          <LiveMonster name="hero" />
        </div>
      </section>
      <div className="!mt-0 max-md:hidden">
        <Ways />
      </div>
      <section className="wide max-md:hidden">
        <div className="text-center">
          <h2 className="section-title focus-in">
            Learn a full <Gold>first clear</Gold>
          </h2>
          <p className="mt-2.5 text-gray-600">Pick a jungler and a side, and follow the route camp by camp.</p>
        </div>
        <div className="mx-auto mt-14 w-full max-w-[760px]">
          <JungleMap look="board" />
        </div>
      </section>
    </>
  )
}
