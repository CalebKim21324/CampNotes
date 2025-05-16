"use client"

import Image from "next/image"
import Link from "next/link"
import { ChevronUp, ChevronDown, Minus } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useEffect, useState } from "react"
import { getJungleChampions } from "@/lib/api"
import type { ChampionData } from "@/lib/types"

export function ChampionTierlist() {
  const [champions, setChampions] = useState<ChampionData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadChampions() {
      try {
        const data = await getJungleChampions()
        setChampions(data)
      } catch (error) {
        console.error("Failed to load champions:", error)
      } finally {
        setLoading(false)
      }
    }

    loadChampions()
  }, [])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden mt-6">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-16">Rank</TableHead>
            <TableHead>Champion</TableHead>
            <TableHead className="w-24 text-center">Tier</TableHead>
            <TableHead className="w-24 text-center">Win %</TableHead>
            <TableHead className="w-24 text-center">Pick %</TableHead>
            <TableHead className="w-24 text-center">Ban %</TableHead>
            <TableHead className="w-32">Counter</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {champions.map((champion, index) => (
            <TableRow key={champion.id}>
              <TableCell className="font-medium">
                <div className="flex items-center">
                  <span className="mr-2">{index + 1}</span>
                  {champion.rankChange > 0 ? (
                    <ChevronUp className="h-4 w-4 text-green-500" />
                  ) : champion.rankChange < 0 ? (
                    <ChevronDown className="h-4 w-4 text-red-500" />
                  ) : (
                    <Minus className="h-4 w-4 text-gray-500" />
                  )}
                  {champion.rankChange !== 0 && (
                    <span className={`text-xs ml-1 ${champion.rankChange > 0 ? "text-green-500" : "text-red-500"}`}>
                      {Math.abs(champion.rankChange)}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell>
                <Link href={`/champion/${champion.slug}`} className="flex items-center hover:text-primary transition">
                  <div className="relative w-10 h-10 mr-3 rounded-full overflow-hidden">
                    <Image
                      src={champion.imageUrl || "/placeholder.svg"}
                      alt={champion.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <span>{champion.name}</span>
                </Link>
              </TableCell>
              <TableCell className="text-center">
                <div className={`tier-${champion.tier} w-8 h-8 rounded-md flex items-center justify-center mx-auto`}>
                  {champion.tier}
                </div>
              </TableCell>
              <TableCell className="text-center">{champion.winRate}%</TableCell>
              <TableCell className="text-center">{champion.pickRate}%</TableCell>
              <TableCell className="text-center">{champion.banRate}%</TableCell>
              <TableCell>
                <div className="flex space-x-1">
                  {champion.counters.slice(0, 3).map((counter, i) => (
                    <div key={i} className="relative w-8 h-8 rounded-full overflow-hidden">
                      <Image
                        src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/${counter}.png`}
                        alt={counter}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
