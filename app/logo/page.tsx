import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"

import { Mark, type MarkId } from "@/app/logo/marks"
import Logo from "@/components/logo"
import { SHOW_DRAFTS } from "@/lib/drafts"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Logo ideas", robots: { index: false } }

const OPTIONS: { id: MarkId | "now"; name: string; about: string }[] = [
  { id: "now", name: "Now", about: "The game's jungle icon, redrawn." },
  { id: "camp", name: "A. Camp", about: "A tent with the ward's gem over it: camp and vision in one mark." },
  { id: "brush", name: "B. Brush ward", about: "A ward standing in the brush. Closest to the shape you have now." },
  { id: "vision", name: "C. Vision", about: "A C for Camp that is also the ward's vision ring." },
]

function Any({ id, className, light }: { id: MarkId | "now"; className?: string; light?: boolean }) {
  if (id === "now") return <Logo className={cn(className, light ? "text-[#3f7a2c]" : "text-[#76b256]")} />
  return <Mark id={id} className={className} {...(light && { light: "#5cb556", dark: "#35843a" })} />
}

/** The top of the site and a browser tab, with the logo at the sizes it's really used at. */
function InUse({ id, light }: { id: MarkId | "now"; light?: boolean }) {
  return (
    <div className={cn("flex flex-col justify-center gap-4 p-5", light ? "bg-[#fdfdfc] text-[#171717]" : "bg-[#090c0a] text-[#f5f5f5]")}>
      <div className={cn("flex h-11 w-fit items-center gap-2 rounded-xl border px-3.5", light ? "border-black/10" : "border-white/10")}>
        <Any id={id} light={light} className="h-5 w-5" />
        <span className="whitespace-nowrap font-display text-sm font-semibold tracking-tight">Camp Notes</span>
        <span className="ml-2 whitespace-nowrap text-sm opacity-60 max-md:hidden">Tier list</span>
      </div>
      <div className={cn("flex w-full max-w-52 items-center gap-2 rounded-t-lg px-3 py-2 text-xs", light ? "bg-black/[0.06]" : "bg-white/10")}>
        <Any id={id} light={light} className="h-4 w-4 shrink-0" />
        <span className="truncate opacity-80">Camp Notes | Jungle tier list</span>
      </div>
    </div>
  )
}

const ROWS = [
  { logo: "worlds", tag: "WORLDS", title: "World Champion", short: "Champion", note: "2020, and Finals MVP" },
  { logo: "msi", tag: "MSI", title: "MSI Champion", short: "Champion", note: "2024 and 2025", times: 2 },
  { logo: "ewc", tag: "EWC", title: "Esports World Cup", short: "Champion", note: "2025" },
  { logo: "lck", tag: "LCK", title: "LCK Champion", short: "Champion", note: "2020 to 2026", times: 6 },
]

function Titles({ names }: { names?: boolean }) {
  return (
    <div className="rounded-2xl bg-[#0b0e0c] p-7 text-[#f5f5f5]">
      <p className="text-sm text-white/60">{names ? "With names" : "With logos (now)"}</p>
      <p className="mt-3 font-display text-xl font-semibold tracking-tight">Canyon</p>
      <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
        {ROWS.map((r) => (
          <li key={r.logo} className="flex items-center gap-4 py-3">
            {names ? (
              <span className="flex h-10 w-[4.25rem] shrink-0 items-center justify-center rounded-md bg-gradient-to-b from-[#f2c14e]/[0.16] to-[#f2c14e]/[0.05] font-display text-[13px] font-bold tracking-wide text-[#ffdf8f] shadow-[inset_0_0_0_1px_rgb(242_193_78/0.4)]">{r.tag}</span>
            ) : (
              <span className="relative h-10 w-11 shrink-0">
                <Image src={`/logos/${r.logo}.webp`} alt="" fill sizes="88px" className="object-contain" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold leading-tight">{names ? r.short : r.title}</span>
              <span className="block text-sm text-white/60">{r.note}</span>
            </span>
            {r.times && <span className="font-display text-lg font-semibold text-[#f2c14e]">{r.times}x</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Logo ideas to choose from, on this computer only. Goes away once one is picked. */
export default function LogoIdeas() {
  if (!SHOW_DRAFTS) notFound()
  return (
    <div className="mx-auto max-w-[76rem] px-5 pb-24 pt-28 sm:px-8">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Pick a logo</h1>
      <p className="mt-3 max-w-lg text-gray-600">Each one large, in the menu and in a browser tab, on dark and light, and as an app icon.</p>
      <div className="mt-10 space-y-5">
        {OPTIONS.map((o) => (
          <section key={o.id} aria-label={o.name} className="grid overflow-hidden rounded-2xl border border-gray-200 grid-cols-[minmax(0,1fr)] md:grid-cols-[11.5rem_minmax(0,1fr)_14.5rem_8rem]">
            <div className="flex flex-col justify-center bg-paper p-6">
              <h2 className="font-display text-xl font-semibold tracking-tight">{o.name}</h2>
              <p className="mt-1.5 text-sm text-gray-600">{o.about}</p>
            </div>
            <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] bg-[#090c0a] text-[#f5f5f5]">
              <span className="flex items-center justify-center">
                <Any id={o.id} className="h-24 w-24" />
              </span>
              <InUse id={o.id} />
            </div>
            <InUse id={o.id} light />
            <div className="flex items-center justify-center bg-gray-100 p-4">
              <span className="flex h-24 w-24 items-center justify-center rounded-[22%] bg-gradient-to-b from-[#1d4027] to-[#0f2416] text-[#f1f7e8] shadow-lg">
                <Any id={o.id} className="h-[62%] w-[62%]" />
              </span>
            </div>
          </section>
        ))}
      </div>
      <h2 className="mt-20 font-display text-3xl font-semibold tracking-tight">Titles without the league logos</h2>
      <p className="mt-3 max-w-lg text-gray-600">The same list, with each event&apos;s name in our own lettering.</p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Titles />
        <Titles names />
      </div>
    </div>
  )
}
