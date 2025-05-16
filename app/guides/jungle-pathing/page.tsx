import { Navbar } from "@/components/navbar"
import { Card, CardContent } from "@/components/ui/card"
import Image from "next/image"
import Link from "next/link"

export default function JunglePathingPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/guides" className="text-primary hover:underline">
            ← Back to Guides
          </Link>
        </div>

        <h1 className="text-3xl font-bold text-primary mb-4">Jungle Pathing 101</h1>
        <p className="text-muted-foreground mb-8 text-lg">
          Understanding efficient jungle routes and why they matter for maximizing your impact on the game.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4">What is Jungle Pathing?</h2>
                <div className="relative w-full h-64 mb-6 rounded-lg overflow-hidden">
                  <Image
                    src="/images/jungle-pathing-diagram.png"
                    alt="Jungle Pathing Diagram"
                    fill
                    className="object-cover"
                    unoptimized
                    onError={(e) => {
                      e.currentTarget.src = "/placeholder.svg?height=300&width=600"
                    }}
                  />
                </div>
                <p className="mb-4">
                  Jungle pathing refers to the route and order in which you clear jungle camps. Efficient pathing is
                  crucial for maximizing your gold, experience, and map presence while minimizing downtime.
                </p>

                <h3 className="text-xl font-semibold mb-2">Why Pathing Matters:</h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>
                    <span className="font-medium">Efficiency:</span> Proper pathing minimizes travel time between camps
                    and maximizes experience gain
                  </li>
                  <li>
                    <span className="font-medium">Tempo:</span> Good pathing helps you reach level 3 (or other power
                    spikes) quickly for early ganks
                  </li>
                  <li>
                    <span className="font-medium">Objective Control:</span> Efficient routes position you near important
                    objectives when they spawn
                  </li>
                  <li>
                    <span className="font-medium">Counter-Jungling:</span> Understanding pathing helps you predict and
                    counter the enemy jungler
                  </li>
                </ul>

                <div className="bg-secondary/50 p-4 rounded-lg mb-6">
                  <h3 className="text-lg font-semibold mb-2">Factors That Influence Pathing</h3>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>
                      <span className="font-medium">Champion Pick:</span> Different champions have different clear
                      speeds and strengths
                    </li>
                    <li>
                      <span className="font-medium">Lane Matchups:</span> Gankable lanes may influence your early
                      pathing
                    </li>
                    <li>
                      <span className="font-medium">Enemy Jungler:</span> Adapting to counter or avoid the enemy jungler
                    </li>
                    <li>
                      <span className="font-medium">Objective Spawns:</span> Positioning for scuttle crabs, dragons, and
                      heralds
                    </li>
                    <li>
                      <span className="font-medium">Game State:</span> Adapting your path based on how the game is
                      developing
                    </li>
                  </ul>
                </div>

                <h3 className="text-xl font-semibold mb-4">Common Jungle Paths</h3>

                <div className="space-y-6 mb-6">
                  <div>
                    <h4 className="text-lg font-medium mb-2">Full Clear (Red Side Start)</h4>
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        1
                      </div>
                      <div className="flex-1 h-1 bg-secondary relative">
                        <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: "100%" }}></div>
                      </div>
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        7
                      </div>
                    </div>
                    <p className="text-sm mb-2">Red → Krugs → Raptors → Wolves → Blue → Gromp → Scuttle</p>
                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <p className="text-sm">
                        <span className="font-medium">Best for:</span> Champions with good clear speed (Hecarim, Kayn,
                        Lillia). Reaches level 4 before scuttle spawn.
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-medium mb-2">Full Clear (Blue Side Start)</h4>
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        1
                      </div>
                      <div className="flex-1 h-1 bg-secondary relative">
                        <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: "100%" }}></div>
                      </div>
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        7
                      </div>
                    </div>
                    <p className="text-sm mb-2">Blue → Gromp → Wolves → Raptors → Red → Krugs → Scuttle</p>
                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <p className="text-sm">
                        <span className="font-medium">Best for:</span> Mana-dependent champions (Fiddlesticks, Amumu,
                        Zac). Reaches level 4 before scuttle spawn.
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-medium mb-2">3-Camp into Gank</h4>
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        1
                      </div>
                      <div className="flex-1 h-1 bg-secondary relative">
                        <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: "43%" }}></div>
                      </div>
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        7
                      </div>
                    </div>
                    <p className="text-sm mb-2">Red → Blue → Gromp → Gank</p>
                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <p className="text-sm">
                        <span className="font-medium">Best for:</span> Early game junglers with strong level 3 ganks
                        (Xin Zhao, Lee Sin, Jarvan IV).
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-medium mb-2">Buff-to-Buff-to-Gromp</h4>
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        1
                      </div>
                      <div className="flex-1 h-1 bg-secondary relative">
                        <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: "43%" }}></div>
                      </div>
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        7
                      </div>
                    </div>
                    <p className="text-sm mb-2">Red → Blue → Gromp → Gank/Scuttle</p>
                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <p className="text-sm">
                        <span className="font-medium">Best for:</span> Champions that want to contest scuttle or gank
                        early (Warwick, Elise, Rek'Sai).
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-lg font-medium mb-2">Level 2 Cheese Gank</h4>
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        1
                      </div>
                      <div className="flex-1 h-1 bg-secondary relative">
                        <div className="absolute inset-y-0 left-0 bg-primary" style={{ width: "14%" }}></div>
                      </div>
                      <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs">
                        7
                      </div>
                    </div>
                    <p className="text-sm mb-2">Red → Gank Mid/Top</p>
                    <div className="bg-secondary/30 p-3 rounded-lg">
                      <p className="text-sm">
                        <span className="font-medium">Best for:</span> Champions with strong level 2 ganks (Jarvan IV,
                        Shaco, Twitch). High risk, high reward strategy.
                      </p>
                    </div>
                  </div>
                </div>

                <h3 className="text-xl font-semibold mb-4">Jungle Pathing Diagram</h3>
                <div className="relative w-full h-96 mb-6 rounded-lg overflow-hidden border border-border">
                  <Image
                    src="/images/jungle-ganking-paths.png"
                    alt="Jungle Ganking Paths"
                    fill
                    className="object-contain"
                    unoptimized
                    onError={(e) => {
                      e.currentTarget.src = "/placeholder.svg?height=400&width=800"
                    }}
                  />
                </div>
                <p className="text-sm text-muted-foreground mb-6">
                  Diagram showing common jungle paths and ganking routes on Summoner's Rift. The colored arrows indicate
                  different pathing options based on your starting position and champion.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4">Adapting Your Path</h2>
                <p className="mb-6">
                  While having standard paths is important, the best junglers adapt their pathing based on the game
                  state and opportunities that arise.
                </p>

                <div className="space-y-6 mb-6">
                  <div className="bg-secondary/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 text-primary">Vertical Jungling</h3>
                    <p className="mb-2">
                      Taking the same-side camps as the enemy jungler when they show on the opposite side of the map.
                    </p>
                    <h4 className="font-medium mb-1">When to use:</h4>
                    <ul className="list-disc pl-6">
                      <li>When you spot the enemy jungler on the opposite side</li>
                      <li>When your laners have priority and can help if needed</li>
                      <li>When playing a strong duelist who can win 1v1s</li>
                    </ul>
                  </div>

                  <div className="bg-secondary/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 text-primary">Objective-Focused Pathing</h3>
                    <p className="mb-2">Clearing camps that position you near upcoming objectives.</p>
                    <h4 className="font-medium mb-1">When to use:</h4>
                    <ul className="list-disc pl-6">
                      <li>30-45 seconds before dragon or herald spawns</li>
                      <li>When your team has priority around the objective</li>
                      <li>When playing champions with good objective secure (Nunu, Cho'Gath)</li>
                    </ul>
                  </div>

                  <div className="bg-secondary/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 text-primary">Lane-Focused Pathing</h3>
                    <p className="mb-2">Pathing towards lanes with high gank potential or that need assistance.</p>
                    <h4 className="font-medium mb-1">When to use:</h4>
                    <ul className="list-disc pl-6">
                      <li>When a lane has good setup for ganks (CC, enemy has no escape)</li>
                      <li>When a lane is being pressured and needs help</li>
                      <li>When a lane has snowball potential (Riven, Irelia, etc.)</li>
                    </ul>
                  </div>
                </div>

                <h3 className="text-xl font-semibold mb-4">Tracking the Enemy Jungler</h3>
                <p className="mb-4">
                  Understanding common jungle paths allows you to predict where the enemy jungler is likely to be, even
                  without vision.
                </p>

                <div className="bg-secondary/30 p-4 rounded-lg mb-6">
                  <h4 className="font-medium mb-2">Tips for Tracking:</h4>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>Note which lane leashed for the enemy jungler to determine their starting buff</li>
                    <li>Watch which lanes the enemy jungler ganks first to understand their pathing</li>
                    <li>Check CS numbers when the enemy jungler shows on the map to estimate their clear</li>
                    <li>Place deep wards at common path intersections (buff entrances, river)</li>
                    <li>Communicate with your team about enemy jungler sightings</li>
                  </ul>
                </div>

                <div className="bg-primary/10 p-4 rounded-lg border border-primary/20">
                  <h3 className="text-lg font-semibold mb-2 text-primary">Pro Tip</h3>
                  <p>
                    The minimap is your most valuable tool as a jungler. Develop the habit of checking it every few
                    seconds to track enemy movements, lane states, and potential opportunities. This awareness will
                    dramatically improve your pathing decisions and overall impact on the game.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Champion-Specific Paths</h2>
                <div className="space-y-4">
                  <div className="bg-secondary/30 p-3 rounded-lg">
                    <div className="flex items-center mb-2">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden mr-2">
                        <Image
                          src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/Hecarim.png"
                          alt="Hecarim"
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=40&width=40"
                          }}
                        />
                      </div>
                      <h3 className="font-medium">Hecarim</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Full clear starting Red → Krugs → Raptors → Wolves → Blue → Gromp → Scuttle. Hecarim clears
                      efficiently and scales well with levels.
                    </p>
                  </div>

                  <div className="bg-secondary/30 p-3 rounded-lg">
                    <div className="flex items-center mb-2">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden mr-2">
                        <Image
                          src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/LeeSin.png"
                          alt="Lee Sin"
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=40&width=40"
                          }}
                        />
                      </div>
                      <h3 className="font-medium">Lee Sin</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      3-camp into gank: Red → Blue → Gromp → Gank. Lee Sin has strong early game pressure and should
                      look to impact lanes early.
                    </p>
                  </div>

                  <div className="bg-secondary/30 p-3 rounded-lg">
                    <div className="flex items-center mb-2">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden mr-2">
                        <Image
                          src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/Fiddlesticks.png"
                          alt="Fiddlesticks"
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=40&width=40"
                          }}
                        />
                      </div>
                      <h3 className="font-medium">Fiddlesticks</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Double camp start: Blue + Gromp simultaneously → Wolves → Raptors + Red simultaneously.
                      Fiddlesticks can clear multiple camps at once with W.
                    </p>
                  </div>

                  <div className="bg-secondary/30 p-3 rounded-lg">
                    <div className="flex items-center mb-2">
                      <div className="relative w-10 h-10 rounded-full overflow-hidden mr-2">
                        <Image
                          src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/Shaco.png"
                          alt="Shaco"
                          fill
                          className="object-cover"
                          unoptimized
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg?height=40&width=40"
                          }}
                        />
                      </div>
                      <h3 className="font-medium">Shaco</h3>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Buff → Buff → Gromp → Invade/Gank. Shaco excels at early cheese strategies and can set up box
                      traps at his first buff.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Related Guides</h2>
                <ul className="space-y-3">
                  <li>
                    <Link
                      href="/guides/jungle-basics"
                      className="block p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition"
                    >
                      <h3 className="font-medium text-primary">Jungle Basics</h3>
                      <p className="text-sm text-muted-foreground">
                        Learn the fundamentals of jungling in League of Legends
                      </p>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/guides/ganking-fundamentals"
                      className="block p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition"
                    >
                      <h3 className="font-medium text-primary">Ganking Fundamentals</h3>
                      <p className="text-sm text-muted-foreground">
                        How to execute successful ganks and support your laners
                      </p>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/guides/counter-jungling"
                      className="block p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition"
                    >
                      <h3 className="font-medium text-primary">Counter-Jungling</h3>
                      <p className="text-sm text-muted-foreground">Learn how to invade and disrupt the enemy jungler</p>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/guides/objective-control"
                      className="block p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition"
                    >
                      <h3 className="font-medium text-primary">Objective Control</h3>
                      <p className="text-sm text-muted-foreground">
                        Master dragon and herald timing for maximum impact
                      </p>
                    </Link>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Jungle Pathing Tips</h2>
                <div className="space-y-3">
                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      1
                    </div>
                    <p className="text-sm">
                      Always have a plan for your first clear before the game starts, but be ready to adapt based on how
                      lanes develop.
                    </p>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      2
                    </div>
                    <p className="text-sm">Time your camps and keep track of respawn timers to maximize efficiency.</p>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      3
                    </div>
                    <p className="text-sm">
                      Path towards winning lanes that can help you secure objectives or invade the enemy jungle.
                    </p>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      4
                    </div>
                    <p className="text-sm">
                      Consider the enemy jungler's likely path and plan counter-ganks or invades accordingly.
                    </p>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      5
                    </div>
                    <p className="text-sm">
                      Don't force ganks if there are no good opportunities; farming efficiently is often better than
                      forcing bad plays.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  )
}
