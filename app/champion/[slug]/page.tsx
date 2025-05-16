import { Navbar } from "@/components/navbar"
import { ChampionHeader } from "@/components/champion-header"
import { ChampionBuild } from "@/components/champion-build"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getChampionData } from "@/lib/api"
import { notFound } from "next/navigation"

interface ChampionPageProps {
  params: {
    slug: string
  }
}

export default async function ChampionPage({ params }: ChampionPageProps) {
  const champion = await getChampionData(params.slug)

  if (!champion) {
    notFound()
  }

  // Ensure aiAdvice exists
  const aiAdvice = champion.aiAdvice || {
    earlyGame: "No early game advice available.",
    midGame: "No mid game advice available.",
    lateGame: "No late game advice available.",
    proTips: ["No pro tips available."],
  }

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <ChampionHeader champion={champion} />

        <div className="mt-8">
          <Tabs defaultValue="overview">
            <TabsList className="mb-6">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="builds">Builds</TabsTrigger>
              <TabsTrigger value="matchups">Matchups</TabsTrigger>
              <TabsTrigger value="guides">Guides</TabsTrigger>
              <TabsTrigger value="stats">Stats</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                  <ChampionBuild champion={champion} />

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-2xl text-primary">AI Jungle Advice</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Tabs defaultValue="early">
                        <TabsList className="mb-4">
                          <TabsTrigger value="early">Early Game</TabsTrigger>
                          <TabsTrigger value="mid">Mid Game</TabsTrigger>
                          <TabsTrigger value="late">Late Game</TabsTrigger>
                          <TabsTrigger value="tips">Pro Tips</TabsTrigger>
                        </TabsList>

                        <TabsContent value="early">
                          <p className="text-muted-foreground">{aiAdvice.earlyGame}</p>
                        </TabsContent>
                        <TabsContent value="mid">
                          <p className="text-muted-foreground">{aiAdvice.midGame}</p>
                        </TabsContent>
                        <TabsContent value="late">
                          <p className="text-muted-foreground">{aiAdvice.lateGame}</p>
                        </TabsContent>
                        <TabsContent value="tips">
                          <ul className="space-y-2">
                            {(aiAdvice.proTips || []).map((tip, index) => (
                              <li key={index} className="flex items-start">
                                <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                                  {index + 1}
                                </div>
                                <p className="text-muted-foreground">{tip}</p>
                              </li>
                            ))}
                          </ul>
                        </TabsContent>
                      </Tabs>
                    </CardContent>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Champion Stats</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm">Early Game</span>
                            <span className="text-sm">{champion.earlyGameRating || 0}/10</span>
                          </div>
                          <div className="h-2 bg-secondary rounded-full">
                            <div
                              className="h-2 bg-primary rounded-full"
                              style={{ width: `${((champion.earlyGameRating || 0) / 10) * 100}%` }}
                            ></div>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm">Mid Game</span>
                            <span className="text-sm">{champion.midGameRating || 0}/10</span>
                          </div>
                          <div className="h-2 bg-secondary rounded-full">
                            <div
                              className="h-2 bg-primary rounded-full"
                              style={{ width: `${((champion.midGameRating || 0) / 10) * 100}%` }}
                            ></div>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm">Late Game</span>
                            <span className="text-sm">{champion.lateGameRating || 0}/10</span>
                          </div>
                          <div className="h-2 bg-secondary rounded-full">
                            <div
                              className="h-2 bg-primary rounded-full"
                              style={{ width: `${((champion.lateGameRating || 0) / 10) * 100}%` }}
                            ></div>
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1">
                            <span className="text-sm">Difficulty</span>
                            <span className="text-sm">{champion.difficulty || 0}/10</span>
                          </div>
                          <div className="h-2 bg-secondary rounded-full">
                            <div
                              className="h-2 bg-primary rounded-full"
                              style={{ width: `${((champion.difficulty || 0) / 10) * 100}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Counters</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-sm font-medium mb-2">Strong Against</h3>
                          <div className="flex flex-wrap gap-2">
                            {(champion.counters || []).length > 0 ? (
                              champion.counters.map((counter, index) => (
                                <div key={index} className="bg-secondary/50 text-sm rounded-md px-2 py-1">
                                  {counter}
                                </div>
                              ))
                            ) : (
                              <div className="text-muted-foreground text-sm">No data available</div>
                            )}
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-medium mb-2">Weak Against</h3>
                          <div className="flex flex-wrap gap-2">
                            {(champion.counteredBy || []).length > 0 ? (
                              champion.counteredBy.map((counter, index) => (
                                <div key={index} className="bg-secondary/50 text-sm rounded-md px-2 py-1">
                                  {counter}
                                </div>
                              ))
                            ) : (
                              <div className="text-muted-foreground text-sm">No data available</div>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Synergies</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {(champion.synergies || []).length > 0 ? (
                          champion.synergies.map((synergy, index) => (
                            <div
                              key={index}
                              className="flex justify-between items-center bg-secondary/50 rounded-md px-3 py-2"
                            >
                              <span>{synergy.champion}</span>
                              <span className="text-xs text-muted-foreground">{synergy.role}</span>
                            </div>
                          ))
                        ) : (
                          <div className="text-muted-foreground text-sm">No synergy data available</div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="builds">
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Detailed builds coming soon...
              </div>
            </TabsContent>

            <TabsContent value="matchups">
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Matchup data coming soon...
              </div>
            </TabsContent>

            <TabsContent value="guides">
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Champion guides coming soon...
              </div>
            </TabsContent>

            <TabsContent value="stats">
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Detailed statistics coming soon...
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </main>
  )
}
