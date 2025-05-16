import Image from "next/image"
import { Badge } from "@/components/ui/badge"
import type { ChampionData } from "@/lib/types"
import { getChampionSplashUrl } from "@/lib/api"

interface ChampionHeaderProps {
  champion: ChampionData
}

export function ChampionHeader({ champion }: ChampionHeaderProps) {
  return (
    <div className="relative rounded-xl overflow-hidden">
      <div className="absolute inset-0 z-0">
        <Image
          src={getChampionSplashUrl(champion.name.replace(/[^a-zA-Z]/g, "")) || "/placeholder.svg"}
          alt={champion.name}
          fill
          className="object-cover opacity-30"
        />
      </div>

      <div className="relative z-10 p-6">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="relative w-32 h-32 rounded-lg overflow-hidden border-4 border-primary/30">
            <Image src={champion.imageUrl || "/placeholder.svg"} alt={champion.name} fill className="object-cover" />
          </div>

          <div>
            <div className="flex flex-col md:flex-row items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold">{champion.name}</h1>
              <Badge className="bg-primary hover:bg-primary/90">Jungle</Badge>
              <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                Patch {champion.patch}
              </Badge>
            </div>

            <p className="text-muted-foreground mb-4 text-center md:text-left">{champion.description}</p>

            <div className="grid grid-cols-4 gap-4 max-w-md">
              <div className="bg-secondary/80 backdrop-blur-sm rounded-md p-3 text-center">
                <div className="text-lg font-semibold">{champion.tier}</div>
                <div className="text-xs text-muted-foreground">Tier</div>
              </div>
              <div className="bg-secondary/80 backdrop-blur-sm rounded-md p-3 text-center">
                <div className="text-lg font-semibold">{champion.winRate}%</div>
                <div className="text-xs text-muted-foreground">Win Rate</div>
              </div>
              <div className="bg-secondary/80 backdrop-blur-sm rounded-md p-3 text-center">
                <div className="text-lg font-semibold">{champion.pickRate}%</div>
                <div className="text-xs text-muted-foreground">Pick Rate</div>
              </div>
              <div className="bg-secondary/80 backdrop-blur-sm rounded-md p-3 text-center">
                <div className="text-lg font-semibold">{champion.banRate}%</div>
                <div className="text-xs text-muted-foreground">Ban Rate</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
