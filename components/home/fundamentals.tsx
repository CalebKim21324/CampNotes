import Image from "next/image"
import Link from "next/link"

import { DraftTag, WardView } from "@/components/fundamentals"
import { Monster } from "@/components/monster/monster"
import { SplashArt } from "@/components/motion"
import { itemUrl, spellUrl } from "@/lib/champions"
import { contents, firstCamp, mapRules, pets, published, rules, type MapRule } from "@/lib/fundamentals"
import { cn } from "@/lib/utils"

/** Advice without its highlight marks, and just its first sentence. */
const plain = (text: string) => text.replace(/\*\*/g, "")
const first = (text: string) => plain(text).split(/(?<=[.!?])\s/)[0]

const [buffs, raptors] = firstCamp.starts.map((s) => s.art[0])

/** Each lesson of the first six minutes: a small picture of what it's about, and its point in a line. */
const EARLY: Record<string, { picture: React.ReactNode; text: string }> = {
  pets: {
    picture: (
      <span className="grid h-full grid-cols-3 gap-px">
        {pets.map((p) => (
          <span key={p.itemId} className="relative overflow-hidden">
            <Image src={itemUrl(p.itemId)} alt="" fill sizes="64px" className="scale-[1.14] object-cover" />
          </span>
        ))}
      </span>
    ),
    text: `${pets.map((p) => p.name).join(", ").replace(/, (?=[^,]*$)/, " or ")}: burn, speed or a shield.`,
  },
  [firstCamp.id]: {
    picture: (
      <span className="flex h-full gap-px">
        {[buffs, raptors].map((a) => (
          <span key={a.src} className="relative flex-1 overflow-hidden">
            <SplashArt src={a.src} position={a.position} sizes="130px" />
          </span>
        ))}
      </span>
    ),
    text: "A buff start is safe and simple. A raptor start buys tempo.",
  },
  farm: {
    // Seven tenths of the picture.
    picture: (
      <span className="flex h-full flex-col gap-px text-[11px] font-semibold leading-none">
        <span className="flex h-[30%] items-center justify-center bg-gray-100 text-gray-900">30%</span>
        <span className="flex flex-1 items-center justify-center bg-[#F2C14E] text-base text-[#2b1c00]">70%</span>
      </span>
    ),
    text: "Camps first. Ganks, counterganks and waves get the rest.",
  },
  "second-crab": {
    picture: <SplashArt src="/monsters/scuttle.webp" position="50% 50%" sizes="130px" />,
    text: first(rules.find((r) => r.id === "second-crab")!.body[0]),
  },
  smite: {
    picture: <Image src={spellUrl("SummonerSmite.png")} alt="" fill sizes="64px" className="scale-[1.1] object-cover" />,
    text: "44 CS by then, and it's ready for the second crab fight.",
  },
}

/** What the lesson needs from the game, in the picture's corner: a Control Ward, Smite, or their Flash already used. */
function Corner({ src, used }: { src: string; used?: boolean }) {
  return (
    <span className={cn("absolute right-2.5 top-2.5 h-7 w-7 overflow-hidden rounded-md ring-2 sm:right-3.5 sm:top-3.5 sm:h-9 sm:w-9", used ? "brightness-[0.55] grayscale ring-white/60" : "ring-white/80")}>
      <Image src={src} alt="" width={44} height={44} className="h-full w-full scale-[1.14]" />
    </span>
  )
}

/** Moves a picture up, so its monster's face stays clear of the words over the bottom. */
function Raised({ children }: { children: React.ReactNode }) {
  return <span className="absolute inset-x-0 -top-[18%] bottom-0">{children}</span>
}

/** What each lesson on reading the map looks like. */
const PICTURES: Record<MapRule["id"], React.ReactNode> = {
  baron: <Monster name="baron" className="object-[96%_40%] sm:object-[62%_40%]" sizes="(min-width: 640px) 760px, 680px" />,
  tracking: <WardView box="325 165 440 560" className="h-full" />,
  trading: (
    <span className="flex h-full flex-col gap-px">
      <span className="relative h-[44%] overflow-hidden">
        <SplashArt src="/monsters/drake.webp" position="56% 50%" sizes="330px" />
      </span>
      <span className="relative flex-1 overflow-hidden">
        <SplashArt src="/monsters/blue-buff.webp" position="48% 50%" sizes="400px" />
      </span>
    </span>
  ),
  // Lee Sin catching a laner who came too far up with their wave, and has no Flash
  ganking: (
    <span className="relative block h-full">
      <SplashArt src="/tips/gank.webp" position="50% 50%" still sizes="480px" />
      <Corner src={spellUrl("SummonerFlash.png")} used />
    </span>
  ),
  invading: (
    <Raised>
      <SplashArt src="/monsters/red-buff.webp" position="46% 50%" sizes="520px" />
    </Raised>
  ),
  recalling: (
    <span className="relative block h-full">
      <SplashArt src="/tips/recall.webp" position="50% 50%" still sizes="480px" />
      <Corner src={itemUrl("2055")} />
    </span>
  ),
  "holding-smite": (
    <span className="relative block h-full">
      <Monster name="elder-near" className="object-[42%_50%]" sizes="480px" />
      <Corner src={spellUrl("SummonerSmite.png")} />
    </span>
  ),
}

