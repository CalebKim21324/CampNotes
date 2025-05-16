import { Navbar } from "@/components/navbar"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Image from "next/image"

export default function GuidesPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-2">Jungle Guides</h1>
        <p className="text-muted-foreground mb-6">
          Learn how to master the jungle with our comprehensive guides and tutorials
        </p>

        <Tabs defaultValue="beginner" className="mt-6">
          <TabsList className="mb-6">
            <TabsTrigger value="beginner">Beginner</TabsTrigger>
            <TabsTrigger value="intermediate">Intermediate</TabsTrigger>
            <TabsTrigger value="advanced">Advanced</TabsTrigger>
          </TabsList>

          <TabsContent value="beginner">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <GuideCard
                title="Jungle Basics"
                description="Learn the fundamentals of jungling in League of Legends"
                image="/images/jungle-monsters.png"
                author="JungleGG Team"
                date="May 10, 2025"
              />
              <GuideCard
                title="Jungle Pathing 101"
                description="Understanding efficient jungle routes and why they matter"
                image="/images/jungle-monsters.png"
                author="JungleGG Team"
                date="May 12, 2025"
              />
              <GuideCard
                title="Ganking Fundamentals"
                description="How to execute successful ganks and support your laners"
                image="/images/jungle-monsters.png"
                author="JungleGG Team"
                date="May 15, 2025"
              />
            </div>
          </TabsContent>

          <TabsContent value="intermediate">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <GuideCard
                title="Counter-Jungling Strategies"
                description="Learn how to invade and disrupt the enemy jungler"
                image="/images/jungle-monsters.png"
                author="JungleGG Team"
                date="May 18, 2025"
              />
              <GuideCard
                title="Objective Control"
                description="Master dragon and herald timing for maximum impact"
                image="/images/dragons-battle.png"
                author="JungleGG Team"
                date="May 20, 2025"
              />
              <GuideCard
                title="Tracking the Enemy Jungler"
                description="Advanced techniques to predict enemy jungle movements"
                image="/images/jungle-monsters.png"
                author="JungleGG Team"
                date="May 22, 2025"
              />
            </div>
          </TabsContent>

          <TabsContent value="advanced">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <GuideCard
                title="Jungle Diff: Creating Game Impact"
                description="How to consistently create a jungle advantage in every game"
                image="/images/dragons-battle.png"
                author="JungleGG Team"
                date="May 25, 2025"
              />
              <GuideCard
                title="Macro Decision Making"
                description="Late-game decision making for jungle carries"
                image="/images/lee-sin-banner.png"
                author="JungleGG Team"
                date="May 28, 2025"
              />
              <GuideCard
                title="Team Coordination"
                description="Coordinating with your team for objective control and team fights"
                image="/images/dragons-battle.png"
                author="JungleGG Team"
                date="May 30, 2025"
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}

interface GuideCardProps {
  title: string
  description: string
  image: string
  author: string
  date: string
}

function GuideCard({ title, description, image, author, date }: GuideCardProps) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-48 w-full">
        <Image src={image || "/placeholder.svg"} alt={title} fill className="object-cover" />
      </div>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>{author}</span>
          <span>{date}</span>
        </div>
      </CardContent>
    </Card>
  )
}
