import { Navbar } from "@/components/navbar"
import { Card, CardContent } from "@/components/ui/card"
import Image from "next/image"
import Link from "next/link"

export default function JungleBasicsPage() {
  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/guides" className="text-primary hover:underline">
            ← Back to Guides
          </Link>
        </div>

        <h1 className="text-3xl font-bold text-primary mb-4">Jungle Basics</h1>
        <p className="text-muted-foreground mb-8 text-lg">
          Learn the fundamentals of jungling in League of Legends to dominate the map and carry your team to victory.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4">Understanding the Jungle Role</h2>
                <div className="relative w-full h-64 mb-6 rounded-lg overflow-hidden">
                  <Image src="/images/summoners-rift-map.png" alt="Summoner's Rift Map" fill className="object-cover" />
                </div>
                <p className="mb-4">
                  The jungler is a unique role in League of Legends that doesn't lane with other champions. Instead,
                  junglers farm neutral monsters in the jungle, control objectives, and gank lanes to help their team
                  gain advantages.
                </p>

                <h3 className="text-xl font-semibold mb-2">Key Responsibilities:</h3>
                <ul className="list-disc pl-6 mb-6 space-y-2">
                  <li>
                    <span className="font-medium">Clearing Camps:</span> Efficiently killing jungle monsters to gain
                    gold and experience
                  </li>
                  <li>
                    <span className="font-medium">Ganking:</span> Surprising enemy laners to secure kills or force
                    summoner spells
                  </li>
                  <li>
                    <span className="font-medium">Objective Control:</span> Securing dragons, heralds, and barons for
                    your team
                  </li>
                  <li>
                    <span className="font-medium">Vision Control:</span> Placing and clearing wards to track the enemy
                    jungler
                  </li>
                  <li>
                    <span className="font-medium">Counter-Jungling:</span> Invading the enemy jungle to steal camps and
                    create pressure
                  </li>
                </ul>

                <div className="bg-secondary/50 p-4 rounded-lg mb-6">
                  <h3 className="text-lg font-semibold mb-2">Jungle Camp Basics</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium mb-1">Blue Side Camps:</h4>
                      <ul className="list-disc pl-6 space-y-1">
                        <li>Blue Buff (Sentinel)</li>
                        <li>Gromp</li>
                        <li>Wolves</li>
                        <li>Raptors (Crimson Raptors)</li>
                        <li>Red Buff (Brambleback)</li>
                        <li>Krugs (Ancient Krug)</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium mb-1">Neutral Objectives:</h4>
                      <ul className="list-disc pl-6 space-y-1">
                        <li>Scuttle Crab</li>
                        <li>Rift Herald</li>
                        <li>Baron Nashor</li>
                        <li>Dragons (Cloud, Infernal, Mountain, Ocean, Elder)</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <h3 className="text-xl font-semibold mb-2">Jungle Camp Respawn Timers</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse mb-6">
                    <thead>
                      <tr className="bg-secondary/70">
                        <th className="border border-border px-4 py-2 text-left">Camp</th>
                        <th className="border border-border px-4 py-2 text-left">Respawn Time</th>
                        <th className="border border-border px-4 py-2 text-left">First Spawn</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-border px-4 py-2">Regular Camps</td>
                        <td className="border border-border px-4 py-2">2:00</td>
                        <td className="border border-border px-4 py-2">1:30</td>
                      </tr>
                      <tr className="bg-secondary/30">
                        <td className="border border-border px-4 py-2">Scuttle Crab</td>
                        <td className="border border-border px-4 py-2">2:30</td>
                        <td className="border border-border px-4 py-2">3:15</td>
                      </tr>
                      <tr>
                        <td className="border border-border px-4 py-2">Rift Herald</td>
                        <td className="border border-border px-4 py-2">6:00</td>
                        <td className="border border-border px-4 py-2">8:00</td>
                      </tr>
                      <tr className="bg-secondary/30">
                        <td className="border border-border px-4 py-2">Baron Nashor</td>
                        <td className="border border-border px-4 py-2">7:00</td>
                        <td className="border border-border px-4 py-2">20:00</td>
                      </tr>
                      <tr>
                        <td className="border border-border px-4 py-2">Dragon</td>
                        <td className="border border-border px-4 py-2">5:00</td>
                        <td className="border border-border px-4 py-2">5:00</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <h3 className="text-xl font-semibold mb-4">Jungle Camp Diagram</h3>
                <div className="relative w-full h-96 mb-6 rounded-lg overflow-hidden border border-border">
                  <Image
                    src="/images/jungle-pathing-diagram.png"
                    alt="Jungle Camp Locations"
                    fill
                    className="object-contain"
                  />
                </div>
                <p className="text-sm text-muted-foreground mb-6">
                  Diagram showing the layout of jungle camps on Summoner's Rift. Understanding camp locations and
                  efficient pathing is essential for successful jungling.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="text-2xl font-semibold mb-4">Jungle Champion Classes</h2>
                <p className="mb-6">
                  Different jungle champions have different playstyles, strengths, and weaknesses. Understanding these
                  classes will help you choose the right champion for your team composition and playstyle.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div className="bg-secondary/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 text-primary">Assassins</h3>
                    <p className="mb-2">Burst damage champions that excel at eliminating priority targets.</p>
                    <h4 className="font-medium mb-1">Examples:</h4>
                    <ul className="list-disc pl-6">
                      <li>Kha'Zix</li>
                      <li>Rengar</li>
                      <li>Evelynn</li>
                      <li>Ekko</li>
                    </ul>
                  </div>

                  <div className="bg-secondary/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 text-primary">Fighters</h3>
                    <p className="mb-2">Versatile champions with good damage and durability.</p>
                    <h4 className="font-medium mb-1">Examples:</h4>
                    <ul className="list-disc pl-6">
                      <li>Vi</li>
                      <li>Hecarim</li>
                      <li>Warwick</li>
                      <li>Xin Zhao</li>
                    </ul>
                  </div>

                  <div className="bg-secondary/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 text-primary">Tanks</h3>
                    <p className="mb-2">Durable champions with crowd control and team fight presence.</p>
                    <h4 className="font-medium mb-1">Examples:</h4>
                    <ul className="list-disc pl-6">
                      <li>Zac</li>
                      <li>Amumu</li>
                      <li>Rammus</li>
                      <li>Sejuani</li>
                    </ul>
                  </div>

                  <div className="bg-secondary/50 p-4 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 text-primary">Mages</h3>
                    <p className="mb-2">Ability-focused champions with area of effect damage and utility.</p>
                    <h4 className="font-medium mb-1">Examples:</h4>
                    <ul className="list-disc pl-6">
                      <li>Fiddlesticks</li>
                      <li>Lillia</li>
                      <li>Elise</li>
                      <li>Taliyah</li>
                    </ul>
                  </div>
                </div>

                <h3 className="text-xl font-semibold mb-4">Champion Selection Considerations</h3>
                <div className="space-y-3 mb-6">
                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      1
                    </div>
                    <div>
                      <h4 className="font-medium">Team Composition</h4>
                      <p className="text-sm text-muted-foreground">
                        Consider what your team needs: engage, tankiness, damage, or utility.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      2
                    </div>
                    <div>
                      <h4 className="font-medium">Enemy Team Composition</h4>
                      <p className="text-sm text-muted-foreground">
                        Choose champions that counter or perform well against the enemy team.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      3
                    </div>
                    <div>
                      <h4 className="font-medium">Personal Playstyle</h4>
                      <p className="text-sm text-muted-foreground">
                        Select champions that match your preferred playstyle and skill level.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <div className="bg-primary/20 text-primary rounded-full w-6 h-6 flex items-center justify-center text-xs mr-3 mt-0.5">
                      4
                    </div>
                    <div>
                      <h4 className="font-medium">Game Plan</h4>
                      <p className="text-sm text-muted-foreground">
                        Consider your early, mid, and late game strategy when selecting a champion.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Related Guides</h2>
                <ul className="space-y-4">
                  <li>
                    <Link
                      href="/guides/jungle-pathing"
                      className="block p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition"
                    >
                      <h3 className="font-medium text-primary">Jungle Pathing</h3>
                      <p className="text-sm text-muted-foreground">Learn optimal jungle routes and why they matter</p>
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
                <h2 className="text-xl font-semibold mb-4">Recommended Champions for Beginners</h2>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden mr-3">
                      <Image
                        src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/Warwick.png"
                        alt="Warwick"
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="font-medium">Warwick</h3>
                      <p className="text-xs text-muted-foreground">Easy clear, good sustain, simple ganks</p>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden mr-3">
                      <Image
                        src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/Amumu.png"
                        alt="Amumu"
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="font-medium">Amumu</h3>
                      <p className="text-xs text-muted-foreground">Tanky, strong ultimate, forgiving playstyle</p>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden mr-3">
                      <Image
                        src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/Nunu.png"
                        alt="Nunu & Willump"
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="font-medium">Nunu & Willump</h3>
                      <p className="text-xs text-muted-foreground">Great objective control, easy ganks</p>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <div className="relative w-12 h-12 rounded-full overflow-hidden mr-3">
                      <Image
                        src="https://ddragon.leagueoflegends.com/cdn/15.10.1/img/champion/Vi.png"
                        alt="Vi"
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <h3 className="font-medium">Vi</h3>
                      <p className="text-xs text-muted-foreground">Point-and-click ultimate, versatile build paths</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Jungle Tips</h2>
                <div className="space-y-3">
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
                    <p className="text-sm">Time your camps and objectives to maximize efficiency.</p>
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
                      Track the enemy jungler's position to counter-gank or invade when they show on the opposite side
                      of the map.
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
    </main>
  )
}
