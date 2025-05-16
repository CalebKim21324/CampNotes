"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Navbar } from "@/components/navbar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Send, Info, BookOpen, Compass, Sword, Shield, Zap } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

// Define a type for our messages
interface Message {
  role: "user" | "assistant"
  content: string
}

export default function AICoachPage() {
  const [message, setMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [conversation, setConversation] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! I'm your AI Jungle Coach. I can help you improve your jungling skills by analyzing your gameplay, answering questions, or providing champion-specific advice. How can I assist you today?",
    },
  ])

  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom of messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }, [conversation])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || isLoading) return

    // Add user message to conversation
    const userMessage = { role: "user" as const, content: message }
    setConversation([...conversation, userMessage])
    setIsLoading(true)
    setMessage("")

    // Get AI response based on the user's query
    setTimeout(() => {
      const aiResponse = {
        role: "assistant" as const,
        content: getRelevantAIResponse(message, conversation),
      }
      setConversation((prev) => [...prev, aiResponse])
      setIsLoading(false)
    }, 1000)
  }

  // Improved AI response function that provides relevant jungle advice
  const getRelevantAIResponse = (query: string, prevConversation: Message[]): string => {
    const lowerQuery = query.toLowerCase()

    // Champion-specific advice
    if (lowerQuery.includes("kha'zix") || lowerQuery.includes("khazix")) {
      if (lowerQuery.includes("build") || lowerQuery.includes("item")) {
        return "For Kha'Zix, the optimal build path is:\n\n1. **Core Items**: Duskblade of Draktharr → Ionian Boots of Lucidity → Youmuu's Ghostblade\n2. **Situational Items**: Edge of Night (vs. CC), Serylda's Grudge (vs. tanks), Death's Dance (vs. burst), Maw of Malmortius (vs. AP)\n\nStart with Emberknife and Refillable Potion. Rush Duskblade for the invisibility passive which synergizes perfectly with your isolation damage. The ability haste from Ionian Boots helps you use your abilities more frequently, and Youmuu's provides movement speed for better map presence."
      }

      if (lowerQuery.includes("evolve") || lowerQuery.includes("evolution")) {
        return "Kha'Zix's evolution order depends on the game state:\n\n- **Q Evolution (First)**: Best for faster clear, dueling, and objective control. This is the standard first evolution.\n- **W Evolution**: Good for team utility, poke, and vision control. Consider this second if your team needs more utility.\n- **E Evolution**: Excellent for mobility and resets in teamfights. Take this second (or first if snowballing) for better ganks and teamfight presence.\n- **R Evolution**: Provides better survivability and outplay potential. Usually taken last, but can be second against teams with many skillshots.\n\nStandard evolution order: Q → E → W/R"
      }

      if (lowerQuery.includes("gank") || lowerQuery.includes("early game")) {
        return "For early game Kha'Zix ganks:\n\n1. Focus on isolated targets - your passive and Q deal significantly more damage to isolated enemies\n2. Approach from unexpected angles using your E to jump over walls\n3. Save your W for when enemies use mobility spells or to slow them if they're escaping\n4. Use red buff to apply additional slow\n5. Coordinate with laners who have CC for more reliable ganks\n6. Consider counter-jungling when you spot the enemy jungler on the opposite side of the map\n\nYour level 3 power spike is decent, but you become much stronger at level 6 with your first evolution."
      }

      return "Kha'Zix is an assassin jungler who excels at picking off isolated targets. For optimal play:\n\n- **Early Game**: Focus on full clearing and looking for isolated targets. Invade when you see the enemy jungler on the opposite side.\n- **Mid Game**: Evolve Q first for better clear and dueling. Look for picks before objectives and use your passive for burst damage.\n- **Late Game**: In teamfights, wait for key cooldowns before going in. Target isolated carries and use your evolved abilities strategically.\n- **Key Tips**:\n  - Always try to proc your passive and attack isolated targets\n  - Use your jump to escape after securing a kill\n  - Consider evolving E second for mobility in teamfights\n  - Ward deep in enemy jungle to track and hunt down the enemy jungler\n  - Build Duskblade → Youmuu's → Edge of Night for maximum assassination potential"
    }

    if (lowerQuery.includes("hecarim")) {
      if (lowerQuery.includes("build") || lowerQuery.includes("item")) {
        return "For Hecarim, you have two viable build paths:\n\n1. **Bruiser Build**:\n   - Core: Trinity Force → Mercury's Treads/Plated Steelcaps → Sterak's Gage\n   - Situational: Dead Man's Plate, Force of Nature, Death's Dance, Chempunk Chainsword\n\n2. **Tank Build**:\n   - Core: Divine Sunderer → Mercury's Treads/Plated Steelcaps → Deadman's Plate\n   - Situational: Force of Nature, Thornmail, Randuin's Omen\n\nStart with Emberknife and Refillable Potion. Trinity Force gives you more damage and movement speed (which increases your damage due to your passive), while Divine Sunderer is better against tanky teams."
      }

      if (lowerQuery.includes("path") || lowerQuery.includes("clear") || lowerQuery.includes("route")) {
        return "Hecarim benefits from a full clear to reach level 4 quickly:\n\n1. Start Red Buff (with a leash)\n2. Krugs\n3. Raptors\n4. Wolves\n5. Blue Buff\n6. Gromp\n7. Look for Scuttle Crab or gank\n\nHecarim clears efficiently with his Q spam. Keep your Q stacked while moving between camps for faster clear. Use W for sustain when fighting multiple monsters. Your E isn't as useful for clearing but can help you move between camps faster."
      }

      if (lowerQuery.includes("gank") || lowerQuery.includes("early game")) {
        return "For effective Hecarim ganks:\n\n1. Use your E (Devastating Charge) to build up speed before entering lane\n2. Ghost is often better than Flash on Hecarim for extended chases and ganks\n3. Your E + R combo can bypass wards and gank from unexpected angles\n4. Try to position yourself to knock enemies toward your team or away from their tower\n5. After level 6, use your ultimate to fear enemies toward your laner for follow-up\n6. Your Q stacks movement speed, use it before engaging for maximum damage\n\nHecarim's ganks are strongest after level 4 when you have 2 points in Q and 1 in each other ability."
      }

      return "Hecarim is a versatile fighter jungler with strong engage and teamfight potential:\n\n- **Early Game**: Focus on full clearing to reach level 4. Your E (Devastating Charge) provides strong gank potential after your first clear.\n- **Mid Game**: Prioritize Herald and Dragon control. Use your ultimate to engage team fights or counter-gank.\n- **Late Game**: Look for flanks with your ultimate to disrupt the enemy backline.\n- **Key Tips**:\n  - Use your E + R combo to bypass wards and gank from unexpected angles\n  - Your Q stacks movement speed, use it before engaging for maximum damage\n  - Ghost is often better than Flash on Hecarim for extended chases\n  - Consider building Dead Man's Plate for additional movement speed and burst damage\n  - Trinity Force gives you more damage while Divine Sunderer is better against tanky teams"
    }

    if (lowerQuery.includes("amumu")) {
      if (lowerQuery.includes("build") || lowerQuery.includes("item")) {
        return "For Amumu, the optimal build path is:\n\n1. **Core Items**: Sunfire Aegis → Mercury's Treads/Plated Steelcaps → Demonic Embrace\n2. **Situational Items**: Thornmail (vs. healing), Force of Nature (vs. AP), Randuin's Omen (vs. crit), Abyssal Mask (for more damage)\n\nStart with Emberknife and Refillable Potion. Sunfire Aegis provides the tank stats and damage you need. Demonic Embrace synergizes well with your W and gives you more damage while still providing some tankiness. Adjust your boot choice based on enemy team composition."
      }

      if (lowerQuery.includes("path") || lowerQuery.includes("clear") || lowerQuery.includes("route")) {
        return "Amumu has a healthy clear with these routes:\n\n**Standard Clear**:\n1. Start Red Buff (with a leash)\n2. Raptors (use W and E for AoE damage)\n3. Wolves\n4. Blue Buff\n5. Gromp\n6. Look for Scuttle or gank\n\n**Level 3 Gank Route**:\n1. Red Buff\n2. Blue Buff\n3. Gromp\n4. Gank\n\nUse your W to deal AoE damage to camps and E whenever it's available. Save your Q for ganking rather than using it on camps unless you need to clear faster."
      }

      if (lowerQuery.includes("gank") || lowerQuery.includes("early game")) {
        return "For successful Amumu ganks:\n\n1. Land your Q (Bandage Toss) to gap close and stun the target\n2. Follow up with E for additional damage and to reduce incoming damage\n3. Keep your W active during the gank for continuous damage\n4. After level 6, use your ultimate to lock down multiple enemies if possible\n5. Coordinate with laners who have follow-up damage or CC\n6. Consider flash + R for unexpected engages when your Q is on cooldown\n\nAmumu's ganks are strongest when your laners have follow-up damage, as your CC is reliable but your damage is limited early game."
      }

      return "Amumu is a tank jungler with excellent CC and teamfight potential:\n\n- **Early Game**: Focus on efficient clearing and look for ganks with your Q. Your level 3 ganks are strong, especially in lanes with follow-up damage.\n- **Mid Game**: Look for team fights around objectives. Your ultimate can turn the tide of skirmishes.\n- **Late Game**: In team fights, look to engage on multiple targets with your Q-R combo.\n- **Key Tips**:\n  - Your Q can be used to escape over walls or to engage on enemies\n  - Your W reduces damage taken, making you tankier in extended fights\n  - Your E applies stacks of your passive, increasing your damage\n  - Your ultimate is one of the strongest engage tools in the game\n  - Build Sunfire Aegis into Demonic Embrace for a balance of tankiness and damage"
    }

    // Specific scenario advice
    if (lowerQuery.includes("invade") || lowerQuery.includes("counter jungle")) {
      return "Effective counter-jungling requires understanding both your champion and the enemy jungler:\n\n1. **When to invade**:\n   - When you have stronger 1v1 potential (e.g., playing Graves, Kha'Zix, Olaf)\n   - When you spot the enemy jungler on the opposite side of the map\n   - When your nearby lanes have priority and can collapse if needed\n   - After the enemy jungler shows on the map with low health\n\n2. **How to invade safely**:\n   - Ward the enemy jungle entrances at 1:05 to track their starting position\n   - Place deep wards to track enemy jungler movement\n   - Leave one small monster alive to delay camp respawn\n   - Have an escape plan and watch for collapsing laners\n   - Track enemy summoner spells\n\n3. **Best champions for counter-jungling**:\n   - Graves, Kha'Zix, Lee Sin, Shaco, Kindred, Olaf, Udyr, Trundle\n\nRemember that counter-jungling is about creating a jungle gap - denying resources while securing your own."
    }

    if (
      lowerQuery.includes("objective") ||
      lowerQuery.includes("dragon") ||
      lowerQuery.includes("herald") ||
      lowerQuery.includes("baron")
    ) {
      return "Objective control is crucial for winning games:\n\n1. **Dragon Priority**:\n   - First two dragons: Take if convenient, but don't sacrifice too much\n   - Third dragon: Higher priority, especially if you have two already\n   - Soul point: Highest priority objective\n   - Elder Dragon: Game-deciding objective, almost always worth fighting for\n\n2. **Herald vs Dragon**:\n   - First Herald (before 14 min): Often more valuable than first dragon\n   - Use Herald to break first tower and accelerate gold income\n   - Second Herald: Lower priority unless you need it for tower plates\n\n3. **Baron Nashor**:\n   - Secure vision control around Baron 1 minute before spawning\n   - Consider Baron after winning a teamfight or picking off key enemies\n   - Use Baron to siege and break base, not to force unnecessary fights\n\n4. **Objective Setup**:\n   - Arrive 30-45 seconds early to set up vision\n   - Clear enemy vision with sweepers and control wards\n   - Look for picks before starting the objective\n   - Position properly: Tank facing away from pit, damage dealers inside\n\nRemember that trading objectives (e.g., Herald for Dragon) is often better than contesting at a disadvantage."
    }

    if (
      lowerQuery.includes("gank") &&
      !lowerQuery.includes("kha'zix") &&
      !lowerQuery.includes("khazix") &&
      !lowerQuery.includes("hecarim") &&
      !lowerQuery.includes("amumu")
    ) {
      return "Successful ganking requires good timing and lane state awareness:\n\n1. **When to gank**:\n   - When lanes are pushed toward your towers\n   - When enemy has no vision (check if wards have been placed)\n   - When enemy summoner spells are down\n   - When your laner has CC or high damage follow-up\n   - When enemy is low health or overextended\n\n2. **Gank paths**:\n   - Approach from unexpected angles (river, tribush, behind tower via lane)\n   - Use blast cones to create unique paths\n   - Consider lane ganks by walking up when minions are approaching\n\n3. **During the gank**:\n   - Save your CC for after enemy uses mobility spells\n   - Don't tower dive unless you're confident in your tankiness\n   - Communicate with your laner before ganking\n   - Consider who gets the kill (give to carry if possible)\n\n4. **After a successful gank**:\n   - Help push the wave to deny CS and XP\n   - Take plates if possible\n   - Look for deep wards in enemy jungle\n   - Consider counter-jungling the opposite side\n\nRemember that a forced Flash is also a successful gank - return within the next 5 minutes to capitalize."
    }

    if (
      lowerQuery.includes("path") &&
      !lowerQuery.includes("kha'zix") &&
      !lowerQuery.includes("khazix") &&
      !lowerQuery.includes("hecarim") &&
      !lowerQuery.includes("amumu")
    ) {
      return "Efficient jungle pathing depends on your champion and game state:\n\n1. **Common Jungle Routes**:\n\n   - **Full Clear** (Red → Krugs → Raptors → Wolves → Blue → Gromp)\n     *Best for: Scaling junglers (Hecarim, Lillia, Kayn)*\n\n   - **3-Camp into Gank** (Red → Blue → Gromp → Gank)\n     *Best for: Early gankers (Xin Zhao, Lee Sin, Jarvan IV)*\n\n   - **5-Camp into Scuttle** (Skip Krugs: Red → Raptors → Wolves → Blue → Gromp → Scuttle)\n     *Best for: Scuttle contesters (Vi, Warwick, Trundle)*\n\n   - **Reverse Clear** (Blue → Gromp → Wolves → Raptors → Red → Krugs)\n     *Best for: Mana-dependent champions starting bot side*\n\n2. **Adapting Your Path**:\n   - Path toward winning lanes that can help you secure objectives\n   - Path away from strong enemy early junglers if you're weak early\n   - Vertical jungle (take same-side camps) when enemy jungler shows opposite\n   - Path to be near objectives 30 seconds before they spawn\n\n3. **Efficient Clearing**:\n   - Kite camps toward your next destination\n   - Use AoE abilities efficiently on multi-monster camps\n   - Smite high-health or high-damage monsters (Blue, Red, Gromp)\n\nRemember that pathing is dynamic - adapt based on the game state rather than following the same route every game."
    }

    // Meta questions
    if (lowerQuery.includes("meta") || lowerQuery.includes("best jungler") || lowerQuery.includes("tier")) {
      return "The current jungle meta favors champions with fast clear speeds and strong objective control. Here's a breakdown of the top junglers by tier:\n\n**S Tier** (Strongest picks)\n- Hecarim: Fast clear, strong ganks, excellent scaling\n- Kha'Zix: High damage, good objective control, strong duelist\n- Ekko: Great clear speed, good ganks, excellent scaling\n- Rammus: Strong against AD-heavy teams, reliable ganks\n- Maokai: Excellent CC, good clear, strong teamfighting\n- Amumu: Great teamfight potential, reliable CC\n\n**A Tier** (Strong, reliable picks)\n- Vi: Good early pressure, point-and-click CC\n- Diana: Fast clear, strong teamfighting\n- Fiddlesticks: Game-changing ultimates, good clear\n- Sejuani: Excellent CC, good with melee laners\n- Trundle: Strong duelist, good objective control\n\n**B Tier** (Viable but situational)\n- Gragas, Ivern, Karthus, Poppy, Skarner, Taliyah\n\n**C Tier** (Challenging to succeed with)\n- Elise, Graves, Kayn, Kindred, Lee Sin, Lillia\n\nThe meta currently favors champions who can clear quickly to reach level 4, contest scuttle crabs, and have impact in early skirmishes around objectives. Tank junglers have seen a resurgence due to their reliability in teamfights."
    }

    if (lowerQuery.includes("clear speed") || lowerQuery.includes("fastest clear")) {
      return "Jungle clear speed is crucial for maintaining tempo. Here are the fastest clearing junglers and their approximate full clear times (Red → Krugs → Raptors → Wolves → Blue → Gromp):\n\n1. **Karthus**: ~3:05 (Fastest in the game with proper Q kiting)\n2. **Lillia**: ~3:10 (Extremely fast with proper passive management)\n3. **Hecarim**: ~3:15 (Fast with Q stacking)\n4. **Diana**: ~3:15 (Fast with passive procs)\n5. **Kayn**: ~3:15 (Fast with Q through walls)\n6. **Fiddlesticks**: ~3:20 (Can double camp with W)\n7. **Graves**: ~3:20 (Fast with E reset and kiting)\n8. **Mordekaiser**: ~3:20 (Surprisingly fast with passive)\n9. **Shyvana**: ~3:25 (Fast with W and E marking camps)\n10. **Udyr**: ~3:25 (Fast with stance switching)\n\nTo improve your clear speed:\n- Practice kiting camps between auto attacks\n- Use AoE abilities efficiently\n- Take advantage of champion-specific mechanics\n- Optimize your ability usage and auto attack resets\n- Consider starting items that enhance clear (Emberknife)\n\nFaster clears give you priority for scuttle crabs and allow you to impact the map earlier."
    }

    if (lowerQuery.includes("ward") || lowerQuery.includes("vision")) {
      return "Effective vision control as a jungler is crucial for tracking the enemy and securing objectives:\n\n1. **Early Game Warding (1:00-1:30)**:\n   - Ward enemy buff entrances at 1:05 to track their starting position\n   - Ask your team to ward river entrances\n\n2. **Strategic Ward Locations**:\n   - **Defensive**: Your buff entrances, river entrances near your lanes\n   - **Offensive**: Enemy buff camps, crossroads in enemy jungle\n   - **Objective**: Dragon/Baron pit and approaches\n\n3. **Control Ward Usage**:\n   - Place in areas you can defend (river bush, tribush)\n   - Use to deny vision before objectives\n   - Don't place in easily cleared locations\n\n4. **Vision Denial**:\n   - Carry Oracle Lens after your first back\n   - Sweep common ward spots before ganking\n   - Clear vision around objectives 1 minute before they spawn\n\n5. **Jungle Tracking Without Vision**:\n   - Note which lane leashed to determine starting side\n   - Watch for enemy jungler appearing on map to deduce pathing\n   - Check CS numbers when they appear to estimate their clear\n\nRemember that vision control is a team effort - communicate with your team about important wards and vision denial."
    }

    // General advice if nothing specific is matched
    return "To improve as a jungler, focus on these key areas:\n\n1. **Efficient Clearing**: Practice optimal pathing and kiting techniques to maximize your gold and XP income.\n\n2. **Jungle Tracking**: Develop the habit of tracking the enemy jungler through vision, deduction, and map awareness.\n\n3. **Objective Control**: Prioritize dragons, heralds, and barons by setting up vision and being in position 30-45 seconds before they spawn.\n\n4. **Ganking Efficiency**: Look for high-percentage ganks rather than forcing plays. Consider lane states, summoner spells, and your champion's strengths.\n\n5. **Champion Mastery**: Focus on 2-3 champions that cover different team needs (e.g., one tank, one assassin, one fighter).\n\n6. **Adaptability**: Change your pathing, build, and playstyle based on game state rather than following the same routine every game.\n\n7. **Mental Fortitude**: Jungle is often blamed for team issues - focus on improvement rather than responding to negativity.\n\nReview your replays to identify patterns in your gameplay that need improvement. Watch high-elo junglers to learn optimal decision-making. Remember that jungling is about impact across the map, not just KDA or farm."
  }

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-primary mb-4">AI Jungle Coach</h1>
        <p className="text-muted-foreground mb-8 text-lg">
          Get personalized advice and feedback to improve your jungle gameplay
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Chat with AI Coach</CardTitle>
                <CardDescription>
                  Ask questions about jungle strategy, champion builds, or specific scenarios
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[400px] overflow-y-auto mb-4 border border-border rounded-md p-4">
                  {conversation.map((msg, index) => (
                    <div key={index} className={`mb-4 ${msg.role === "user" ? "text-right" : ""}`}>
                      <div
                        className={`inline-block max-w-[80%] rounded-lg px-4 py-2 ${
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-secondary-foreground"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="mb-4">
                      <div className="inline-block max-w-[80%] rounded-lg px-4 py-2 bg-secondary text-secondary-foreground">
                        <div className="flex space-x-2">
                          <div className="w-2 h-2 rounded-full bg-primary animate-bounce"></div>
                          <div
                            className="w-2 h-2 rounded-full bg-primary animate-bounce"
                            style={{ animationDelay: "0.2s" }}
                          ></div>
                          <div
                            className="w-2 h-2 rounded-full bg-primary animate-bounce"
                            style={{ animationDelay: "0.4s" }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form onSubmit={handleSubmit} className="flex gap-2">
                  <Textarea
                    placeholder="Ask about jungle strategy, champion builds, or specific scenarios..."
                    className="resize-none"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <Button type="submit" size="icon" disabled={isLoading}>
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Tabs defaultValue="topics">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="topics">Topics</TabsTrigger>
                <TabsTrigger value="champions">Champions</TabsTrigger>
                <TabsTrigger value="about">About</TabsTrigger>
              </TabsList>

              <TabsContent value="topics">
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left"
                        onClick={() => {
                          setMessage("What's the best jungle pathing for early ganks?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        <Compass className="mr-2 h-4 w-4" />
                        Jungle Pathing
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left"
                        onClick={() => {
                          setMessage("How do I secure dragon and herald control?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        <Shield className="mr-2 h-4 w-4" />
                        Objective Control
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left"
                        onClick={() => {
                          setMessage("What are the best ganking techniques?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        <Zap className="mr-2 h-4 w-4" />
                        Ganking Techniques
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left"
                        onClick={() => {
                          setMessage("How do I counter-jungle effectively?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        <Sword className="mr-2 h-4 w-4" />
                        Counter-Jungling
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left"
                        onClick={() => {
                          setMessage("What's the current jungle meta?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        <BookOpen className="mr-2 h-4 w-4" />
                        Current Meta
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="champions">
                <Card>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        className="justify-start text-left"
                        onClick={() => {
                          setMessage("How do I play Kha'Zix effectively?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        Kha'Zix
                      </Button>
                      <Button
                        variant="outline"
                        className="justify-start text-left"
                        onClick={() => {
                          setMessage("How do I play Hecarim effectively?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        Hecarim
                      </Button>
                      <Button
                        variant="outline"
                        className="justify-start text-left"
                        onClick={() => {
                          setMessage("How do I play Amumu effectively?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        Amumu
                      </Button>
                      <Button
                        variant="outline"
                        className="justify-start text-left"
                        onClick={() => {
                          setMessage("How do I play Vi effectively?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        Vi
                      </Button>
                      <Button
                        variant="outline"
                        className="justify-start text-left"
                        onClick={() => {
                          setMessage("How do I play Diana effectively?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        Diana
                      </Button>
                      <Button
                        variant="outline"
                        className="justify-start text-left"
                        onClick={() => {
                          setMessage("How do I play Rammus effectively?")
                          document.querySelector<HTMLButtonElement>('form button[type="submit"]')?.click()
                        }}
                      >
                        Rammus
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="about">
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <Info className="mr-2 h-5 w-5 text-primary mt-0.5" />
                        <div>
                          <h3 className="font-medium">How AI Coaching Works</h3>
                          <p className="text-sm text-muted-foreground">
                            Our AI coach analyzes your questions and provides personalized advice based on current meta,
                            champion mechanics, and optimal strategies.
                          </p>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-medium mb-2">Try asking about:</h3>
                        <ul className="space-y-1 text-sm text-muted-foreground">
                          <li>• Champion-specific strategies and builds</li>
                          <li>• Jungle pathing and efficient clearing</li>
                          <li>• Ganking techniques and timing</li>
                          <li>• Objective control (Dragon, Herald, Baron)</li>
                          <li>• Counter-jungling and invading</li>
                          <li>• Vision control and warding</li>
                          <li>• Current meta and tier lists</li>
                          <li>• Specific matchups and scenarios</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </main>
  )
}
