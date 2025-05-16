import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sparkles } from "lucide-react"
import type { ChampionData } from "@/lib/types"

interface AiAdviceProps {
  champion: ChampionData
  className?: string
}

export function AiAdvice({ champion, className = "" }: AiAdviceProps) {
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <div className="flex items-center">
          <Sparkles className="h-5 w-5 text-primary mr-2" />
          <CardTitle className="text-xl text-primary">AI Jungle Advice</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-medium mb-1">Early Game (1-10 min)</h3>
            <p className="text-sm text-muted-foreground">{champion.aiAdvice.earlyGame}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium mb-1">Mid Game (10-20 min)</h3>
            <p className="text-sm text-muted-foreground">{champion.aiAdvice.midGame}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium mb-1">Late Game (20+ min)</h3>
            <p className="text-sm text-muted-foreground">{champion.aiAdvice.lateGame}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium mb-1">Pro Tips</h3>
            <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
              {champion.aiAdvice.proTips.map((tip, index) => (
                <li key={index}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
