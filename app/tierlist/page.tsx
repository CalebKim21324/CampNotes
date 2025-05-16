"use client"

import { Navbar } from "@/components/navbar"
import { ChampionTierlist } from "@/components/champion-tierlist"
import { TierlistFilters } from "@/components/tierlist-filters"

export default function TierlistPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-6">Jungle Champion Tierlist</h1>
        <TierlistFilters />
        <ChampionTierlist />
      </div>
    </main>
  )
}
