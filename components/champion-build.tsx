import Image from "next/image"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ChampionData } from "@/lib/types"
import { getItemImageUrl, getRuneImageUrl, getRunePathImageUrl } from "@/lib/api"

interface ChampionBuildProps {
  champion: ChampionData
}

export function ChampionBuild({ champion }: ChampionBuildProps) {
  const { recommendedItems, recommendedRunes, summonerSpells, skillOrder } = champion

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl text-primary">Jungle Build</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="recommended">
          <TabsList className="mb-4">
            <TabsTrigger value="recommended">Recommended</TabsTrigger>
            <TabsTrigger value="highest-win">Highest Win</TabsTrigger>
            <TabsTrigger value="most-popular">Most Popular</TabsTrigger>
          </TabsList>

          <TabsContent value="recommended" className="space-y-6">
            {/* Runes */}
            <div>
              <h3 className="text-lg font-medium mb-3">Runes</h3>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <div className="bg-secondary rounded-lg p-4">
                    <div className="flex justify-center mb-2">
                      <div className="relative w-16 h-16 rounded-full overflow-hidden">
                        <Image
                          src={getRunePathImageUrl(recommendedRunes?.primaryPath || "Precision")}
                          alt="Primary Path"
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=64&width=64"
                          }}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-2 mb-4">
                      {recommendedRunes?.primaryRunes?.map((rune, i) => (
                        <div key={i} className="relative w-12 h-12 rounded-full overflow-hidden mx-auto">
                          <Image
                            src={
                              getRuneImageUrl(recommendedRunes.primaryPath, rune) ||
                              "/placeholder.svg?height=48&width=48"
                            }
                            alt={rune}
                            fill
                            className="object-cover"
                            unoptimized
                            onError={(e) => {
                              e.currentTarget.src = "/placeholder.svg?height=48&width=48"
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="bg-secondary rounded-lg p-4">
                    <div className="flex justify-center mb-2">
                      <div className="relative w-16 h-16 rounded-full overflow-hidden">
                        <Image
                          src={getRunePathImageUrl(recommendedRunes?.secondaryPath || "Domination")}
                          alt="Secondary Path"
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=64&width=64"
                          }}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {recommendedRunes?.secondaryRunes?.map((rune, i) => (
                        <div key={i} className="relative w-10 h-10 rounded-full overflow-hidden mx-auto">
                          <Image
                            src={
                              getRuneImageUrl(recommendedRunes.secondaryPath, rune) ||
                              "/placeholder.svg?height=40&width=40"
                            }
                            alt={rune}
                            fill
                            className="object-cover"
                            unoptimized
                            onError={(e) => {
                              e.currentTarget.src = "/placeholder.svg?height=40&width=40"
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Core Items */}
            <div>
              <h3 className="text-lg font-medium mb-3">Core Items</h3>
              <div className="bg-secondary rounded-lg p-4">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-sm text-muted-foreground">Build Order</h4>
                  <div className="text-sm text-primary">Win Rate: {champion.winRate}%</div>
                </div>
                <div className="flex space-x-2 items-center">
                  {recommendedItems?.coreItems?.map((itemId, i) => (
                    <div key={i} className="flex flex-col items-center">
                      <div className="relative w-16 h-16 rounded-md overflow-hidden">
                        <Image
                          src={getItemImageUrl(itemId) || "/placeholder.svg?height=64&width=64"}
                          alt="Item"
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=64&width=64"
                          }}
                        />
                      </div>
                      <div className="text-xs mt-1 text-center">{i + 1} Core</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Summoner Spells */}
            <div>
              <h3 className="text-lg font-medium mb-3">Summoner Spells</h3>
              <div className="bg-secondary rounded-lg p-4">
                <div className="flex space-x-4">
                  {summonerSpells?.map((spell, i) => (
                    <div key={i} className="flex flex-col items-center">
                      <div className="relative w-12 h-12 rounded-md overflow-hidden">
                        <Image
                          src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/spell/${spell}.png`}
                          alt={spell}
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=48&width=48"
                          }}
                        />
                      </div>
                      <div className="text-xs mt-1 text-center">{spell.replace("Summoner", "")}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Skill Order */}
            <div>
              <h3 className="text-lg font-medium mb-3">Skill Order</h3>
              <div className="bg-secondary rounded-lg p-4">
                <div className="grid grid-cols-4 gap-2 mb-4">
                  <div className="relative w-12 h-12 rounded-md overflow-hidden mx-auto">
                    <Image
                      src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/spell/${champion.name.replace(/[^a-zA-Z]/g, "")}Q.png`}
                      alt="Q Skill"
                      fill
                      className="object-cover"
                      unoptimized
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder.svg?height=48&width=48"
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-center text-xs py-0.5">Q</div>
                  </div>
                  <div className="relative w-12 h-12 rounded-md overflow-hidden mx-auto">
                    <Image
                      src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/spell/${champion.name.replace(/[^a-zA-Z]/g, "")}W.png`}
                      alt="W Skill"
                      fill
                      className="object-cover"
                      unoptimized
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder.svg?height=48&width=48"
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-center text-xs py-0.5">W</div>
                  </div>
                  <div className="relative w-12 h-12 rounded-md overflow-hidden mx-auto">
                    <Image
                      src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/spell/${champion.name.replace(/[^a-zA-Z]/g, "")}E.png`}
                      alt="E Skill"
                      fill
                      className="object-cover"
                      unoptimized
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder.svg?height=48&width=48"
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-center text-xs py-0.5">E</div>
                  </div>
                  <div className="relative w-12 h-12 rounded-md overflow-hidden mx-auto">
                    <Image
                      src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/spell/${champion.name.replace(/[^a-zA-Z]/g, "")}R.png`}
                      alt="R Skill"
                      fill
                      className="object-cover"
                      unoptimized
                      onError={(e) => {
                        e.currentTarget.src = "/placeholder.svg?height=48&width=48"
                      }}
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-black/70 text-center text-xs py-0.5">R</div>
                  </div>
                </div>
                <div className="grid grid-cols-18 gap-1">
                  {skillOrder?.map((skill, i) => (
                    <div key={i} className="text-center">
                      <div className="text-xs text-muted-foreground mb-1">{i + 1}</div>
                      <div className="bg-primary/20 text-primary rounded-sm text-xs py-1">{skill}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Jungle Path */}
            <div>
              <h3 className="text-lg font-medium mb-3">Optimal Jungle Path</h3>
              <div className="bg-secondary rounded-lg p-4">
                <div className="flex flex-col space-y-2">
                  <div className="flex items-center space-x-2">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                      1
                    </div>
                    <div>Red Buff</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                      2
                    </div>
                    <div>Krugs</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                      3
                    </div>
                    <div>Raptors</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                      4
                    </div>
                    <div>Wolves</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                      5
                    </div>
                    <div>Blue Buff</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                      6
                    </div>
                    <div>Gromp</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                      7
                    </div>
                    <div>Scuttle Crab</div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="highest-win">
            <div className="flex items-center justify-center h-40 text-muted-foreground">
              Similar content to Recommended tab with highest win rate builds
            </div>
          </TabsContent>

          <TabsContent value="most-popular">
            <div className="flex items-center justify-center h-40 text-muted-foreground">
              Similar content to Recommended tab with most popular builds
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
