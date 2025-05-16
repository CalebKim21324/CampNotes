import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ChampionData } from "@/lib/types"

interface ChampionStatsProps {
  champion: ChampionData
}

export function ChampionStats({ champion }: ChampionStatsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl text-primary">Champion Stats</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm">Win Rate</span>
              <span className="text-sm font-medium">{champion.winRate}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div className="bg-primary h-2 rounded-full" style={{ width: `${champion.winRate}%` }}></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm">Pick Rate</span>
              <span className="text-sm font-medium">{champion.pickRate}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${champion.pickRate * 5}%` }}></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span className="text-sm">Ban Rate</span>
              <span className="text-sm font-medium">{champion.banRate}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div className="bg-red-500 h-2 rounded-full" style={{ width: `${champion.banRate * 3}%` }}></div>
            </div>
          </div>

          <div className="pt-4">
            <h3 className="text-sm font-medium mb-2">Performance by Game Duration</h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-secondary rounded-md p-2">
                <div className="text-xs text-muted-foreground">Early</div>
                <div className="text-sm font-medium mt-1">{champion.earlyGameRating}/10</div>
              </div>
              <div className="bg-secondary rounded-md p-2">
                <div className="text-xs text-muted-foreground">Mid</div>
                <div className="text-sm font-medium mt-1">{champion.midGameRating}/10</div>
              </div>
              <div className="bg-secondary rounded-md p-2">
                <div className="text-xs text-muted-foreground">Late</div>
                <div className="text-sm font-medium mt-1">{champion.lateGameRating}/10</div>
              </div>
            </div>
          </div>

          <div className="pt-4">
            <h3 className="text-sm font-medium mb-2">Difficulty</h3>
            <div className="flex items-center">
              <div className="flex-1">
                <div className="w-full bg-secondary rounded-full h-2">
                  <div
                    className="bg-yellow-600 h-2 rounded-full"
                    style={{ width: `${champion.difficulty * 10}%` }}
                  ></div>
                </div>
              </div>
              <span className="ml-3 text-sm">{champion.difficulty}/10</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