/** Where each picture goes: Baron biggest, then the two that decide most of the map, then the rest in a row. */
const ORDER: { id: MapRule["id"]; className: string; big?: boolean }[] = [
  { id: "baron", className: "col-span-2 h-[200px] sm:h-[320px] lg:col-span-6", big: true },
  { id: "tracking", className: "h-[180px] sm:h-[260px] lg:col-span-3 lg:h-[320px]" },
  { id: "trading", className: "h-[180px] sm:h-[260px] lg:col-span-3 lg:h-[320px]" },
  { id: "ganking", className: "h-[150px] sm:h-[200px] lg:col-span-3" },
  { id: "invading", className: "h-[150px] sm:h-[200px] lg:col-span-3" },
  { id: "recalling", className: "h-[150px] sm:h-[200px] lg:col-span-3" },
  { id: "holding-smite", className: "h-[150px] sm:h-[200px] lg:col-span-3" },
]

/** The rule in a line, where its own summary leans on what stands next to it on /fundamentals. */
const LINES: Partial<Record<MapRule["id"], string>> = {
  invading: "Only when you know where they are, your lanes can move, and you win the fight.",
}

/** The fundamentals on the homepage: the lessons of the first minutes, and the map in pictures. */
export default function HomeFundamentals() {
  const parts = contents()
  const early = parts[0]
  const later = published(mapRules)
  return (
    <>
      <h3 className="text-lg sm:text-xl">{early.title}</h3>
      <ol className="mt-3 grid max-lg:divide-y lg:mt-6 lg:grid-cols-5 lg:gap-8">
        {early.entries.map((e) => (
          <li key={e.id}>
            <Link href={`/fundamentals#${e.id}`} className="group flex items-center gap-4 py-3 sm:gap-5 lg:block lg:py-0">
              <span className="relative block h-14 w-14 shrink-0 lg:h-16 lg:w-16 overflow-hidden rounded-lg bg-[#0b100d]">{EARLY[e.id]?.picture}</span>
              <span className="min-w-0 lg:mt-4 lg:block">
                <span className="flex items-center gap-3 font-display font-semibold leading-snug tracking-tight text-gray-900 decoration-2 underline-offset-4 group-hover:underline">
                  {e.title}
                  {e.draft && <DraftTag />}
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-gray-600 lg:mt-1">{EARLY[e.id]?.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      {later.length > 0 && (
        <>
          <h3 className="mb-4 mt-9 text-lg sm:mt-12 sm:text-xl">{parts[1]?.title}</h3>
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-12">
            {ORDER.map(({ id, className, big }) => {
              const rule = later.find((r) => r.id === id)
              return (
                rule && (
                  <li key={id} className={className}>
                    <Link href={`/fundamentals#${id}`} className="group relative block h-full overflow-hidden rounded-xl bg-[#0b100d] text-white">
                      <span aria-hidden className="absolute inset-0">{PICTURES[id]}</span>
                      <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent to-70%" />
                      <span className={cn("absolute inset-x-0 bottom-0 block", big ? "p-4 sm:p-6" : "p-3 sm:p-4")}>
                        <span className={cn("block text-balance font-display font-semibold tracking-tight", big ? "max-w-60 text-lg leading-tight sm:text-xl sm:leading-tight" : "text-sm leading-tight sm:text-[15px] sm:leading-tight")}>{rule.title}</span>
                        <span className={cn("mt-1.5 block text-white/80", "max-sm:hidden", big ? "max-w-64 text-sm leading-snug" : "text-[13px] leading-snug")}>{LINES[id] ?? plain(rule.summary)}</span>
                      </span>
                    </Link>
                  </li>
                )
              )
            })}
          </ul>
        </>
      )}
    </>
  )
}
