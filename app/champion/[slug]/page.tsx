"use client"

import { Navbar } from "@/components/navbar"
import { ChampionHeader } from "@/components/champion-header"
import { ChampionBuild } from "@/components/champion-build"
import { ChampionStats } from "@/components/champion-stats"
import { ChampionCounters } from "@/components/champion-counters"
import { AiAdvice } from "@/components/ai-advice"
import { getChampionData } from "@/lib/api"
import { useEffect, useState } from "react"
import type { ChampionData } from "@/lib/types"

export default function ChampionPage({ params }: { params: { slug: string } }) {
  const [championData, setChampionData] = useState<ChampionData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadChampionData() {
      try {
        const data = await getChampionData(params.slug)
        setChampionData(data)
      } catch (error) {
        console.error("Failed to load champion data:", error)
      } finally {
        setLoading(false)
      }
    }

    loadChampionData()
  }, [params.slug])

  if (loading) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
          </div>
        </div>
      </main>
    )
  }

  if (!championData) {
    return (
      <main className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-3xl font-bold text-primary mb-6">Champion not found</h1>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <ChampionHeader champion={championData} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          <div className="lg:col-span-2">
            <ChampionBuild champion={championData} />
            <ChampionCounters champion={championData} className="mt-8" />
          </div>
          <div className="lg:col-span-1">
            <ChampionStats champion={championData} />
            <AiAdvice champion={championData} className="mt-8" />
          </div>
        </div>
      </div>
    </main>
  )
}
