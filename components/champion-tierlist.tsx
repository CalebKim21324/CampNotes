"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { getChampionsByClass } from "@/lib/api"
import type { ChampionData } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

interface ChampionTierlistProps {
  championClass: string
}

export function ChampionTierlist({ championClass }: ChampionTierlistProps) {
  const [champions, setChampions] = useState<ChampionData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchChampions = async () => {
      setLoading(true)
      try {
        const data = await getChampionsByClass(championClass)
        setChampions(data)
      } catch (error) {
        console.error("Error fetching champions:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchChampions()
  }, [championClass])

  // Group champions by tier
  const tierGroups = {
    S: champions.filter((champion) => champion.tier === "S"),
    A: champions.filter((champion) => champion.tier === "A"),
    B: champions.filter((champion) => champion.tier === "B"),
    C: champions.filter((champion) => champion.tier === "C"),
  }

  if (loading) {
    return <TierlistSkeleton />
  }

  return (
    <div className="space-y-6">
      {Object.entries(tierGroups).map(([tier, championsInTier]) => (
        <div key={tier}>
          <div className="flex items-center mb-2">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mr-3 ${
                tier === "S"
                  ? "bg-red-500/20 text-red-500 ring-2 ring-red-500" // Changed to red with ring for emphasis
                  : tier === "A"
                    ? "bg-orange-500/20 text-orange-500" // Changed to orange
                    : tier === "B"
                      ? "bg-yellow-500/20 text-yellow-500" // Kept yellow
                      : "bg-green-500/20 text-green-500" // Changed to green
              }`}
            >
              {tier}
            </div>
            <h2 className="text-xl font-bold">
              {tier} Tier{" "}
              <span className="text-muted-foreground font-normal text-sm">({championsInTier.length} Champions)</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {championsInTier.map((champion) => (
              <Link key={champion.id} href={`/champion/${champion.slug}`}>
                <Card
                  className={`hover:border-primary transition-colors ${tier === "S" ? "border-red-500 shadow-md shadow-red-500/20" : ""}`}
                >
                  <CardContent className="p-0">
                    <div className="flex items-center p-3">
                      <div className="relative w-12 h-12 rounded-full overflow-hidden mr-3">
                        <Image
                          src={champion.imageUrl || "/placeholder.svg?height=64&width=64"}
                          alt={champion.name}
                          fill
                          className="object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.onerror = null
                            target.src = `/placeholder.svg?height=64&width=64&query=champion icon`
                          }}
                        />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{champion.name}</div>
                        <div className="text-xs text-muted-foreground">{champion.championClass}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-primary">{champion.winRate}%</div>
                        <div className="text-xs text-muted-foreground">Win Rate</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 text-center text-xs border-t border-border">
                      <div className="py-2 px-1">
                        <div className="font-medium">{champion.pickRate}%</div>
                        <div className="text-muted-foreground">Pick Rate</div>
                      </div>
                      <div className="py-2 px-1 border-x border-border">
                        <div className="font-medium">{champion.banRate}%</div>
                        <div className="text-muted-foreground">Ban Rate</div>
                      </div>
                      <div className="py-2 px-1">
                        <div className="font-medium flex items-center justify-center">
                          {champion.rankChange > 0 ? (
                            <span className="text-green-500">↑{champion.rankChange}</span>
                          ) : champion.rankChange < 0 ? (
                            <span className="text-red-500">↓{Math.abs(champion.rankChange)}</span>
                          ) : (
                            <span>-</span>
                          )}
                        </div>
                        <div className="text-muted-foreground">Change</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function TierlistSkeleton() {
  return (
    <div className="space-y-6">
      {["S", "A", "B", "C"].map((tier) => (
        <div key={tier}>
          <div className="flex items-center mb-2">
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center font-bold mr-3 ${
                tier === "S"
                  ? "bg-red-500/20 text-red-500 ring-2 ring-red-500" // Changed to red with ring
                  : tier === "A"
                    ? "bg-orange-500/20 text-orange-500" // Changed to orange
                    : tier === "B"
                      ? "bg-yellow-500/20 text-yellow-500" // Kept yellow
                      : "bg-green-500/20 text-green-500" // Changed to green
              }`}
            >
              {tier}
            </div>
            <h2 className="text-xl font-bold">
              {tier} Tier <Skeleton className="inline-block w-20 h-4 align-middle" />
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: tier === "S" ? 4 : tier === "A" ? 6 : tier === "B" ? 5 : 3 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <CardContent className="p-0">
                  <div className="flex items-center p-3">
                    <Skeleton className="w-12 h-12 rounded-full mr-3" />
                    <div className="flex-1">
                      <Skeleton className="w-24 h-4 mb-1" />
                      <Skeleton className="w-16 h-3" />
                    </div>
                    <div className="text-right">
                      <Skeleton className="w-12 h-4 mb-1 ml-auto" />
                      <Skeleton className="w-16 h-3 ml-auto" />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 text-center border-t border-border">
                    <div className="py-2 px-1">
                      <Skeleton className="w-10 h-3 mx-auto mb-1" />
                      <Skeleton className="w-14 h-2 mx-auto" />
                    </div>
                    <div className="py-2 px-1 border-x border-border">
                      <Skeleton className="w-10 h-3 mx-auto mb-1" />
                      <Skeleton className="w-14 h-2 mx-auto" />
                    </div>
                    <div className="py-2 px-1">
                      <Skeleton className="w-10 h-3 mx-auto mb-1" />
                      <Skeleton className="w-14 h-2 mx-auto" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
