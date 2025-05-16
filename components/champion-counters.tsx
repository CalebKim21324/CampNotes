import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ChampionData } from "@/lib/types"

interface ChampionCountersProps {
  champion: ChampionData
  className?: string
}

export function ChampionCounters({ champion, className = "" }: ChampionCountersProps) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-2xl text-primary">Matchups</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="counters">
          <TabsList className="mb-4">
            <TabsTrigger value="counters">Counters</TabsTrigger>
            <TabsTrigger value="countered-by">Countered By</TabsTrigger>
            <TabsTrigger value="synergies">Synergies</TabsTrigger>
          </TabsList>

          <TabsContent value="counters">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {champion.counters.map((counter, index) => (
                <div key={index} className="bg-secondary rounded-lg p-3">
                  <div className="flex items-center">
                    <div className="relative w-12 h-12 rounded-md overflow-hidden mr-3">
                      <Image
                        src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/${counter}.png`}
                        alt={counter}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h4 className="font-medium">{counter}</h4>
                      <div className="text-xs text-green-600">Win Rate: 58.2%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="countered-by">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {champion.counteredBy.map((counter, index) => (
                <div key={index} className="bg-secondary rounded-lg p-3">
                  <div className="flex items-center">
                    <div className="relative w-12 h-12 rounded-md overflow-hidden mr-3">
                      <Image
                        src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/${counter}.png`}
                        alt={counter}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h4 className="font-medium">{counter}</h4>
                      <div className="text-xs text-red-500">Win Rate: 42.8%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="synergies">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {champion.synergies.map((synergy, index) => (
                <div key={index} className="bg-secondary rounded-lg p-3">
                  <div className="flex items-center">
                    <div className="relative w-12 h-12 rounded-md overflow-hidden mr-3">
                      <Image
                        src={`https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/${synergy.champion}.png`}
                        alt={synergy.champion}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h4 className="font-medium">{synergy.champion}</h4>
                      <div className="text-xs text-muted-foreground">{synergy.role}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
