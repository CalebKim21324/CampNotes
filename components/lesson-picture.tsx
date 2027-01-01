import Image from "next/image"
import { ArrowLeftRight } from "lucide-react"

import { WardView } from "@/components/fundamentals"
import { itemUrl, spellUrl } from "@/lib/champions"
import { pets } from "@/lib/fundamentals"
import { cn } from "@/lib/utils"

const fill = "absolute inset-0"
const word = "font-display font-semibold leading-none tracking-tight tabular-nums text-white"

/** One of our own renders, cropped to its subject. `zoom` brings a small one closer, around the same point. */
function Art({ src, at, zoom = 1, className }: { src: string; at: string; zoom?: number; className?: string }) {
  return (
    <span className={cn("absolute inset-0 overflow-hidden", className)}>
      <Image src={src} alt="" fill sizes="(min-width: 640px) 420px, 240px" className="object-cover" style={{ objectPosition: at, transformOrigin: at, scale: String(zoom) }} />
    </span>
  )
}

/** Two pictures side by side, the first taking `share` of the width. */
function Split({ share, children: [a, b] }: { share: number; children: [React.ReactNode, React.ReactNode] }) {
  return (
    <span className={cn(fill, "flex gap-0.5 bg-white/80")}>
      <span className="relative block overflow-hidden bg-[#0b100d]" style={{ width: `${share}%` }}>{a}</span>
      <span className="relative block flex-1 overflow-hidden bg-[#0b100d]">{b}</span>
    </span>
  )
}

const Smite = ({ className }: { className?: string }) => (
  <Image src={spellUrl("SummonerSmite.png")} alt="" width={64} height={64} className={cn("block rounded-md", className)} />
)

/** From your side of the river into their jungle, on the same map as the clear: to their buff, across from where you last saw them. */
function InvadeMap() {
  return (
    <svg viewBox="520 440 384 240" preserveAspectRatio="xMidYMid slice" className={cn(fill, "h-full w-full")}>
      <image href="/rift.webp" width="1024" height="1024" />
      <rect width="1024" height="1024" fill="#040c06" opacity="0.35" />
      <path d="M592 648Q650 610 672 582T728 552" fill="none" stroke="#dff5c8" strokeWidth="9" strokeLinecap="round" strokeDasharray="0 18" />
      <rect x="566" y="622" width="48" height="48" rx="11" fill="#101613" stroke="#a5d77c" strokeWidth="5" />
      <rect x="735" y="521" width="48" height="48" rx="11" className="fill-danger" stroke="#040c06" strokeWidth="4" />
      <circle cx="759" cy="545" r="7" fill="#fff" />
      <circle cx="590" cy="646" r="7" fill="#dff5c8" />
    </svg>
  )
}

const PICTURES: Record<string, React.ReactNode> = {
  pets: (
    <span className={cn(fill, "flex items-center justify-center gap-[5%] bg-[radial-gradient(circle_at_50%_40%,#22332a,#0b100d)]")}>
      {pets.map((p) => (
        <span key={p.itemId} className="block w-[26%] overflow-hidden rounded-md border-2" style={{ borderColor: p.color }}>
          <Image src={itemUrl(p.itemId)} alt="" width={64} height={64} className="block h-auto w-full scale-[1.1]" />
        </span>
      ))}
    </span>
  ),
  "first-camp": (
    <Split share={50}>
      <Art src="/monsters/red-buff.webp" at="48% 62%" zoom={1.15} />
      <Art src="/monsters/raptors.webp" at="44% 50%" />
    </Split>
  ),
  farm: (
    <Split share={70}>
      <>
        <Art src="/monsters/blue-buff.webp" at="50% 30%" />
        <span className={cn(fill, "bg-gradient-to-t from-black/70 to-transparent to-50%")} />
        <span className={cn(word, "absolute bottom-[8%] left-[6%] text-sm sm:text-2xl")}>70%</span>
      </>
      <>
        <Art src="/tips/gank.webp" at="60% 25%" zoom={1.1} />
        <span className={cn(fill, "bg-gradient-to-t from-black/70 to-transparent to-50%")} />
        <span className={cn(word, "absolute bottom-[8%] left-[10%] text-[10px] sm:text-lg")}>30%</span>
      </>
    </Split>
  ),
  "second-crab": <Art src="/monsters/scuttle.webp" at="50% 30%" />,
  smite: (
    <span className={cn(fill, "flex items-center justify-center gap-[6%] bg-[radial-gradient(circle_at_30%_50%,#4a3a12,#0b100d_70%)]")}>
      <Smite className="h-auto w-[32%]" />
      <span className={cn(word, "text-lg sm:text-3xl")}>1,000</span>
    </span>
  ),
  tracking: <WardView box="385 250 320 200" className="absolute inset-0 h-full max-sm:[&_text]:hidden" />,
  ganking: <Art src="/tips/gank.webp" at="48% 20%" zoom={1.35} />,
  invading: <InvadeMap />,
  recalling: <Art src="/tips/recall.webp" at="50% 25%" zoom={1.3} />,
  trading: (
    <>
      <Split share={50}>
        <Art src="/monsters/drake.webp" at="62% 50%" />
        <Art src="/monsters/scuttle.webp" at="45% 40%" />
      </Split>
      <span className="absolute left-1/2 top-1/2 flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md bg-white text-[#0b100d] sm:h-8 sm:w-8">
        <ArrowLeftRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </span>
    </>
  ),
  "holding-smite": (
    <>
      <Art src="/monsters/elder.webp" at="48% 60%" zoom={1.1} />
      <Smite className="absolute bottom-[8%] right-[5%] h-auto w-[24%] ring-2 ring-[#f2c14e]" />
    </>
  ),
  baron: <Art src="/monsters/baron.webp" at="84% 30%" zoom={1.15} />,
}

/** What a lesson is about, in a picture, with its number in the corner where there's room. Every one has the same frame, so a list of them stays tidy. */
export default function LessonPicture({ id, n, className }: { id: string; n: number; className?: string }) {
  return (
    <span aria-hidden className={cn("relative block aspect-[8/5] shrink-0 overflow-hidden rounded-lg bg-[#0b100d] ring-1 ring-black/10 dark:ring-white/10", className)}>
      {PICTURES[id]}
      <span className="absolute left-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-[5px] bg-[#0b100d]/85 px-1 font-display text-[13px] font-semibold tabular-nums text-[#dff5c8] max-sm:hidden">
        {n}
      </span>
    </span>
  )
}
