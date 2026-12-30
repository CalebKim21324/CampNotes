import Link from "next/link"

import JungleMap from "@/components/jungle-map"
import LiveMonster from "@/components/monster/live-monster"
import Title from "@/components/title/title"
import { buttons, primary, secondary } from "@/lib/button"
import { cn } from "@/lib/utils"

/** The homepage's opening: the name with its ward, Baron roaring beside it, and a full first clear to play through below. */
export default function Hero() {
  return (
    <>
      <section className="wide grid items-center md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="relative z-10">
          <h1 className="text-[2.75rem] leading-[1.05] tracking-tighter sm:text-[3.25rem] lg:text-[4.25rem]">
            <span className="sr-only">Camp Notes</span>
            <Title />
          </h1>
          <p className="settle mt-5 max-w-sm text-base sm:mt-6 leading-relaxed text-gray-600 [--d:90ms]">
            Jungle tier lists built on real games, plus guides and fundamentals from a jungler who climbed to Master.
          </p>
          <div className={cn(buttons, "settle mt-7 [--d:170ms]")}>
            <Link href="/tierlist" className={primary}>
              See the tier list
            </Link>
            <Link href="/guides" className={secondary}>
              Browse guides
            </Link>
          </div>
        </div>
        <div className="settle relative -mx-5 -mt-3 h-[18rem] [--d:130ms] [mask-composite:intersect] [mask-image:linear-gradient(#000_72%,transparent_98%),linear-gradient(to_top_right,transparent_23%,#000_30%)] sm:mx-0 md:-ml-32 md:-mr-8 md:-mt-10 md:h-[32rem] lg:h-[38rem]">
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
          <p className="mt-2.5 text-gray-600">Pick a jungler and a side, and follow the route camp by camp.</p>
        </div>
        <div className="mx-auto mt-10 w-full max-w-[760px] sm:mt-14">
          <JungleMap look="board" />
        </div>
      </section>
    </>
  )
}
