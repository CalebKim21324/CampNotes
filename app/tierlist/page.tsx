import { Navbar } from "@/components/navbar"
import { ChampionTierlist } from "@/components/champion-tierlist"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"

export default function TierlistPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-2">Jungle Champion Tier List</h1>
        <p className="text-muted-foreground mb-6">
          Updated for Patch 15.10 - Find the best jungle champions to climb with in the current meta
        </p>

        <Tabs defaultValue="all" className="mb-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <TabsList>
              <TabsTrigger value="all">All Classes</TabsTrigger>
              <TabsTrigger value="assassin">Assassin</TabsTrigger>
              <TabsTrigger value="fighter">Fighter</TabsTrigger>
              <TabsTrigger value="tank">Tank</TabsTrigger>
              <TabsTrigger value="mage">Mage</TabsTrigger>
            </TabsList>

            <div className="flex gap-4">
              <div>
                <Label htmlFor="region" className="text-sm">
                  Region
                </Label>
                <Select defaultValue="global">
                  <SelectTrigger id="region" className="w-[140px]">
                    <SelectValue placeholder="Select region" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="global">Global</SelectItem>
                    <SelectItem value="na">North America</SelectItem>
                    <SelectItem value="euw">Europe West</SelectItem>
                    <SelectItem value="kr">Korea</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="rank" className="text-sm">
                  Rank
                </Label>
                <Select defaultValue="platinum_plus">
                  <SelectTrigger id="rank" className="w-[140px]">
                    <SelectValue placeholder="Select rank" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Ranks</SelectItem>
                    <SelectItem value="platinum_plus">Platinum+</SelectItem>
                    <SelectItem value="diamond_plus">Diamond+</SelectItem>
                    <SelectItem value="master_plus">Master+</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <TabsContent value="all">
            <ChampionTierlist championClass="All" />
          </TabsContent>

          <TabsContent value="assassin">
            <ChampionTierlist championClass="Assassin" />
          </TabsContent>

          <TabsContent value="fighter">
            <ChampionTierlist championClass="Fighter" />
          </TabsContent>

          <TabsContent value="tank">
            <ChampionTierlist championClass="Tank" />
          </TabsContent>

          <TabsContent value="mage">
            <ChampionTierlist championClass="Mage" />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
