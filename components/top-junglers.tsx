"use client"

import Image from "next/image"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useEffect, useState } from "react"
import { getTopJunglers } from "@/lib/api"
import type { ChampionData } from "@/lib/types"

export function TopJunglers() {
  const [topJunglers, setTopJunglers] = useState<ChampionData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadTopJunglers() {
      try {
        const data = await getTopJunglers()
        setTopJunglers(data)
      } catch (error) {
        console.error("Failed to load top junglers:", error)
      } finally {
        setLoading(false)
      }
    }

    loadTopJunglers()
  }, [])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-primary">Top Jungle Champions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl text-primary">Top Jungle Champions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {topJunglers.map((champion) => (
            <Link key={champion.id} href={`/champion/${champion.slug}`} className="block">
              <div className="bg-secondary rounded-lg p-4 hover:bg-secondary/80 transition">
                <div className="flex items-center">
                  <div className="relative w-16 h-16 mr-4 rounded-lg overflow-hidden">
                    <Image
                      src={champion.imageUrl || "/placeholder.svg"}
                      alt={champion.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-medium text-lg">{champion.name}</h3>
                    <div className="flex items-center mt-1">
                      <div className={`tier-${champion.tier} w-6 h-6 rounded-md flex items-center justify-center mr-2`}>
                        {champion.tier}
                      </div>
                      <span className="text-sm text-muted-foreground">
                        Win: {champion.winRate}% | Pick: {champion.pickRate}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link href="/tierlist" className="text-primary hover:text-primary/80 transition">
            View full jungle tierlist →
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
