import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Lightbulb } from "lucide-react"
import Image from "next/image"

export function JungleTips() {
  const tips = [
    "Focus on securing Scuttle Crabs for vision control and extra gold",
    "Track the enemy jungler to prevent counter-ganks and secure objectives",
    "Prioritize dragons in the early game for team-wide buffs",
    "Coordinate with your laners for successful ganks",
    "Counter-jungle when the enemy jungler shows on the opposite side of the map",
  ]

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-2xl text-primary flex items-center">
          <Image src="/images/jungle-monsters.png" alt="Jungle Monsters" width={24} height={24} className="mr-2" />
          Jungle Tips
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {tips.map((tip, index) => (
            <div key={index} className="flex">
              <Lightbulb className="h-5 w-5 text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
              <p>{tip}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
