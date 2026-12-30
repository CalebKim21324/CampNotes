import Link from "next/link"

import { SplashArt } from "@/components/motion"
import type { Tier } from "@/lib/tiers"
import { cn } from "@/lib/utils"

export interface Gap {
  id: string
  name: string
  slug: string
  soloq: Tier
  pro: Tier
  /** Share of pro games they were picked in the jungle or banned, in % */
  drafted: number
  /** Win rate in solo queue, in % */
  wins: number
}

/** One side's verdict: its tier, and the number behind it. Whoever rates them higher has the filled tile. */
function Verdict({ who, tier, why, look }: { who: string; tier: Tier; why: string; look: string }) {
  return (
    <span className="flex items-center gap-2 max-[350px]:gap-1.5 sm:w-[7.5rem] sm:gap-2.5 lg:max-xl:w-auto">
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-display text-base font-semibold sm:h-9 sm:w-9", look)}>{tier}</span>
      <span className="whitespace-nowrap text-xs leading-tight text-gray-600 dark:text-white/75">
        <span className="block sm:text-sm sm:font-medium sm:text-gray-900 dark:sm:text-white">{who}</span>
        <span className="mt-0.5 hidden sm:block lg:max-xl:hidden">{why}</span>
      </span>
    </span>
  )
}

/** Champions one side rates higher, each a strip of its art with both verdicts next to it. The art only fades out in the dark. */
export default function TierGap({ title, gaps, pro }: { title: string; gaps: Gap[]; pro?: boolean }) {
  return (
    <div>
      <h3 className="flex items-center gap-2.5 text-base sm:text-lg">
        <span aria-hidden className={cn("h-3 w-3 rounded-[3px]", pro ? "bg-[#F2C14E]" : "bg-gray-900")} />
        {title}
      </h3>
      <ul className="mt-3.5 space-y-2.5 sm:mt-4 sm:space-y-3">
        {gaps.map((g) => (
          <li key={g.id}>
            <Link
              href={`/champions/${g.slug}`}
              className="group relative isolate flex h-[5.25rem] items-center overflow-hidden rounded-xl bg-white text-gray-900 ring-1 ring-inset ring-gray-200 transition-shadow duration-300 hover:ring-gray-400 dark:bg-[#0e1210] dark:text-white dark:ring-white/10 dark:hover:ring-white/45 sm:h-24"
            >
              <span aria-hidden className="absolute inset-y-0 left-0 -z-10 w-[34%] [clip-path:polygon(0_0,100%_0,calc(100%-1.25rem)_100%,0_100%)] max-[350px]:w-[28%] dark:w-[42%] dark:[clip-path:none] dark:[mask-image:linear-gradient(to_right,#000_45%,transparent)] xl:w-[29%] dark:xl:w-[38%]">
                <SplashArt id={g.id} sizes="560px" className="object-[50%_16%]" />
              </span>
              <span className="ml-[37%] flex flex-1 flex-col gap-1.5 pr-3 max-[350px]:ml-[31%] sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pr-5 lg:max-xl:flex-col lg:max-xl:items-start lg:max-xl:gap-2 xl:ml-[31%]">
                <span className="whitespace-nowrap font-display text-base font-semibold leading-tight tracking-tight sm:text-lg">{g.name}</span>
                <span className="flex gap-3 max-[350px]:gap-2.5">
                  <Verdict who="Pros" tier={g.pro} why={`${g.drafted.toFixed(0)}% of drafts`} look={pro ? "bg-[#F2C14E] text-[#2b1c00]" : "text-[#8a5a05] ring-1 ring-inset ring-[#c98a14]/70 dark:text-[#f2c14e] dark:ring-[#f2c14e]/55"} />
                  <Verdict who="Solo queue" tier={g.soloq} why={`${g.wins.toFixed(1)}% wins`} look={pro ? "text-gray-900 ring-1 ring-inset ring-gray-400 dark:text-white dark:ring-white/45" : "bg-gray-900 text-white dark:bg-white dark:text-[#0b100d]"} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
