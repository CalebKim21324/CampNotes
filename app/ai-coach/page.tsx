import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Sparkles } from "lucide-react"
import Image from "next/image"

export default function AiCoachPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="md:w-1/2">
            <h1 className="text-3xl font-bold text-primary mb-2">AI Jungle Coach</h1>
            <p className="text-muted-foreground mb-6">
              Get personalized jungle advice, champion recommendations, and gameplay analysis from our AI coach
            </p>

            <div className="relative rounded-xl overflow-hidden mb-6">
              <div className="absolute inset-0 z-0">
                <Image
                  src="/images/dragons-battle.png"
                  alt="League of Legends Dragons"
                  fill
                  className="object-cover opacity-20"
                />
              </div>
              <div className="relative z-10 p-6">
                <div className="flex items-center mb-4">
                  <Sparkles className="h-6 w-6 text-primary mr-2" />
                  <h2 className="text-xl font-semibold">How It Works</h2>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      1
                    </div>
                    <p>Describe your playstyle, preferred champions, or specific jungle challenges</p>
                  </li>
                  <li className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      2
                    </div>
                    <p>Optionally upload a replay file or link your League account for personalized analysis</p>
                  </li>
                  <li className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      3
                    </div>
                    <p>Receive tailored advice, optimal jungle paths, and champion recommendations</p>
                  </li>
                </ul>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Sample Questions</CardTitle>
                <CardDescription>Try asking our AI coach questions like these:</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="bg-secondary p-3 rounded-md">"What's the best jungle path for Hecarim?"</div>
                <div className="bg-secondary p-3 rounded-md">
                  "How should I play against an aggressive counter-jungler?"
                </div>
                <div className="bg-secondary p-3 rounded-md">"Which jungle champion is best for my team comp?"</div>
                <div className="bg-secondary p-3 rounded-md">"When should I prioritize ganking vs farming?"</div>
              </CardContent>
            </Card>
          </div>

          <div className="md:w-1/2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Sparkles className="h-5 w-5 text-primary mr-2" />
                  Ask the AI Jungle Coach
                </CardTitle>
                <CardDescription>
                  Describe your jungle question or challenge, and our AI will provide personalized advice
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="e.g., I'm struggling with early game pressure as a jungler. I mainly play Hecarim and Vi. What can I do to improve my early ganks and map presence?"
                  className="min-h-[200px] mb-4"
                />
                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm text-muted-foreground">Optional: Link your League account</div>
                  <Input placeholder="Summoner Name" className="max-w-[200px]" />
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button variant="outline">Upload Replay</Button>
                <Button className="bg-primary hover:bg-primary/90">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Get AI Coaching
                </Button>
              </CardFooter>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Premium Coaching</CardTitle>
                <CardDescription>
                  Upgrade to premium for advanced features and personalized coaching sessions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start">
                  <div className="bg-primary/20 rounded-full p-2 mr-3">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium">Detailed Match Analysis</h3>
                    <p className="text-sm text-muted-foreground">
                      Get in-depth analysis of your jungle pathing, ganking efficiency, and objective control
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-primary/20 rounded-full p-2 mr-3">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium">Personalized Improvement Plan</h3>
                    <p className="text-sm text-muted-foreground">
                      Receive a customized training regimen based on your strengths and weaknesses
                    </p>
                  </div>
                </div>
                <div className="flex items-start">
                  <div className="bg-primary/20 rounded-full p-2 mr-3">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-medium">Champion-Specific Coaching</h3>
                    <p className="text-sm text-muted-foreground">
                      Master your favorite jungle champions with tailored advice and strategies
                    </p>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full bg-primary hover:bg-primary/90">Upgrade to Premium</Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </main>
  )
}
