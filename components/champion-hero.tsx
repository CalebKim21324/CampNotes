import Image from "next/image"

import ClassTag from "@/components/class-tag"
import { archetypeOf } from "@/lib/archetypes"
import { fullSplashUrl, splashUrl } from "@/lib/champions"
import { cn } from "@/lib/utils"

/**
 * A champion's splash across the top of the page, dissolving into it. The parent needs `relative`. `whole` takes the splash as
 * painted, from its top right, for a champion Riot's centered art doesn't show well.
 */
export function HeroArt({ id, skin, whole }: { id: string; skin?: number; whole?: boolean }) {
  return (
    <div
      className="absolute left-1/2 top-0 h-full w-screen -translate-x-1/2 overflow-hidden rounded-b-xl bg-[#090c0a] dark:rounded-none dark:bg-transparent"
      aria-hidden="true"
    >
      <div className="hero-art absolute inset-y-0 right-0 w-full md:w-[78%]">
        <div className="hero-drift absolute inset-0">
          <Image
            src={(whole ? fullSplashUrl : splashUrl)(id, skin)}
            alt=""
            fill
            priority
            sizes="100vw"
            className={cn("object-cover", whole ? "object-[100%_0]" : "object-[50%_22%]")}
          />
        </div>
      </div>
    </div>
  )
}

/**
 * Full-width splash art with the champion's name over it. Always uses the dark palette, because most
 * splash art is dark. In dark mode it melts into the page; in light mode it's a rounded dark panel.
 */
export default function ChampionHero({ id, skin, whole, name, children }: { id: string; skin?: number; whole?: boolean; name: string; children: React.ReactNode }) {
  return (
    <div className="relative -mt-24 mb-8 sm:-mt-32 sm:mb-10">
      <HeroArt id={id} skin={skin} whole={whole} />
      <header className="dark relative flex min-h-[380px] flex-col justify-end pb-7 pt-48 sm:min-h-[500px] sm:pb-12">
        <ClassTag archetype={archetypeOf(id)} height={22} className="mb-3 self-start" />
        <h1 className="text-[2rem] leading-tight tracking-tighter sm:text-[2.5rem]">{name}</h1>
        {children}
      </header>
    </div>
  )
}
