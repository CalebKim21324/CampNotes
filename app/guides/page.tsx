import { Navbar } from "@/components/navbar"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Image from "next/image"
import Link from "next/link"

export default function GuidesPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-4">Jungle Guides</h1>
        <p className="text-muted-foreground mb-8 text-lg">
          Learn from our comprehensive guides to improve your jungle skills and climb the ranks.
        </p>

        <Tabs defaultValue="basics" className="mb-8">
          <TabsList className="mb-6">
            <TabsTrigger value="basics">Basics</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
            <TabsTrigger value="champions">Champion Guides</TabsTrigger>
            <TabsTrigger value="pathing">Pathing</TabsTrigger>
          </TabsList>

          <TabsContent value="basics">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Link href="/guides/jungle-basics">
                <Card className="h-full hover:border-primary transition-colors overflow-hidden">
                  <div className="relative h-48">
                    <Image src="/images/summoners-rift-map.png" alt="Jungle Basics" fill className="object-cover" />
                  </div>
                  <CardContent className="p-4">
                    <h2 className="text-xl font-semibold mb-2">Jungle Basics</h2>
                    <p className="text-muted-foreground mb-4">
                      Learn the fundamentals of jungling in League of Legends to dominate the map and carry your team to
                      victory.
                    </p>
                    <div className="flex items-center text-sm text-primary">Read Guide →</div>
                  </CardContent>
                </Card>
              </Link>

              <Link href="/guides/jungle-pathing">
                <Card className="h-full hover:border-primary transition-colors overflow-hidden">
                  <div className="relative h-48">
                    <Image
                      src="/images/jungle-pathing-diagram.png"
                      alt="Jungle Pathing"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <CardContent className="p-4">
                    <h2 className="text-xl font-semibold mb-2">Jungle Pathing 101</h2>
                    <p className="text-muted-foreground mb-4">
                      Understanding efficient jungle routes and why they matter for maximizing your impact on the game.
                    </p>
                    <div className="flex items-center text-sm text-primary">Read Guide →</div>
                  </CardContent>
                </Card>
              </Link>
            </div>
          </TabsContent>

          <TabsContent value="advanced">
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              Advanced guides coming soon...
            </div>
          </TabsContent>

          <TabsContent value="champions">
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              Champion-specific guides coming soon...
            </div>
          </TabsContent>

          <TabsContent value="pathing">
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              Detailed pathing guides coming soon...
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
