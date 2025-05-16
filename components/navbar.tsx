"use client"

import Link from "next/link"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import Image from "next/image"
import { useState, useEffect } from "react"
import { searchChampions } from "@/lib/api"
import type { ChampionData } from "@/lib/types"

export function Navbar() {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<ChampionData[]>([])
  const [showResults, setShowResults] = useState(false)

  useEffect(() => {
    const fetchResults = async () => {
      if (searchQuery.length > 1) {
        try {
          const results = await searchChampions(searchQuery)
          setSearchResults(results || []) // Ensure we always have an array
          setShowResults(true)
        } catch (error) {
          console.error("Error fetching search results:", error)
          setSearchResults([])
          setShowResults(false)
        }
      } else {
        setSearchResults([])
        setShowResults(false)
      }
    }

    fetchResults()
  }, [searchQuery])

  return (
    <nav className="bg-background border-b border-border">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <Link href="/" className="flex items-center text-2xl font-bold text-primary">
              <div className="relative w-8 h-8 mr-2 bg-white rounded-full overflow-hidden">
                <Image
                  src="/images/jungle-icon.png"
                  alt="JungleGG Logo"
                  width={32}
                  height={32}
                  priority
                  unoptimized
                  className="object-contain"
                  onError={(e) => {
                    // Fallback to a text icon if image fails to load
                    e.currentTarget.style.display = "none"
                  }}
                />
              </div>
              JungleGG
            </Link>
            <div className="hidden md:flex space-x-6">
              <Link href="/tierlist" className="text-foreground hover:text-primary transition">
                Tierlist
              </Link>
              <Link href="/guides" className="text-foreground hover:text-primary transition">
                Guides
              </Link>
              <Link href="/ai-coach" className="text-foreground hover:text-primary transition">
                AI Coach
              </Link>
            </div>
          </div>

          <div className="relative w-64">
            <Input
              type="text"
              placeholder="Search champions..."
              className="pl-10 bg-secondary"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchQuery.length > 1 && setShowResults(true)}
              onBlur={() => setTimeout(() => setShowResults(false), 200)}
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />

            {showResults && searchResults.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-card rounded-md border border-border shadow-lg">
                <ul className="py-1">
                  {searchResults.slice(0, 5).map((champion) => (
                    <li key={champion.id}>
                      <Link
                        href={`/champion/${champion.slug}`}
                        className="flex items-center px-4 py-2 hover:bg-secondary"
                      >
                        <div className="relative w-8 h-8 mr-2 rounded-full overflow-hidden">
                          <Image
                            src={champion.imageUrl || "/placeholder.svg?height=32&width=32"}
                            alt={champion.name}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <span>{champion.name}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{champion.championClass}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}
