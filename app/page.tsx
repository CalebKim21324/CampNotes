import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { getTopJunglers } from "@/lib/api"
import Image from "next/image"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, Award, BarChart2, BookOpen, Compass, Target, Zap } from "lucide-react"

export default async function HomePage() {
  const topJunglers = await getTopJunglers(6)

  return (
    <main className="min-h-screen bg-background">
      <Navbar />

      {/* Hero Section */}
      <section className="relative">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/viego-splash.png"
            alt="Jungle Background"
            fill
            className="object-cover opacity-95"
            style={{ objectPosition: "center 5%" }}
            priority
            onError={(e) => {
              const target = e.target as HTMLImageElement
              target.onerror = null
              target.src = `/placeholder.svg?height=800&width=1600&query=jungle champion splash art`
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-background/80 to-background"></div>
        </div>

        <div className="container mx-auto px-4 py-16 md:py-24 relative z-10">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 text-primary">Dominate the Jungle</h1>
            <p className="text-xl md:text-2xl mb-8 text-muted-foreground">
              Champion tier lists, guides, and AI-powered advice to help you climb the ranks as a jungler.
            </p>
            <div className="flex flex-wrap gap-4">
              <Link href="/tierlist">
                <Button size="lg" className="text-lg">
                  View Tier List
                </Button>
              </Link>
              <Link href="/guides">
                <Button size="lg" variant="outline" className="text-lg">
                  Explore Guides
                </Button>
              </Link>
              <Link href="/ai-coach">
                <Button size="lg" variant="secondary" className="text-lg">
                  AI Coach
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Rest of the page content remains unchanged */}
      {/* Top Junglers Section */}
      <section className="py-12 bg-secondary/20">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center">
              <Award className="h-6 w-6 text-primary mr-2" />
              <h2 className="text-2xl font-bold">Top Jungle Champions</h2>
            </div>
            <Link href="/tierlist" className="text-primary hover:underline flex items-center">
              View Full Tier List <ArrowRight className="ml-1 h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {topJunglers.map((champion) => (
              <Link key={champion.id} href={`/champion/${champion.slug}`}>
                <div className="bg-card border border-border rounded-lg overflow-hidden hover:border-primary transition-colors">
                  <div className="flex items-center p-3">
                    <div className="relative w-16 h-16 rounded-full overflow-hidden mr-3">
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
                      <div className="flex items-center">
                        <div className="font-medium">{champion.name}</div>
                        <div
                          className={`ml-2 px-2 py-0.5 text-xs font-bold rounded-full ${
                            champion.tier === "S"
                              ? "bg-red-500/20 text-red-500"
                              : champion.tier === "A"
                                ? "bg-orange-500/20 text-orange-500"
                                : champion.tier === "B"
                                  ? "bg-yellow-500/20 text-yellow-500"
                                  : "bg-green-500/20 text-green-500"
                          }`}
                        >
                          {champion.tier}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">{champion.championClass}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 text-center text-xs border-t border-border">
                    <div className="py-2 px-1">
                      <div className="font-medium">{champion.winRate}%</div>
                      <div className="text-muted-foreground">Win Rate</div>
                    </div>
                    <div className="py-2 px-1 border-x border-border">
                      <div className="font-medium">{champion.pickRate}%</div>
                      <div className="text-muted-foreground">Pick Rate</div>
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
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Jungle Pathing Diagram */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <div className="flex items-center mb-8">
            <Compass className="h-6 w-6 text-primary mr-2" />
            <h2 className="text-2xl font-bold">Jungle Pathing Fundamentals</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card>
                <CardContent className="p-6">
                  <div className="relative w-full h-64 mb-6 rounded-lg overflow-hidden">
                    <Image
                      src="/images/jungle-pathing-diagram.png"
                      alt="Jungle Pathing Diagram"
                      fill
                      className="object-contain"
                      unoptimized
                    />
                  </div>
                  <h3 className="text-xl font-semibold mb-4">Common Jungle Routes</h3>
                  <div className="space-y-4">
                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <div className="flex items-center mb-1">
                        <Badge className="mr-2">Full Clear</Badge>
                        <span className="text-sm text-muted-foreground">
                          Red → Krugs → Raptors → Wolves → Blue → Gromp
                        </span>
                      </div>
                      <p className="text-sm">
                        Best for scaling junglers like Hecarim, Lillia, and Kayn. Reaches level 4 before scuttle spawn.
                      </p>
                    </div>

                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <div className="flex items-center mb-1">
                        <Badge className="mr-2">3-Camp Gank</Badge>
                        <span className="text-sm text-muted-foreground">Red → Blue → Gromp → Gank</span>
                      </div>
                      <p className="text-sm">
                        Best for early game junglers with strong level 3 ganks like Xin Zhao, Lee Sin, and Jarvan IV.
                      </p>
                    </div>

                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <div className="flex items-center mb-1">
                        <Badge className="mr-2">Buff to Buff</Badge>
                        <span className="text-sm text-muted-foreground">Red → Blue → Gank/Scuttle</span>
                      </div>
                      <p className="text-sm">
                        Best for level 2 gankers or champions that want to contest scuttle early like Warwick and Elise.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <Link href="/guides/jungle-pathing">
                      <Button variant="outline" className="w-full">
                        Learn More About Jungle Pathing
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Target className="h-5 w-5 mr-2 text-primary" />
                    Jungle Tips
                  </CardTitle>
                  <CardDescription>Quick tips to improve your jungle gameplay</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                        1
                      </div>
                      <p className="text-sm">
                        Always keep an eye on the minimap to track enemy movements and gank opportunities.
                      </p>
                    </div>

                    <div className="flex items-start">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                        2
                      </div>
                      <p className="text-sm">
                        Time your camps and objectives to maximize efficiency. Dragon and Herald spawn at 5:00.
                      </p>
                    </div>

                    <div className="flex items-start">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                        3
                      </div>
                      <p className="text-sm">
                        Communicate with your team about your ganking plans and objective priorities.
                      </p>
                    </div>

                    <div className="flex items-start">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                        4
                      </div>
                      <p className="text-sm">
                        Track the enemy jungler's position to counter-gank or invade when they show on the opposite
                        side.
                      </p>
                    </div>

                    <div className="flex items-start">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                        5
                      </div>
                      <p className="text-sm">Prioritize objectives over farm in the mid to late game.</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 bg-secondary/20">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold mb-8 text-center">Master the Jungle with DeepLol.gg</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center">
                  <BarChart2 className="h-5 w-5 mr-2 text-primary" />
                  Champion Tier List
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Stay updated with the latest jungle meta. Our tier list is updated regularly based on win rates, pick
                  rates, and performance across all ranks.
                </p>
                <Link href="/tierlist">
                  <Button variant="outline" className="w-full">
                    Explore Tier List
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center">
                  <BookOpen className="h-5 w-5 mr-2 text-primary" />
                  In-Depth Guides
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Learn jungle fundamentals, advanced techniques, and champion-specific strategies from our
                  comprehensive guides.
                </p>
                <Link href="/guides">
                  <Button variant="outline" className="w-full">
                    Read Guides
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center">
                  <Zap className="h-5 w-5 mr-2 text-primary" />
                  AI Jungle Coach
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Get personalized advice and answers to your jungle questions from our AI coach. Improve your gameplay
                  with tailored recommendations.
                </p>
                <Link href="/ai-coach">
                  <Button variant="outline" className="w-full">
                    Chat with AI Coach
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Climb the Ranks?</h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Start your journey to becoming a better jungler today with our comprehensive resources and tools.
          </p>
          <div className="flex justify-center gap-4">
            <Link href="/tierlist">
              <Button size="lg">Get Started</Button>
            </Link>
            <Link href="/ai-coach">
              <Button size="lg" variant="outline">
                Ask AI Coach
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </main>
  )
}
