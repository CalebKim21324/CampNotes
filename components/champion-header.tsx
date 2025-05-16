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
          src={champion.splashUrl || getChampionSplashUrl(champion.name.replace(/[^a-zA-Z]/g, ""))}
          alt={champion.name}
          fill
          className="object-cover object-center"
          style={{ objectPosition: "center 25%" }} // Center on face
          onError={(e) => {
            // Fallback to a placeholder if the image fails to load
            const target = e.target as HTMLImageElement
            target.onerror = null // Prevent infinite loop
            target.src = `/placeholder.svg?height=500&width=1000&query=champion splash art`
          }}
        />
      </div>

      <div className="relative z-10 p-6 bg-gradient-to-t from-background/90 to-transparent">
        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="relative w-32 h-32 rounded-lg overflow-hidden border-4 border-primary/30">
            <Image
              src={champion.imageUrl || "/placeholder.svg?height=128&width=128"}
              alt={champion.name}
              fill
              className="object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement
                target.onerror = null
                target.src = `/placeholder.svg?height=128&width=128&query=champion icon`
              }}
            />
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
