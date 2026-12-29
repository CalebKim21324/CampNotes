import Link from "next/link"

import JungleMap from "@/components/jungle-map"
import LiveMonster from "@/components/monster/live-monster"
import Title from "@/components/title/title"
import { cn } from "@/lib/utils"

/** Ways the homepage can open, all on the site's plain dotted background. /hero shows each one. */
export const HEROES = { now: "Now", baron: "Baron", board: "Board", open: "Open map" }
export type HeroLook = keyof typeof HEROES

function Words({ size, className, center }: { size: string; className?: string; center?: boolean }) {
  return (
    <div className={cn(center && "flex flex-col items-center text-center", className)}>
      <h1 className={cn(size, "leading-[1.05] tracking-tighter")}>
        <span className="sr-only">Camp Notes</span>
        <Title />
      </h1>
      <p className={cn("settle mt-6 text-base leading-relaxed text-gray-600 [--d:90ms]", center ? "max-w-xl text-balance" : "max-w-sm")}>
        Jungle tier lists built on real games, plus guides and fundamentals from a jungler who climbed to Master.
      </p>
      <div className={cn("settle mt-8 flex flex-wrap gap-3 [--d:170ms]", center && "justify-center")}>
        <Link href="/tierlist" className="press flex h-12 items-center rounded-lg bg-gray-900 px-7 text-sm font-medium text-paper transition-opacity hover:opacity-85">
          See the tier list
        </Link>
        <Link
          href="/guides"
          className="press flex h-12 items-center rounded-lg border bg-paper/60 px-7 text-sm font-medium text-gray-900 backdrop-blur transition-colors hover:bg-gray-100"
        >
          Browse guides
        </Link>
      </div>
    </div>
  )
}

export default function Hero({ look = "now" }: { look?: HeroLook }) {
  if (look === "board")
    return (
      <section className="wide">
        <Words center size="text-[3.25rem] sm:text-[4.5rem] lg:text-[5.5rem]" />
        <div className="settle mx-auto mt-12 w-full max-w-[820px] sm:mt-14 [--d:200ms]">
          <JungleMap look="board" />
        </div>
      </section>
    )
  if (look === "open")
    return (
      <section className="wide grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] md:gap-0">
        <Words size="text-[3rem] sm:text-[3.5rem] lg:text-[4.75rem]" className="relative z-10" />
        <div className="settle mx-auto w-full max-w-[720px] [--d:130ms] md:-mr-10 md:w-[calc(100%+2.5rem)]">
          <JungleMap look="open" />
        </div>
      </section>
    )
  if (look === "baron")
    return (
      <>
        <section className="wide grid items-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <Words size="text-[3.25rem] sm:text-[4rem] lg:text-[5.5rem]" className="relative z-10" />
          <div className="settle relative -mx-5 h-[22rem] [--d:130ms] [mask-image:linear-gradient(#000_72%,transparent_98%)] sm:mx-0 md:-ml-32 md:-mr-8 md:-mt-10 md:h-[34rem] lg:h-[42rem]">
            <img
              src="/monsters/hero.webp"
              srcSet="/monsters/hero.webp 1280w, /monsters/hero-2x.webp 2560w"
              sizes="1200px"
              alt="Baron Nashor, roaring"
              className="absolute inset-0 h-full w-full object-cover object-[50%_50%] transition-opacity duration-300 [transition-delay:300ms]"
            />
            <LiveMonster name="hero" />
          </div>
        </section>
        <section className="wide">
          <div className="text-center">
            <h2 className="text-2xl leading-tight sm:text-[1.75rem]">Learn a full first clear</h2>
            <p className="mt-3 text-gray-600">Pick a jungler and a side, and follow the route camp by camp.</p>
          </div>
          <div className="mx-auto mt-14 w-full max-w-[820px]">
            <JungleMap look="board" />
          </div>
        </section>
      </>
    )
  return (
    <section className="wide grid items-center gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-10">
      <Words size="text-[2.25rem] sm:text-[2.75rem] lg:text-[3.125rem]" />
      <div className="settle mx-auto w-full max-w-[540px] [--d:130ms] md:mr-0">
        <JungleMap />
      </div>
    </section>
  )
}
