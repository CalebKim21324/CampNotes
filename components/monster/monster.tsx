import { SplashArt } from "@/components/motion"

import LiveMonster from "./live-monster"
import type { MonsterName } from "./scene"

/** The pictures whose models are in public/monsters/3d */
type Live = Extract<MonsterName, "baron" | "elder" | "elder-near">

/** A monster that moves, filling its frame. The frame needs `relative` and rounded corners, like SplashArt's. */
export function Monster({ name, sizes, className }: { name: Live; sizes: string; className: string }) {
  return (
    <SplashArt src={`/monsters/${name}.webp`} sizes={sizes} className={className}>
      <LiveMonster name={name} />
    </SplashArt>
  )
}
