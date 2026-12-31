import FootageVideo, { type Shot } from "@/components/home/footage-video"

/** The reel's cuts, in seconds. Every champion in it has a guide in the cards right below. */
const SHOTS: Shot[] = [
  { name: "Wukong", from: 0 },
  { name: "Naafiri", from: 8.6 },
  { name: "Wukong", from: 11.4 },
  { name: "Aatrox", from: 17.55 },
  { name: "Naafiri", from: 24.7 },
  { name: "Wukong", from: 30.35 },
  { name: "Naafiri", from: 35.7 },
]

/**
 * Kills from Caleb's own games over the title of the guides. The whole picture shows at every width, never zoomed to fill:
 * on very wide screens its sides sink into the dark instead. The words sit under the action, where the picture has faded.
 * Dark in both themes, since they lie on footage.
 */
export default function Footage({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark relative isolate overflow-hidden bg-[#090c0a] text-ink">
      <div className="relative mx-auto aspect-[3/2] max-w-[100rem] sm:aspect-[12/5]">
        <FootageVideo src="/clips/fights" phone="/clips/fights-phone" poster="/clips/fights.webp" shots={SHOTS} className="absolute inset-0" />
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-px [background:linear-gradient(to_top,#090c0a_2%,transparent_34%),linear-gradient(to_bottom,#090c0a,transparent_20%),linear-gradient(to_right,#090c0a,transparent_16%,transparent_84%,#090c0a)]"
        />
      </div>
      <div className="wide relative -mt-6 pb-24 sm:-mt-20 sm:pb-36 lg:-mt-24">{children}</div>
    </div>
  )
}
